#!/usr/bin/env node
/* Joran — Signalsuche: Welche Station kündigt foilbaren Wind am See an, bevor er da ist? Auswertung, kein Modell.
   Besitzer, 11.12.2026: «Es gibt bestimmt noch weitere Signale, und diese will ich im Verlauf der nächsten Monate
   herausfinden.» Ein Kandidat ändert nichts an der App. Aufgenommen wird er nur über eval/IDEEN.md, mit Holdout und
   unabhängigem Reviewer (Skill modell-messen).

   Kandidat = SwissMetNet-Station × Sektor (8 × 45°) × Schwelle (kn). Signal wie in der App: die letzten drei
   Zehnminutenwerte (30 min) im Sektor, im Mittel ab der Schwelle, nicht abnehmend; der jüngste Wert höchstens 40 min alt.
   Nachspielen in 10-min-Schritten wie eval/measure.cjs (stepsOf, Lieferverzug VERZUG). Gezählt wird nur, solange am See
   noch kein foilbarer Wind weht (core.lakeNow), wie in der App.
   Ankündigung = Strecke mit Signal; Lücken bis 30 min werden überbrückt, damit ein flackerndes Signal nicht mehrfach zählt.
   Je Ankündigung: Zeit vom Beginn bis zum nächsten foilbaren Zeitraum am See am selben Tag (eval/measure.cjs, phasen).

   Wahrheit: foilbare Zeiträume an Vingelz oder Ipsach mit den Einstellungen des Besitzers (users/simon.json), Schwelle --T;
   nur auswertbare Tage (core.lakeDay: known).

   Festgelegt vor der ersten Messung (11.12.2026), nicht nachträglich ändern:
   - Suchteil 16.10.–30.11.2026 ohne den Holdout aus eval/split.json (6.–10.11., bleibt tabu). Prüfteil ab 1.12.2026;
     er wächst mit jedem Lauf.
   - Treffer: Wind am See beginnt höchstens 90 min nach Beginn der Ankündigung.
   - Kandidat im Suchteil: mindestens 5 Ankündigungen an mindestens 3 Tagen, mindestens 50 % Treffer, höchstens 25 % «kein
     Wind am selben Tag», mittlerer Vorlauf der Treffer mindestens 30 min.
   - Bestätigt: dieselben Bedingungen im Prüfteil. Erst dann ist ein Kandidat ein Fall für eval/IDEEN.md.
   - Zufall: Anteil aller gezählten Schritte, nach denen der Wind innert 90 min beginnt. Ein Kandidat muss klar darüber
     liegen. Bei rund 800 Kandidaten besteht ein Teil die Suche zufällig; darum zählt nur, was im Prüfteil hält.

   Aufruf: node eval/signalsuche.cjs [--T 12] [--win tag|abend|nami] [--bis JJJJ-MM-TT] [--alle]
   Braucht den Stationscache von eval/measure.cjs (eval/cache/*.t.json) und das Archiv (git fetch origin live). */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), C = require(path.join(ROOT, "core.js")), M = require("./measure.cjs");
const arg = (k, d) => { const i = process.argv.indexOf(k); return i>0 ? process.argv[i+1] : d; };
const gestern = C.dayOfDate(new Date(Date.now()-864e5));
const T = +arg("--T", 12), WIN = arg("--win", null), BIS = arg("--bis", gestern), ALLE = process.argv.includes("--alle");
const SUCHE_BIS = "2026-11-30", PRUEF_AB = "2026-12-01";
const split = JSON.parse(fs.readFileSync(path.join(__dirname, "split.json"), "utf8"));
const tabu = d => d>split.devBis && d<=split.holdoutBis;
const SEKTOR = ["N","NO","O","SO","S","SW","W","NW"], SCHWELLE = [6, 8, 10, 12, 15, 18, 22, 26];
const REGEL = {n:5, tage:3, treffer:0.5, still:0.25, vorlauf:30};

const raw = JSON.parse(fs.readFileSync(path.join(ROOT, "users/simon.json"), "utf8"));
const St = Object.assign(C.merge(C.sanitizeCfg(raw)), {T}); if(WIN) St.win = WIN;
const {lk} = M.loadArchive([], true), per = M.lakeByDay(lk);

/* Stationen aus dem Cache von eval/measure.cjs */
const S = {};
fs.readdirSync(path.join(__dirname, "cache")).filter(f=>/^[a-z]{3}\.t\.json$/.test(f)).forEach(f=>{
  S[f.slice(0,3)] = JSON.parse(fs.readFileSync(path.join(__dirname, "cache", f), "utf8"))
    .map(r=>Object.assign(r, {t:new Date(r.t)})).filter(r=>r.mean!=null && r.dir!=null).sort((a,b)=>a.t-b.t); });
