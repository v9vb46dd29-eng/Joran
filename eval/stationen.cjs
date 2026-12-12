#!/usr/bin/env node
/* Joran — Archiv der Stationen für die lernende Prognose (Satz k3, Schichtung): Zehnminutenwerte von Cressier und
   Chasseral (Temperatur, Mittelwind, Richtung) ab Beginn der Kurzfristmessung, ein JSON je Monat in eval/data/stationen/.
   Grund (12.12.2026): Die Datei «recent» von SwissMetNet reicht nur bis zum 1. Januar des laufenden Jahres zurück, die
   Datei «historical» kommt einmal im Jahr. Ohne eigenes Archiv fehlten dem Lernlauf ab Januar die Werte vom Herbst.

   node eval/stationen.cjs            holt «recent» und «now», ergänzt die Monatsdateien (vorhandene Werte bleiben)
   node eval/stationen.cjs --offline  nur prüfen, was im Archiv liegt
   Läuft wöchentlich in .github/workflows/joran-archiv.yml (sichert auf main) und vor jedem Lernlauf in
   .github/workflows/joran-lernen.yml (dort nur lokal ergänzt). Scheitert ein Abruf, bleibt das Archiv, wie es ist (Warnung;
   scheitern alle, Exit 1). «now» enthält nur den laufenden UTC-Tag, «recent» springt an Neujahr aufs neue Jahr: darum ein
   zusätzlicher Lauf am 31.12. abends (joran-archiv.yml). Nach dem Merge schreibt nur noch der Bot eval/data/stationen/.

   Format je Datei: {"monat":"2026-10","stationen":{"crm":[[t, temp, mean, dir], …], "cha":[…]}}; t in Minuten seit
   1.1.1970 (UTC), mean in kn (gerundet auf 0.01), temp in °C. Auch von eval/kurzfrist.cjs gelesen (lade). */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), C = require(path.join(ROOT, "core.js"));
const DIR = path.join(__dirname, "data", "stationen"), ABK = [C.KF.SCHICHT.unten, C.KF.SCHICHT.oben], AB = "2026-10-01";
const r2 = v => v==null ? null : Math.round(v*100)/100;

/* Archiv lesen: {abk: [{t (ms), temp, mean, dir}]} nach Zeit sortiert */
function lade(){
  const out = Object.fromEntries(ABK.map(a=>[a, new Map()]));
  if(fs.existsSync(DIR)) fs.readdirSync(DIR).filter(f=>/^\d{4}-\d{2}\.json$/.test(f)).sort().forEach(f=>{
    const j = JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8"));
    ABK.forEach(a=>(j.stationen[a]||[]).forEach(([t, temp, mean, dir])=>out[a].set(t*60000, {t:t*60000, temp, mean, dir}))); });
  return Object.fromEntries(ABK.map(a=>[a, [...out[a].values()].sort((x,y)=>x.t-y.t)]));
}

function schreibe(S){
  fs.mkdirSync(DIR, {recursive:true});
  const monate = {};
  ABK.forEach(a=>S[a].forEach(r=>{ const m = new Date(r.t).toISOString().slice(0,7); if(m<AB.slice(0,7)) return;
    ((monate[m] = monate[m] || Object.fromEntries(ABK.map(x=>[x, []])))[a]).push([Math.round(r.t/60000), r.temp, r2(r.mean), r.dir]); }));
  const geaendert = [];
  Object.keys(monate).sort().forEach(m=>{
    const f = path.join(DIR, m+".json"), txt = JSON.stringify({monat:m, stationen:monate[m]})+"\n";
    if(!fs.existsSync(f) || fs.readFileSync(f, "utf8")!==txt){ fs.writeFileSync(f, txt); geaendert.push(m); } });
  return geaendert;
}

if(require.main===module) (async()=>{
  const S = lade(), vorher = Object.fromEntries(ABK.map(a=>[a, S[a].length]));
  if(!process.argv.includes("--offline")){
    let ok = 0, versuche = 0;
    const warn = m => console.log(process.env.GITHUB_ACTIONS ? `::warning::${m}` : m);
    for(const a of ABK){
      const m = new Map(S[a].map(r=>[r.t, r])); let n = 0;
      for(const period of ["recent", "now"]){
        versuche++;
        try{ (await C.fetchStation(a, "t", period)).forEach(r=>{ const t = +r.t; if(!m.has(t)){ n++; } m.set(t, {t, temp:r.temp, mean:r.mean, dir:r.dir}); }); ok++; }
        catch(e){ warn(`Stationen ${a} ${period}: ${e.message||e} (Archiv bleibt)`); }
      }
      S[a] = [...m.values()].sort((x,y)=>x.t-y.t);
    }
    const g = schreibe(S);
    console.log(g.length ? `geschrieben: ${g.join(", ")}` : "keine Änderung");
    if(!ok){ warn(`Stationen: alle ${versuche} Abrufe gescheitert`); process.exitCode = 1; }
  }
  const ab = Date.parse(AB+"T00:00:00Z");
  ABK.forEach(a=>{ const R = S[a].filter(r=>r.t>=ab); if(!R.length){ console.log(`${a}: keine Werte`); return; }
    const soll = Math.round((R[R.length-1].t-R[0].t)/600000)+1;
    console.log(`${a}: ${new Date(R[0].t).toISOString().slice(0,16)} bis ${new Date(R[R.length-1].t).toISOString().slice(0,16)}, ${R.length} Werte (${Math.round(100*R.length/soll)} % vollständig, vorher ${vorher[a]}), Temperatur fehlt ${R.filter(r=>r.temp==null).length}`); });
})().catch(e=>{ console.error(e.stack||e); process.exitCode = 1; });

module.exports = {lade, DIR, ABK};
