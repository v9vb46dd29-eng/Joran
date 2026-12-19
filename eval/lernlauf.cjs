#!/usr/bin/env node
/* Joran — Lernlauf der Kurzfristprognose, monatlich (GitHub Action .github/workflows/joran-lernen.yml).
   Besitzer, 11.12.2026: «KI soll die App kontinuierlich verbessern, möglichst selbständig. Die Meteo-Modelle sollen lokal
   deutlich übertroffen werden. Sie soll monatlich lernen, wenn neue Daten verfügbar sind.» Entscheid des Besitzers am selben Tag:
   einschalten automatisch nach Regeln, «deutlich» = mindestens 20 % besser als das beste Einzelmodell.

   Ablauf, ohne Eingriff von Hand:
   1. Messen mit eval/kurzfrist.cjs bei 12 kn (Hauptmass) und 14 kn (Kontrolle), alle Daten bis gestern. Die Regeln
      R1–R5 stehen im Kopf von eval/kurzfrist.cjs und werden hier nicht geändert.
   2. Eine Variante besteht, wenn sie bei 12 kn R1–R4 in beiden Vorlaufgruppen erfüllt und bei 14 kn R5. Bestehen
      mehrere, wird die mit dem grösseren kleinsten Vorsprung auf das beste Einzelmodell aktiv. Besteht keine, ist keine
      aktiv. Eine aktive Variante, die später durchfällt, wird so wieder ausgeschaltet.
   3. Gewichte jeder Variante auf allen Fällen fitten, je Schwelle 12 und 14 kn (nur dort gemessen). Die App zeigt die
      lernende Prognose für eine Schwelle nur, wenn die aktive Variante bei dieser Schwelle selbst R1–R4 erfüllt.
   4. Ergebnis als JSON (Branch live, lernen/kurzfrist.json). Ändert sich, was aktiv ist, schreibt der Lauf eine
      Meldung; die Action schickt sie nach dem Veröffentlichen als Push (--senden).

   Aufruf: node eval/lernlauf.cjs --aus datei [--alt datei] [--meldung datei] [--bis JJJJ-MM-TT]
           node eval/lernlauf.cjs --senden meldung.json      (Push über NTFY_TOPICS)
   Braucht origin/live (Archiv der Seemessung und laeufe/). */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), C = require(path.join(ROOT, "core.js"));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i>0 ? process.argv[i+1] : d; };
const SCHWELLEN = [12, 14], HAUPT = 12, KONTROLLE = 14;
const r4 = v => v==null ? null : Math.round(v*1e4)/1e4;
const pct = v => v==null ? "–" : Math.round(100*v)+" %";

