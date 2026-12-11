#!/usr/bin/env node
/* Joran — Anzeige nach dem Wind (v51): Wie oft zeigt die Startseite «Wind kommt», obwohl der Wind heute schon da war und
   das Signal schon vorher stand, und verliert dabei eine zweite Windphase am selben Tag ihre Ankündigung?
   Auswertung, kein Modell. Nachspielen in 10-min-Schritten wie eval/measure.cjs (stepsOf, Lieferverzug 10 min, Sturmsperre
   vom See), Startseite wie app/live.js: Sturm > «Jetzt foilbar» (lakeNow ok) > «Wind kommt» (Regel E oder Push-fähiges
   Signal). Neu zählen für «Wind kommt» nur Signale, die nach dem Ende des letzten foilbaren Zeitraums von heute einsetzen
   (core.nachWind mit core.windHeute). Push und Messung sind nicht betroffen.
   Aufruf: node eval/nach-wind.cjs [--T 12] [--win tag|abend|nami] [--bis JJJJ-MM-TT] [--warte MIN]
   --warte: Minuten nach dem Ende des Winds, bevor die Regel greift (Standard core.NACH_WIND_MIN).
   Standard: Einstellungen aus users/simon.json, Tage ab 16.10. bis --bis (gestern). Braucht den Branch «live» und den
   Stationscache aus eval/measure.cjs. Der Holdout wird mitgelesen: Hier wird nichts angepasst, nur gezählt.
   Anders als measure.cjs (9 Werte) bekommt nowcast hier die letzten 91 Werte je Station wie die App (Datei «now» von
   SwissMetNet, rund 15 h): Nur so reicht «seit» eines Signals so weit zurück wie in der App. */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), C = require(path.join(ROOT, "core.js")), M = require("./measure.cjs");
const arg = (k, d) => { const i = process.argv.indexOf(k); return i>0 ? process.argv[i+1] : d; };
const gestern = C.dayOfDate(new Date(Date.now()-864e5));
const T = +arg("--T", 12), WIN = arg("--win", null), BIS = arg("--bis", gestern), KARENZ = +arg("--warte", C.NACH_WIND_MIN);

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
/* alle foilbaren Zeiträume eines Tages, gleiche Regel wie core.windHeute (ganzer Tag) */
function phasen(lkD, day){
  const out = [], span = St.minH*3600e3, need = St.minH*6*C.LAKE_COVER;
  C.LAKE.forEach(L=>{ if(!St.spots[L.id]) return;
    const rows = C.lakeRows(lkD, L.id).filter(r=>r.mean!=null && C.dayOfDate(r.t)===day);
    let a = -1;
    const fertig = b => { if(a<0) return; if(rows[b].t-rows[a].t+10*60000>=span && b-a+1>=need) out.push({id:L.id, onset:rows[a].t, ende:rows[b].t}); };
    rows.forEach((r,i)=>{ if(!C.over(r.mean, St)){ fertig(i-1); a = -1; return; }
      if(a>=0 && r.t-rows[i-1].t>20*60000){ fertig(i-1); a = i; return; } if(a<0) a = i; });
    fertig(rows.length-1); });
  return out.sort((x,y)=>x.onset-y.onset);
}

