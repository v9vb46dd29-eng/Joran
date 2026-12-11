#!/usr/bin/env node
/* Joran — Chasseral-Signal im System Joran nur mit Bestätigung aus Cressier (11.12.2026, verworfen, eval/ITERATIONEN.md v50).
   Auswertung, kein Modell. Messung gegen die heutige Regel (App wie ausgeliefert, MODEL inaktiv), Nachspielen wie
   eval/measure.cjs (replay, score, buildTruth; Verzug 10 min, Sturmsperre). Die Varianten legen sich über core.nowcast,
   der Rechenkern bleibt unverändert. Braucht den Branch «live» und den Stationscache aus eval/measure.cjs.
   Varianten (vor der Messung festgelegt):
     heute  Chasseral-Signal zählt wie bisher
     e      Chasseral-Signal mit System joran zählt nur, wenn Regel E in Cressier erfüllt ist
     nahe   ... oder Cressier die letzten 3 Werte im Sektor von Regel E und im Mittel >= REGEL_E.min - 2 kn
   Chasseral-Signale anderer Systeme (Nordlage n) bleiben unverändert.
   Aufruf: node eval/cha-joran.cjs --T 12 [--win tag|abend|nami] [--holdout] [--bis JJJJ-MM-TT]
   Standard: Einstellungen aus users/simon.json, Tage ab 16.10. bis --bis (2026-12-10), Holdout nur mit --holdout. */
"use strict";
const path = require("path");
const ROOT = path.join(__dirname, "..");
const C = require(path.join(ROOT, "core.js")), M = require("./measure.cjs");
const fs = require("fs");
const arg = (k, d) => { const i = process.argv.indexOf(k); return i>0 ? process.argv[i+1] : d; };
const T = +arg("--T", 12), WIN = arg("--win", null), BIS = arg("--bis", "2026-12-10"), HOLD = process.argv.includes("--holdout");
const split = JSON.parse(fs.readFileSync(path.join(ROOT, "eval/split.json"), "utf8"));

function variant(K, mode){
  if(mode==="heute") return K;
  return Object.assign({}, K, {nowcast(stn, St, t, lk){
    const nc = K.nowcast(stn, St, t, lk);
    const chaJ = s => s.up.abk==="cha" && s.u.sys && s.u.sys.id==="joran";
    if(!nc.sig.some(chaJ)) return nc;
    let ok = nc.eOk;
    if(!ok && mode==="nahe"){
      const d = stn.crm;
      if(d && !d.err && K.fresh(d.rows, t)){
        const l3 = d.rows.slice(-3), E = K.REGEL_E;
        ok = l3.length===3 && l3.every(r=>r.dir!=null && r.dir>=E.sector[0] && r.dir<=E.sector[1])
          && l3.reduce((a,r)=>a+r.mean,0)/3 >= E.min-2;
      }
    }
    if(ok) return nc;
    const sig = nc.sig.filter(s=>!chaJ(s)), trusted = nc.trusted.filter(s=>!chaJ(s));
    const joran = !!St.dirs.joran && (nc.eOk || trusted.some(s=>s.u.sys && s.u.sys.id==="joran"));
    return Object.assign({}, nc, {sig, trusted, upSys: joran ? "joran" : null});
  }});
}