/* Was einer Variante fehlt, in Worten (für grund und Push) */
function fehlt(V, V14, bis){
  const out = [];
  if(!V.test){ out.push(V.ab && (!bis || V.ab>bis) ? `zählt erst ab der Woche vom ${V.ab}` : "noch keine Testwoche (zu wenig foilbare Stunden zum Lernen)"); return out; }
  Object.entries(V.gruppen).forEach(([g, x])=>{
    const r = x.regeln, f = [];
    if(!x.faelle){ out.push(`${g}: noch keine Fälle`); return; }
    if(!r.r1) f.push(`Fallzahl (${[x.tage<10 ? `${x.tage} von 10 Tagen mit Wind` : "", x.foilbar<40 ? `${x.foilbar} von 40 foilbaren Stunden` : ""].filter(Boolean).join(", ")})`);
    if(!r.r2) f.push(`deutlich besser (${pct(x.skill)} besser als ${x.bestesModell}, nötig 20 % gesichert${x.d20 && x.d20.iv[1]!=null && x.d20.iv[1]>=0 && x.skill>=0.2 ? ", noch nicht gesichert" : ""})`);
    if(!r.r3) f.push(x.mitte && x.mitte.n>=20 && Math.abs(x.mitte.p-x.mitte.o)>0.15 ? `verlässlich (Mitte: Prognose ${pct(x.mitte.p)}, beobachtet ${pct(x.mitte.o)})` : "verlässlich");
    if(!r.r4) f.push("verpasst nicht mehr");
    if(f.length) out.push(`${g}: ${f.join(", ")}`);
  });
  if(V14 && V14.test && !V14.r5) out.push("14 kn: schlechter als die Modelle");
  if(V14 && !V14.test) out.push("14 kn: noch keine Testwoche, R5 nicht prüfbar");
  return out;
}
const kurz = V => Object.fromEntries(Object.entries(V.gruppen).map(([g, x])=>[g, x.faelle ? {faelle:x.faelle, foilbar:x.foilbar, tage:x.tage,
  brier:r4(x.brier[V.name]), modelle:r4(x.brier.Modelle), bestes:x.bestesModell, brierBestes:r4(x.brier.bestesModell), skill:r4(x.skill),
  dBestes:[r4(x.dBestes.wert), r4(x.dBestes.iv[0]), r4(x.dBestes.iv[1])], d20:[r4(x.d20.wert), r4(x.d20.iv[0]), r4(x.d20.iv[1])],
  mitte:x.mitte ? {n:x.mitte.n, p:r4(x.mitte.p), o:r4(x.mitte.o)} : null, regeln:x.regeln} : {faelle:0}]));
const minSkill = V => Math.min(...Object.values(V.gruppen).map(x=>x.skill==null ? -Infinity : x.skill));

function lernlauf(bis){
  const K = require("./kurzfrist.cjs");
  const R = {}; SCHWELLEN.forEach(T=>{ R[T] = K.messung(T, bis); });
  const fehler = SCHWELLEN.map(T=>R[T].fehler).filter(Boolean);
  if(fehler.length) throw new Error(fehler[0]);
  const varianten = {};
  K.VARIANTEN.forEach(v=>{ const V = R[HAUPT].varianten[v.name], V14 = R[KONTROLLE].varianten[v.name];
    varianten[v.name] = {satz:v.satz, lambda:v.lambda, ab:v.ab, eingefroren:v.eingefroren, besteht:V.besteht && V14.r5,
      test:V.test, tage:V.tage, minSkill:r4(minSkill(V)), fehlt:fehlt(V, V14, bis)}; });
  const ok = K.VARIANTEN.filter(v=>varianten[v.name].besteht).sort((a,b)=>minSkill(R[HAUPT].varianten[b.name])-minSkill(R[HAUPT].varianten[a.name]));
  const aktiv = ok.length ? ok[0].name : null;
  const T = {};
  SCHWELLEN.forEach(t=>{
    const F = R[t]._F;
    T[t] = {aktiv:!!aktiv && (t===HAUPT || R[t].varianten[aktiv].besteht),
      par:Object.fromEntries(K.VARIANTEN.map(v=>[v.name, K.endfit(F, v)])),
      messung:Object.fromEntries(K.VARIANTEN.map(v=>[v.name, kurz(R[t].varianten[v.name])])),
      daten:{faelle:R[t].faelle, tage:R[t].tage, foilbar:R[t].foilbar, tageFoilbar:R[t].tageFoilbar, ersteTestwoche:R[t].ersteTestwoche}};
  });
  const grund = aktiv
    ? `${aktiv} besteht R1–R5: bei ${HAUPT} kn ${Object.entries(R[HAUPT].varianten[aktiv].gruppen).map(([g, x])=>`${g} ${pct(x.skill)} besser als ${x.bestesModell}`).join(", ")}.`
    : "Keine Variante besteht. " + K.VARIANTEN.map(v=>`${v.name}: ${varianten[v.name].fehlt.join("; ") || "–"}`).join(" · ");
  return {version:C.KF.VERSION, stand:new Date().toISOString(), bis, regeln:"eval/kurzfrist.cjs", aktiv, grund, varianten,
    laeufe:R[HAUPT].laeufe, T};
}

