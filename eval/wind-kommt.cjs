#!/usr/bin/env node
/* Joran — Was heisst «Wind kommt»? Simon, 11.12.2026: «‹Wind kommt› sollte bedeuten: Wind kommt in den nächsten ~30 bis 90
   Minuten.» Auswertung, kein Modell. Gemessen wird die Regel bis v50: «Wind kommt», sobald Regel E oder ein Push-fähiges
   Upwind-Signal steht (seit v52 heisst das «Upwind-Signal» und bestimmt das Urteil nicht mehr). Nachspielen in
   10-min-Schritten wie eval/measure.cjs (stepsOf, Lieferverzug 10 min), aber mit den letzten 91 Werten je Station wie die
   App (Datei «now» von SwissMetNet, rund 15 h), damit «seit» so weit zurückreicht wie in der App. Sturm und «Jetzt
   foilbar» gehen vor.
   1. Jeder Schritt mit «Wind kommt»: Alter des jüngsten zählenden Signals (jetzt − seit) und Zeit bis zum nächsten foilbaren
      Zeitraum am See (Beginn, ≥ Mindestdauer, aktive Spots). Trifft die Aussage «in den nächsten 90 min»?
   2. Jeder foilbare Zeitraum (erster des Tages und spätere): Stand «Wind kommt» 30 bis 90 min vor Beginn, und wie alt war
      das Signal da? Mit Altersgrenze A zählt ein Signal nur, solange jetzt − seit ≤ A.
   Aufruf: node eval/wind-kommt.cjs [--T 12] [--win tag|abend|nami] [--bis JJJJ-MM-TT] [--A 90,120,180]
   Standard: Einstellungen aus users/simon.json, Tage ab 16.10. bis --bis (gestern). Holdout wird mitgelesen: nur zählen. */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), C = require(path.join(ROOT, "core.js")), M = require("./measure.cjs");
const arg = (k, d) => { const i = process.argv.indexOf(k); return i>0 ? process.argv[i+1] : d; };
const gestern = C.dayOfDate(new Date(Date.now()-864e5));
const T = +arg("--T", 12), WIN = arg("--win", null), BIS = arg("--bis", gestern), AS = arg("--A", "60,90,120,180").split(",").map(Number);

const raw = JSON.parse(fs.readFileSync(path.join(ROOT, "users/simon.json"), "utf8"));
const St = Object.assign(C.merge(C.sanitizeCfg(raw)), {T}); if(WIN) St.win = WIN;
const {lk} = M.loadArchive([], true), per = M.lakeByDay(lk);
const S = {};
C.UPWIND.filter(u=>!u.see).forEach(u=>{ const f = path.join(__dirname, "cache", u.abk+".t.json");
  if(fs.existsSync(f)) S[u.abk] = JSON.parse(fs.readFileSync(f, "utf8")).map(r=>Object.assign(r, {t:new Date(r.t)})).filter(r=>r.mean!=null).sort((a,b)=>a.t-b.t); });
C.UPWIND.filter(u=>u.see).forEach(u=>{ const rows = ((lk.st[u.see]||{}).rows||[]).filter(r=>r.mean!=null)
  .map(r=>({t:new Date(r.t), dir:r.dir, mean:r.mean, gust:r.gust, temp:r.air!=null ? r.air : null})); if(rows.length) S[u.abk] = rows; });
if(!S.cha || !S.crm){ console.error("Cache fehlt: zuerst node eval/measure.cjs --T 12 laufen lassen."); process.exit(1); }

const lastIdx = (rows, t) => { let lo = 0, hi = rows.length-1, k = -1; while(lo<=hi){ const m = (lo+hi)>>1; if(rows[m].t<=t){ k = m; lo = m+1; } else hi = m-1; } return k; };
const lag = M.VERZUG*60000;
function phasen(lkD, day){
  const out = [], span = St.minH*3600e3, need = St.minH*6*C.LAKE_COVER;
  C.LAKE.forEach(L=>{ if(!St.spots[L.id]) return;
    const rows = C.lakeRows(lkD, L.id).filter(r=>r.mean!=null && C.dayOfDate(r.t)===day);
    let a = -1;
    const fertig = b => { if(a<0) return; if(rows[b].t-rows[a].t+10*60000>=span && b-a+1>=need) out.push({id:L.id, onset:rows[a].t, ende:rows[b].t}); };
    rows.forEach((r,i)=>{ if(!C.over(r.mean, St)){ fertig(i-1); a = -1; return; }
      if(a>=0 && r.t-rows[i-1].t>20*60000){ fertig(i-1); a = i; return; } if(a<0) a = i; });
    fertig(rows.length-1); });
  /* überlappende Zeiträume (Vingelz und Ipsach) zu einem zusammenfassen */
  out.sort((x,y)=>x.onset-y.onset);
  const z = []; out.forEach(p=>{ const l = z[z.length-1]; if(l && p.onset<=l.ende){ if(p.ende>l.ende) l.ende = p.ende; l.id += "+"+p.id; } else z.push(Object.assign({}, p)); });
  return z;
}