(async()=>{
  const raw = JSON.parse(fs.readFileSync(path.join(ROOT, "users/simon.json"), "utf8"));
  const St = Object.assign(C.merge(C.sanitizeCfg(raw)), {T});
  if(WIN) St.win = WIN;
  const {lk} = M.loadArchive([], true);
  const per = M.lakeByDay(lk);
  const ups = C.UPWIND;
  const abks = [...new Set(ups.filter(u=>!u.see).map(u=>u.abk))];
  const S = {};
  abks.forEach(a=>{ const f = path.join(ROOT, "eval/cache", a+".t.json"); if(fs.existsSync(f)) S[a] = JSON.parse(fs.readFileSync(f,"utf8")).map(r=>Object.assign(r,{t:new Date(r.t)})).filter(r=>r.mean!=null).sort((x,y)=>x.t-y.t); });
  ups.filter(u=>u.see).forEach(u=>{ const rows = ((lk.st[u.see]||{}).rows||[]).filter(r=>r.mean!=null).map(r=>({t:new Date(r.t), dir:r.dir, mean:r.mean, gust:r.gust, temp:r.air!=null?r.air:null})); if(rows.length) S[u.abk] = rows; });
  const days = Object.keys(per).sort().filter(d=>d>="2026-10-16" && d<=BIS && C.lakeDay(per[d], d, St).known)
    .filter(d=>HOLD || !(d>split.devBis && d<=split.holdoutBis));
  const TR = M.buildTruth(per, days, St, null, S);
  const ropt = {verzug:M.VERZUG, sturm:true, per};
  const groups = {dev:days.filter(d=>d<=split.devBis), holdout:days.filter(d=>d>split.devBis && d<=split.holdoutBis), danach:days.filter(d=>d>split.holdoutBis)};
  const modes = ["heute","e","nahe"];
  const R = {}; modes.forEach(m=>R[m] = {});
  for(const g of Object.keys(groups)) if(groups[g].length) modes.forEach(m=>R[m][g] = M.score(variant(C, m), S, St, TR, groups[g], null, ropt));
  const f2 = v => v==null ? "–" : v.toFixed(2), fm = v => v==null ? "–" : Math.round(v)+" min";
  console.log(`T ${T} kn, Fenster ${St.win} (${C.WINS[St.win][2]}), Mindestdauer ${St.minH} h, Tage ${days[0]} bis ${days[days.length-1]}${HOLD?"":" (ohne Holdout)"}`);
  for(const g of Object.keys(groups)){
    if(!groups[g].length) continue;
    const ev = R.heute[g].lake.see.ev, nev = R.heute[g].lake.see.nev;
    const sys = {}; groups[g].forEach(d=>{ const s = TR.sys[d]; if(s) sys[s] = (sys[s]||0)+1; });
    console.log(`\n== ${g}: ${groups[g].length} Tage, foilbar ${ev}, ruhig ${nev}; Windsysteme der foilbaren: ${Object.entries(sys).map(([k,v])=>k+" "+v).join(", ")||"–"}`);
    console.log("Variante  Recall See  Vingelz  Ipsach   FPR See  Vorlauf See  zu spät");
    modes.forEach(m=>{ const L = R[m][g].lake;
      console.log(`${m.padEnd(8)}  ${f2(L.see.rec).padEnd(10)}  ${f2(L.vin.rec).padEnd(7)}  ${f2(L.ips.rec).padEnd(7)}  ${f2(L.see.fpr).padEnd(7)}  ${fm(L.see.lead).padEnd(11)}  ${L.see.late}`); });
    const lg = Object.fromEntries(modes.map(m=>[m, Object.fromEntries(R[m][g].log.map(x=>[x.day, x]))]));
    const changed = groups[g].filter(d=>lg.heute[d] && modes.some(m=>m!=="heute" && lg[m][d] && +(lg[m][d].push||0)!==+(lg.heute[d].push||0)));
    if(changed.length){
      console.log("Tage mit anderem ersten Signal (heute | e | nahe), Beginn am See:");
      changed.forEach(d=>{ const h = lg.heute[d];
        const p = x => x && x.push ? C.hhmm(x.push)+(x.by?" ["+x.by+"]":"") : "kein Signal";
        console.log(`  ${d} ${h.v==="y" ? "FOILBAR/"+(h.sys||"?")+" ab "+(h.onset?C.hhmm(h.onset):"?") : "ruhig"}: ${p(h)} | ${p(lg.e[d])} | ${p(lg.nahe[d])}`); });
    } else console.log("Keine Änderung am ersten Signal.");
  }
})().catch(e=>{ console.error(e); process.exitCode = 1; });