if(!Object.keys(S).length){ console.error("Cache fehlt: zuerst node eval/measure.cjs --T 12 laufen lassen."); process.exit(1); }
const NAME = Object.fromEntries(C.UPWIND.map(u=>[u.abk, u.name]));

const lastIdx = (rows, t) => { let lo = 0, hi = rows.length-1, k = -1; while(lo<=hi){ const m = (lo+hi)>>1; if(rows[m].t<=t){ k = m; lo = m+1; } else hi = m-1; } return k; };
const sektor = d => Math.round(((d%360)+360)%360/45)%8;
const lag = M.VERZUG*60000;
/* Zustand einer Station beim Schritt t: Sektor und 30-min-Mittel, wenn die letzten drei Werte im selben Sektor liegen,
   lückenlos und nicht abnehmend sind; sonst null */
function zustand(rows, t){
  const tv = new Date(t-lag), i = lastIdx(rows, tv); if(i<2) return null;
  const a = rows.slice(i-2, i+1);
  if(tv-a[2].t > 40*60000 || a[2].t-a[0].t > 25*60000) return null;
  const s = sektor(a[0].dir); if(a.some(r=>sektor(r.dir)!==s)) return null;
  if(a[2].mean < a[0].mean) return null;
  return {s, kn:(a[0].mean+a[1].mean+a[2].mean)/3};
}

const days = Object.keys(per).sort().filter(d=>d>="2026-10-16" && d<=BIS && !tabu(d) && C.lakeDay(per[d], d, St).known);
const teil = d => d<=SUCHE_BIS ? "such" : d>=PRUEF_AB ? "pruef" : null;
/* je Tag: gezählte Schritte (am See noch kein Wind), je Schritt der Zustand jeder Station und Regel E */
const TAG = [];
for(const day of days){
  const lkD = per[day], P = M.phasen(lkD, day, St), steps = M.stepsOf(day, St), out = [];
  for(const t of steps){
    const lkT = {st:Object.fromEntries(C.LAKE.map(L=>[L.id, {rows:((lkD.st[L.id]||{}).rows||[]).filter(r=>Date.parse(r.t)<=+t)}]))};
    if(C.lakeNow(lkT, St, t, null).some(x=>x.ok && St.spots[x.L.id])) continue;
    const z = {}; Object.keys(S).forEach(abk=>{ const v = zustand(S[abk], t); if(v) z[abk] = v; });
    let e = false; if(S.crm){ const i = lastIdx(S.crm, new Date(t-lag)); if(i>=12) e = C.ruleE(S.crm.slice(i-12, i+1), St).ok; }
    const n = P.map(p=>p.onset).filter(o=>o>t).sort((a,b)=>a-b)[0];
    out.push({t:+t, z, e, bis:n ? (n-t)/60000 : null});
  }
  TAG.push({day, teil:teil(day), P, out});
}

/* Ankündigungen eines Kandidaten (an: Schritt → bool) je Teil */
function bewerte(an){
  const r = {such:[], pruef:[]}, erk = {such:[0,0], pruef:[0,0]};
  TAG.forEach(D=>{ if(!D.teil) return;
    let cur = null;
    D.out.forEach(x=>{ if(!an(x)) return;
      if(cur && x.t-cur.ende<=30*60000){ cur.ende = x.t; return; }
      cur = {day:D.day, start:x.t, ende:x.t, bis:x.bis}; r[D.teil].push(cur); });
    /* erster foilbarer Zeitraum des Tages: stand das Signal 30–90 min vor Beginn? */
    if(D.P.length){ const o = +D.P[0].onset; erk[D.teil][1]++;
      if(D.out.some(x=>an(x) && o-x.t>=30*60000 && o-x.t<=90*60000)) erk[D.teil][0]++; }
  });
  const kenn = (a, k) => { const n = a.length, tr = a.filter(x=>x.bis!=null && x.bis<=90), kurz = tr.filter(x=>x.bis<30).length,
    still = a.filter(x=>x.bis==null).length;
    return {n, tage:new Set(a.map(x=>x.day)).size, treffer:n ? tr.length/n : 0, kurz:tr.length ? kurz/tr.length : 0,
      still:n ? still/n : 0, vorlauf:tr.length ? tr.reduce((s,x)=>s+x.bis,0)/tr.length : null, erk:k}; };
  return {such:kenn(r.such, erk.such), pruef:kenn(r.pruef, erk.pruef)};
}
const besteht = k => k.n>=REGEL.n && k.tage>=REGEL.tage && k.treffer>=REGEL.treffer && k.still<=REGEL.still && k.vorlauf!=null && k.vorlauf>=REGEL.vorlauf;