const days = Object.keys(per).sort().filter(d=>d>="2026-10-16" && d<=BIS);
const wk = [];     /* Schritte mit «Wind kommt»: {day, t, age (min), abk, bis (min bis Beginn) oder null} */
const ph = [];     /* foilbare Zeiträume mit Signal-Alter je Schritt davor */
for(const day of days){
  const lkD = per[day], P = phasen(lkD, day), steps = M.stepsOf(day, St);
  const alt = new Map();   /* Schritt → Alter des jüngsten zählenden Signals (min), null = kein «Wind kommt» */
  for(const t of steps){
    const stn = {}, tv = new Date(t-lag);
    C.UPWIND.forEach(up=>{ const rows = S[up.abk]; if(!rows) return; const i = lastIdx(rows, tv); if(i>=0) stn[up.abk] = {rows:rows.slice(Math.max(0,i-90), i+1), at:t}; });
    const nc = C.nowcast(stn, St, t, null);
    const lkT = {st:Object.fromEntries(C.LAKE.map(L=>[L.id, {rows:((lkD.st[L.id]||{}).rows||[]).filter(r=>Date.parse(r.t)<=+t)}]))};
    if(nc.front.length || C.lakeStorm(lkT, St, t).length) continue;
    if(C.lakeNow(lkT, St, t, nc.upSys).some(x=>x.ok && St.spots[x.L.id])) continue;
    const sig = (nc.eOk ? [{abk:"E", since:nc.e.since}] : []).concat(nc.trusted.map(x=>({abk:x.up.abk, since:x.u.since})));
    if(!sig.length) continue;
    const j = sig.map(s=>({abk:s.abk, age:s.since ? (t-s.since)/60000 : 0})).sort((a,b)=>a.age-b.age)[0];
    const n = P.map(p=>p.onset).filter(o=>o>t).sort((a,b)=>a-b)[0];
    const r = {day, t, age:j.age, abk:j.abk, bis:n ? (n-t)/60000 : null};
    wk.push(r); alt.set(+t, r);
  }
  P.forEach((p,i)=>{
    /* Schritte 30–90 min vor Beginn, nach dem Ende des vorigen Zeitraums */
    const vor = i ? P[i-1].ende : null;
    const fen = steps.filter(t=>t<=p.onset && (p.onset-t)>=30*60000 && (p.onset-t)<=90*60000 && (!vor || t>vor));
    const ages = fen.map(t=>alt.get(+t)).filter(Boolean);
    ph.push({day, onset:p.onset, id:p.id, nr:i, n:fen.length, ages:ages.map(x=>x.age), abk:[...new Set(ages.map(x=>x.abk))]});
  });
}

const pct = (a, b) => b ? Math.round(100*a/b)+" %" : "–";
console.log(`«Wind kommt» nachgespielt: T ${T} kn, Fenster ${C.WINS[St.win][2]}, Mindestdauer ${St.minH} h, Tage ${days[0]} bis ${days[days.length-1]} (${days.length})\n`);
console.log("1. Schritte mit «Wind kommt» nach Alter des jüngsten Signals: Beginn eines foilbaren Zeitraums danach");
console.log("   Alter          Schritte  Tage   ≤ 90 min   90–180 min   später   nicht am selben Tag");
const B = [[0,60],[60,90],[90,120],[120,180],[180,360],[360,1e9]];
for(const [a,b] of B){ const x = wk.filter(r=>r.age>a-1e-9 && r.age<=b || (a===0 && r.age<=b)).filter(r=>r.age>a || a===0);
  const n = x.length, d = new Set(x.map(r=>r.day)).size;
  const k1 = x.filter(r=>r.bis!=null && r.bis<=90).length, k2 = x.filter(r=>r.bis!=null && r.bis>90 && r.bis<=180).length,
    k3 = x.filter(r=>r.bis!=null && r.bis>180).length, k4 = x.filter(r=>r.bis==null).length;
  console.log(`   ${(b<1e9 ? `${a}–${b} min` : `über ${a} min`).padEnd(14)} ${String(n).padStart(8)}  ${String(d).padStart(4)}   ${pct(k1,n).padStart(8)}   ${pct(k2,n).padStart(10)}   ${pct(k3,n).padStart(6)}   ${pct(k4,n).padStart(6)}`); }