const days = Object.keys(per).sort().filter(d=>d>="2026-10-16" && d<=BIS);
let nWeg = 0, tageWeg = 0, verloren = [], zweite = [], bis = [];
const zeilen = [];
for(const day of days){
  const lkD = per[day], ph = phasen(lkD, day);
  const steps = M.stepsOf(day, St);
  let weg = [], altWk = 0, neuWk = 0;
  const wkNeu = [];   /* Zeitpunkte mit «Wind kommt» nach neuer Regel */
  for(const t of steps){
    const stn = {}, tv = new Date(t-lag);
    C.UPWIND.forEach(up=>{ const rows = S[up.abk]; if(!rows) return; const i = lastIdx(rows, tv); if(i>=0) stn[up.abk] = {rows:rows.slice(Math.max(0,i-90), i+1), at:t}; });
    const nc = C.nowcast(stn, St, t, null);
    const lkT = {st:Object.fromEntries(C.LAKE.map(L=>[L.id, {rows:((lkD.st[L.id]||{}).rows||[]).filter(r=>Date.parse(r.t)<=+t)}]))};
    const front = nc.front.length || C.lakeStorm(lkT, St, t).length;
    const lakeOk = C.lakeNow(lkT, St, t, nc.upSys).some(x=>x.ok && St.spots[x.L.id]);
    if(front || lakeOk) continue;
    const alt = nc.eOk || nc.trusted.length>0;
    const w = C.windHeute(lkT, St, t), nw = C.nachWind(nc, w && w.ende, t, KARENZ);
    const neu = nw.eOk || nw.trusted.length>0;
    if(alt) altWk++; if(neu){ neuWk++; wkNeu.push(t); }
    if(alt && !neu) weg.push({t, ende:nw.ende, alt:nw.alt});
  }
  if(!weg.length && ph.length<2) continue;
  /* Zweite Phase: Zeitraum, der nach dem Ende eines früheren beginnt. Angekündigt nach neuer Regel, wenn vor seinem Beginn
     (ab Ende des vorigen) mindestens ein Schritt «Wind kommt» zeigt; verloren, wenn nur die alte Regel ihn angekündigt hat. */
  ph.forEach((p,i)=>{ const vor = ph.slice(0,i).filter(q=>q.ende<p.onset); if(!vor.length) return;
    const e = new Date(Math.max(...vor.map(q=>+q.ende)));
    const angNeu = wkNeu.some(t=>t>e && t<=p.onset), angAlt = angNeu || weg.some(x=>x.t>e && x.t<=p.onset);
    zweite.push({day, onset:p.onset, id:p.id, angNeu, angAlt});
    if(angAlt && !angNeu) verloren.push({day, onset:p.onset}); });
  /* je weggefallener Schritt: Minuten bis zum nächsten Beginn am See (irgendeine aktive Station), sonst null */
  weg.forEach(x=>{ const n = ph.map(p=>p.onset).filter(o=>o>x.t).sort((a,b)=>a-b)[0];
    /* Wind auch dann zurück, wenn eine Phase von früher noch läuft und erst später die Mindestdauer erreicht: Wert ≥ T danach */
    const nx = C.LAKE.filter(L=>St.spots[L.id]).map(L=>C.lakeRows(lkD, L.id).find(r=>r.t>x.t && r.mean!=null && C.over(r.mean, St))).filter(Boolean).map(r=>r.t).sort((a,b)=>a-b)[0];
    bis.push({day, t:x.t, phase:n ? (n-x.t)/60000 : null, wert:nx ? (nx-x.t)/60000 : null}); });
  if(weg.length){ nWeg += weg.length; tageWeg++;
    const quelle = [...new Set(weg.flatMap(x=>x.alt.map(a=>a.name)))].join(", ");
    zeilen.push(`${day}  Wind ${ph.map(p=>`${C.hhmm(p.onset)}–${C.hhmm(p.ende)} ${p.id}`).join(", ")}  «Wind kommt» weg: ${weg.length*10} min `
      + `(${C.hhmm(weg[0].t)}–${C.hhmm(weg[weg.length-1].t)}), Signal ${quelle}`); }
}
console.log(`Anzeige nach dem Wind (Wartezeit ${KARENZ} min): T ${T} kn, Fenster ${C.WINS[St.win][2]}, Mindestdauer ${St.minH} h, Tage ${days[0]} bis ${days[days.length-1]} (${days.length})`);
console.log(zeilen.length ? zeilen.join("\n") : "kein Tag betroffen");
console.log(`\n«Wind kommt» fällt weg: ${tageWeg} Tage, ${nWeg*10} min insgesamt.`);
console.log(`Zweite Windphase am selben Tag: ${zweite.length}` + (zweite.length ? ` (${zweite.map(z=>`${z.day} ${C.hhmm(z.onset)} ${z.angNeu ? "angekündigt" : z.angAlt ? "nur alt angekündigt" : "ohne Ankündigung"}`).join("; ")})` : ""));
const klasse = (v, a, b) => bis.filter(x=>v(x)!=null && v(x)>a && v(x)<=b).length;
for(const [name, v] of [["nächster foilbarer Zeitraum (≥ Mindestdauer)", x=>x.phase], ["nächster Wert ≥ T am See", x=>x.wert]]){
  const nie = bis.filter(x=>v(x)==null).length;
  console.log(`Weggefallene Schritte (${bis.length}), ${name} beginnt: bis 30 min ${klasse(v,0,30)}, 30–60 min ${klasse(v,30,60)}, `
    + `1–2 h ${klasse(v,60,120)}, später ${klasse(v,120,1e9)}, nicht mehr am selben Tag ${nie}`); }
const fehl = bis.filter(x=>x.phase!=null);
if(fehl.length) console.log(`Weggefallen, obwohl am selben Tag wieder ein foilbarer Zeitraum begann: ${fehl.map(x=>`${x.day} ${C.hhmm(x.t)} (+${Math.round(x.phase)} min)`).join("; ")}`);
console.log(`Davon verliert die Ankündigung: ${verloren.length}` + (verloren.length ? ` (${verloren.map(v=>v.day+" "+C.hhmm(v.onset)).join("; ")})` : ""));