/* Zufall: alle gezählten Schritte */
const zufall = {};
["such","pruef"].forEach(p=>{ const x = TAG.filter(D=>D.teil===p).flatMap(D=>D.out); zufall[p] = {n:x.length, q:x.length ? x.filter(s=>s.bis!=null && s.bis<=90).length/x.length : 0}; });

const K = [];
Object.keys(S).sort().forEach(abk=>SEKTOR.forEach((sn, s)=>SCHWELLE.forEach(kn=>{
  K.push(Object.assign({abk, sn, kn}, bewerte(x=>x.z[abk] && x.z[abk].s===s && x.z[abk].kn>=kn))); })));
const E = bewerte(x=>x.e);

const pct = v => Math.round(100*v)+" %";
const zeile = k => k.n ? `${String(k.n).padStart(3)}/${String(k.tage).padStart(2)}  ${pct(k.treffer).padStart(5)}  ${pct(k.kurz).padStart(5)}  ${pct(k.still).padStart(5)}  ${(k.vorlauf==null ? "–" : Math.round(k.vorlauf)+" min").padStart(7)}  ${(k.erk[0]+"/"+k.erk[1]).padStart(5)}` : "  –".padEnd(46);
const nTag = p => TAG.filter(D=>D.teil===p).length, nFoil = p => TAG.filter(D=>D.teil===p && D.P.length).length;
console.log(`Signalsuche: T ${T} kn, Fenster ${C.WINS[St.win][2]}, Mindestdauer ${St.minH} h, Lieferverzug ${M.VERZUG} min, Stationen ${Object.keys(S).length}`);
console.log(`Suchteil 16.10.–${SUCHE_BIS.slice(8)}.${SUCHE_BIS.slice(5,7)}. ohne Holdout: ${nTag("such")} auswertbare Tage, ${nFoil("such")} mit foilbarem Wind. Prüfteil ab ${PRUEF_AB.slice(8)}.${PRUEF_AB.slice(5,7)}. bis ${BIS}: ${nTag("pruef")} Tage, ${nFoil("pruef")} mit foilbarem Wind.`);
console.log(`Zufall (Anteil gezählter Schritte mit Wind innert 90 min): Suchteil ${pct(zufall.such.q)} von ${zufall.such.n}, Prüfteil ${pct(zufall.pruef.q)} von ${zufall.pruef.n}`);
console.log(`Regel: ≥ ${REGEL.n} Ankündigungen an ≥ ${REGEL.tage} Tagen, Treffer (≤ 90 min) ≥ ${pct(REGEL.treffer)}, kein Wind am Tag ≤ ${pct(REGEL.still)}, Vorlauf der Treffer ≥ ${REGEL.vorlauf} min\n`);
const kopf = "Ank/Tg  Treff  <30'   still  Vorlauf  erk.";
console.log(`${"Kandidat".padEnd(28)} | Suchteil: ${kopf} | Prüfteil: ${kopf}`);
const show = k => console.log(`${k.label.padEnd(28)} |           ${zeile(k.such)} |           ${zeile(k.pruef)}${k.ok ? "  " + k.ok : ""}`);
show(Object.assign({label:"Regel E (Cressier)"}, E));
const lab = k => `${(NAME[k.abk]||k.abk).slice(0,14)} ${k.sn} ≥ ${k.kn} kn`;
const gut = K.filter(k=>besteht(k.such));
gut.sort((a,b)=>b.such.treffer-a.such.treffer || b.such.n-a.such.n).forEach(k=>show(Object.assign({label:lab(k), ok:besteht(k.pruef) ? "bestätigt" : k.pruef.n<REGEL.n ? "Prüfteil zu klein" : "hält nicht"}, k)));
console.log(`\n${K.length} Kandidaten geprüft, ${gut.length} bestehen im Suchteil, davon ${gut.filter(k=>besteht(k.pruef)).length} im Prüfteil bestätigt, ${gut.filter(k=>k.pruef.n<REGEL.n).length} mit zu wenigen Ankündigungen im Prüfteil.`);
if(ALLE){ console.log("\nAlle Kandidaten mit mindestens 5 Ankündigungen im Suchteil:");
  K.filter(k=>k.such.n>=REGEL.n).sort((a,b)=>b.such.treffer-a.such.treffer).forEach(k=>show(Object.assign({label:lab(k)}, k))); }
console.log("Spalten: Ank/Tg = Ankündigungen/Tage; Treff = Wind am See innert 90 min; <30' = davon unter 30 min; still = kein Wind mehr am selben Tag;");
console.log("Vorlauf = mittlere Zeit bis zum Wind bei Treffern; erk. = erste foilbare Zeiträume des Tages, vor denen das Signal 30–90 min stand.");