const alle = wk.length, k90 = wk.filter(r=>r.bis!=null && r.bis<=90).length;
console.log(`   gesamt         ${String(alle).padStart(8)}  ${String(new Set(wk.map(r=>r.day)).size).padStart(4)}   ${pct(k90,alle).padStart(8)}`);
const je = {}; wk.forEach(r=>{ (je[r.abk] = je[r.abk] || []).push(r); });
console.log("   je Station (jüngstes Signal): " + Object.entries(je).sort((a,b)=>b[1].length-a[1].length).map(([k,v])=>`${k} ${v.length} Schritte, ≤ 90 min ${pct(v.filter(r=>r.bis!=null && r.bis<=90).length, v.length)}`).join("; "));

console.log("\n2. Foilbare Zeiträume: stand «Wind kommt» 30–90 min vor Beginn? Mit Altersgrenze A zählt nur ein Signal, das höchstens A min alt ist");
console.log(`   Zeitraum              erster  Schritte 30–90 min vorher  ohne Grenze  ${AS.map(A=>`A ${A}`).join("  ")}  Alter (min)`);
const zaehl = {ohne:0}; AS.forEach(A=>zaehl[A]=0);
ph.forEach(p=>{
  const ja = p.ages.length>0, jaA = AS.map(A=>p.ages.some(a=>a<=A));
  if(ja) zaehl.ohne++; AS.forEach((A,k)=>{ if(jaA[k]) zaehl[A]++; });
  console.log(`   ${p.day} ${C.hhmm(p.onset)} ${p.id.padEnd(8)} ${p.nr ? "nein" : "ja  "}   ${String(p.n).padStart(24)}  ${(ja ? "ja" : "–").padStart(11)}  ${jaA.map((x,k)=>(x ? "ja" : "–").padStart(String(AS[k]).length+2)).join("  ")}  ${p.ages.length ? Math.round(Math.min(...p.ages))+"–"+Math.round(Math.max(...p.ages))+" "+p.abk.join(",") : ""}`);
});
const n1 = ph.filter(p=>p.nr===0).length;
console.log(`   angekündigt (${ph.length} Zeiträume, davon ${n1} erste des Tages): ohne Grenze ${zaehl.ohne}, ${AS.map(A=>`A ${A}: ${zaehl[A]}`).join(", ")}`);
console.log("\n3. Schritte mit «Wind kommt», die mit Altersgrenze A wegfallen, und wie viele davon richtig lagen (Beginn ≤ 90 min)");
AS.forEach(A=>{ const x = wk.filter(r=>r.age>A), rest = wk.filter(r=>r.age<=A);
  console.log(`   A ${A}: weg ${x.length} (davon richtig ${x.filter(r=>r.bis!=null && r.bis<=90).length}), bleiben ${rest.length} (davon richtig ${rest.filter(r=>r.bis!=null && r.bis<=90).length} = ${pct(rest.filter(r=>r.bis!=null && r.bis<=90).length, rest.length)})`); });

/* 4. Ankündigungen: zusammenhängende Strecken mit «Wind kommt» (Lücke höchstens 10 min). Je Strecke: Beginn, Station des
   ersten Signals, Zeit bis zum nächsten foilbaren Zeitraum. Trifft «in 30–90 min» ab Beginn der Strecke? */
console.log("\n4. Ankündigungen (zusammenhängende Strecken mit «Wind kommt»): Zeit vom Beginn der Strecke bis zum Wind am See");
const ep = []; let cur = null;
wk.forEach(r=>{ if(cur && cur.day===r.day && r.t-cur.ende<=10*60000){ cur.ende = r.t; return; }
  cur = {day:r.day, start:r.t, ende:r.t, abk:r.abk, age:r.age, bis:r.bis}; ep.push(cur); });
const kl = x => x.bis==null ? "kein Wind mehr am Tag" : x.bis<30 ? "unter 30 min" : x.bis<=90 ? "30–90 min" : x.bis<=180 ? "90–180 min" : "später";
const K = ["unter 30 min","30–90 min","90–180 min","später","kein Wind mehr am Tag"];
console.log(`   ${ep.length} Ankündigungen an ${new Set(ep.map(x=>x.day)).size} Tagen: ` + K.map(k=>`${k} ${ep.filter(x=>kl(x)===k).length}`).join(", "));
const st = {}; ep.forEach(x=>{ (st[x.abk] = st[x.abk] || []).push(x); });
Object.entries(st).sort((a,b)=>b[1].length-a[1].length).forEach(([k,v])=>console.log(`   ${k.padEnd(4)} ${String(v.length).padStart(3)}: ` + K.map(c=>`${c} ${v.filter(x=>kl(x)===c).length}`).join(", ")));
console.log("   " + ep.map(x=>`${x.day.slice(5)} ${C.hhmm(x.start)}–${C.hhmm(x.ende)} ${x.abk} (Signal ${Math.round(x.age)} min alt) → ${x.bis==null ? "–" : "+"+Math.round(x.bis)+" min"}`).join("\n   "));