/* Meldung bei jedem Wechsel: andere aktive Variante oder andere Schwellen, an denen sie gilt (Reviewer, 11.12.2026) */
const schwellen = j => j && j.aktiv && j.T ? Object.keys(j.T).filter(t=>j.T[t].aktiv).sort((x,y)=>x-y) : [];
function meldung(alt, neu){
  const a = alt && alt.aktiv || null, b = neu.aktiv || null, sa = schwellen(alt), sb = schwellen(neu);
  if(a===b && sa.join()===sb.join()) return null;
  if(!a) return {titel:"Joran: Lernende Prognose eingeschaltet", text:`${neu.grund} Die App zeigt sie ab jetzt bei ${Object.keys(neu.T).filter(t=>neu.T[t].aktiv).join(" und ")} kn.`};
  if(!b) return {titel:"Joran: Lernende Prognose ausgeschaltet", text:`${a} besteht die Regeln nicht mehr. ${neu.grund} Die App zeigt wieder nur die Modelle.`};
  if(a!==b) return {titel:`Joran: Lernende Prognose gewechselt (${a} → ${b})`, text:neu.grund};
  return {titel:"Joran: Lernende Prognose gilt bei anderen Schwellen", text:`${b} gilt jetzt bei ${sb.join(" und ") || "keiner Schwelle"} kn, vorher bei ${sa.join(" und ") || "keiner"} kn. ${neu.grund}`};
}

module.exports = {lernlauf, meldung, fehlt};

if(require.main===module){
  (async()=>{
    const sendf = arg("--senden", null);
    if(sendf){
      const m = JSON.parse(fs.readFileSync(sendf, "utf8")), L = require(path.join(ROOT, "push/lib.cjs")), tp = L.topics();
      if(!Object.keys(tp).length) console.log("NTFY_TOPICS leer: Meldung nur im Log.");
      for(const id of Object.keys(tp)) await L.send(tp[id], m.titel, m.text, 3, ["chart_with_upwards_trend"]);
      if(!Object.keys(tp).length) await L.send(null, m.titel, m.text, 3);
      return;
    }
    const aus = arg("--aus", null); if(!aus) throw new Error("--aus datei fehlt");
    const bis = arg("--bis", C.dayOfDate(new Date(Date.now()-864e5)));
    const neu = lernlauf(bis);
    let alt = null; const altf = arg("--alt", null);
    if(altf && fs.existsSync(altf)){ try{ alt = JSON.parse(fs.readFileSync(altf, "utf8")); }catch(e){ console.log("Alter Stand nicht lesbar: "+e.message); } }
    fs.writeFileSync(aus, JSON.stringify(neu)+"\n");
    const m = meldung(alt, neu), mf = arg("--meldung", null);
    if(mf){ if(m) fs.writeFileSync(mf, JSON.stringify(m)+"\n"); else if(fs.existsSync(mf)) fs.unlinkSync(mf); }
    console.log(`Lernlauf bis ${bis}: aktiv ${neu.aktiv || "keine"}${alt ? ` (vorher ${alt.aktiv || "keine"})` : ""}.`);
    console.log(neu.grund);
    SCHWELLEN.forEach(t=>Object.entries(neu.T[t].messung).forEach(([v, g])=>console.log(`  ${t} kn ${v}: ${Object.entries(g).map(([n, x])=>x.faelle ? `${n} Brier ${x.brier} (bestes ${x.bestes} ${x.brierBestes}, ${pct(x.skill)} besser), ${x.tage} Tage` : `${n} keine Fälle`).join(" · ")}`)));
    if(m) console.log(`Meldung: ${m.titel}`);
  })().catch(e=>{ console.error("Lernlauf: "+(e.message||e)); process.exitCode = 1; });
}
