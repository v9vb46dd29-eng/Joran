#!/usr/bin/env node
/* Joran — Kurzfristprognose 1 bis 6 h: Wie gut treffen die Modelle den See, und schlägt eine lernende Prognose sie?
   Simon, 11.12.2026: «Die Prognose soll die Modelle lokal übertreffen, kurzfristig bis zu 6 Std. Claude soll mit
   wachsendem Datensatz selbständig dazulernen.» Auswertung, ändert nichts an der App (Skill modell-messen).

   Nachspielen wie im Betrieb: Zu jeder vollen Stunde t0 (06 bis 20 Uhr Ortszeit) kennt jedes Modell nur seinen jüngsten
   Lauf, der zu t0 schon abrufbar war (Start + VERZUG; gemessen an Open-Meteo, 11.12.2026). Läufe aus push/laeufe.cjs
   (Branch live, laeufe/; lokal eval/cache/laeufe). Zielstunde für Vorlauf L: [t0+(L-1) h, t0+L h), L = 1 bis 6, nur
   Zielstunden im Zeitfenster aus users/simon.json. Fehlt im Archiv der Lauf, den ein Modell zu t0 gehabt hätte, zählt der
   Fall nicht.

   Festgelegt vor der ersten Messung (11.12.2026), nicht nachträglich ändern:
   - Wahrheit je Zielstunde: foilbar, wenn an Vingelz oder Ipsach mindestens 4 Zehnminutenmittel der Stunde gerundet ≥ T
     sind (40 min). Nicht foilbar, wenn beide Stationen mindestens 4 Werte haben und keine das erfüllt. Sonst unbekannt.
     Tage im Holdout aus eval/split.json (6.–10.11.2026) bleiben tabu.
   - Modellwert je Zielstunde: Mittel der Stundenwerte an Anfang und Ende der Stunde, Maximum über Vingelz und Ipsach.
   - Prognosen (Wahrscheinlichkeit, dass die Zielstunde foilbar ist):
     · je Modell roh: 1, wenn der Modellwert gerundet ≥ T, sonst 0 (so zeigt die App die Modelle);
     · «Modelle»: Anteil der vier Modelle mit Modellwert ≥ T (die Messlatte «besser als die Modelle»);
     · «Persistenz»: 1, wenn die Stunde vor t0 foilbar war (Seewerte mit 10 min Lieferverzug wie eval/measure.cjs);
     · K1 (lernend): logistische Regression mit Ridge (λ = 1, Merkmale standardisiert), Merkmale fest: Mittel und
       Maximum der Modellwerte / T, Anteil Modelle ≥ T, Seewind der letzten Stunde / T (Maximum der Zehnminutenmittel),
       Änderung zur Stunde davor / T, Vorlauf / 6, Seewind × Vorlauf, Sektor des Modellwinds West/SW (215–280°) und Bise
       (20–110°). Lernt nur aus früheren Wochen: Für jede Testwoche (Montag bis Sonntag) wird auf allen Fällen mit Zieltag
       vor dem Montag gefittet. Getestet wird erst ab der Woche, vor der mindestens 20 foilbare Zielstunden an mindestens
       5 Tagen liegen. Mit jedem Monat wächst so der Lerndatensatz: Das ist das «selbständige Dazulernen».
   - Verglichen wird auf denselben Fällen (Testwochen; alle vier Modelle, Wahrheit und Persistenz bekannt).
   - Mass: Brier-Score je Vorlauf; ΔBrier = K1 − Vergleich, Intervall 90 % aus 2000 Ziehungen ganzer Tage (Startwert fest).
   - K1 besteht, wenn alle Regeln gelten, je Vorlaufgruppe 1–3 h und 4–6 h:
     R1 Fallzahl: mindestens 10 Tage mit foilbaren Zielstunden und mindestens 40 foilbare Zielstunden.
     R2 Besser als die Modelle: ΔBrier gegen «Modelle» und gegen das beste Einzelmodell < 0, obere Intervallgrenze < 0.
     R3 Verlässlich: In jeder Klasse (0–0.1, 0.1–0.3, 0.3–0.5, 0.5–0.7, 0.7–0.9, 0.9–1) mit mindestens 20 Prognosen weicht
        die beobachtete Häufigkeit höchstens 0.15 von der mittleren Prognose ab.
     R4 Verpasst nicht mehr: Bei Alarm ab P ≥ 0.3 erfasst K1 mindestens so viele foilbare Zielstunden wie das beste
        Einzelmodell (Simon: ein verpasster Abend wiegt schwerer als ein Fehlalarm).
     R5 Kontrolle (Lauf mit --T 14): ΔBrier gegen «Modelle» ≤ 0 (Punktwert). Wird von diesem Befehl nicht geprüft,
        sondern im Bericht beider Läufe.
   - Eine spätere Variante (K2, …) gilt erst auf den Wochen nach ihrem Einfrierdatum als unabhängig gemessen; ihr
     Rückblick auf frühere Wochen wird ausgewiesen, zählt für den Entscheid aber nicht. K1 ist vor jeder Messung
     eingefroren (11.12.2026), sein Rückblick zählt.
   Besteht K1, ändert das nichts an der App: Aktivieren ist Simons Entscheid (eval/METHODE.md).

   Aufruf: node eval/kurzfrist.cjs [--T 12] [--bis JJJJ-MM-TT] [--json datei]
   Braucht das Seearchiv (git fetch origin live) und die Läufe (origin/live:laeufe oder node push/laeufe.cjs --ordner
   eval/cache/laeufe). */
"use strict";
const fs = require("fs"), path = require("path"), {execFileSync} = require("child_process");
const ROOT = path.join(__dirname, ".."), C = require(path.join(ROOT, "core.js")), M = require("./measure.cjs");
const arg = (k, d) => { const i = process.argv.indexOf(k); return i>0 ? process.argv[i+1] : d; };
const gestern = C.dayOfDate(new Date(Date.now()-864e5));
const T = +arg("--T", 12), BIS = arg("--bis", gestern), JSONF = arg("--json", null);
const split = JSON.parse(fs.readFileSync(path.join(__dirname, "split.json"), "utf8"));
const tabu = d => d>split.devBis && d<=split.holdoutBis;

/* Verzug bis ein Lauf abrufbar ist, in Stunden (Open-Meteo meta.json, 11.12.2026: CH1 1.95, CH2 3.21, D2 1.28, AROME 4.29) */
const VERZUG = {meteoswiss_icon_ch1:2, meteoswiss_icon_ch2:3.25, icon_d2:1.5, meteofrance_arome_france_hd:4.5};
const MODELLE = Object.keys(VERZUG);
const KURZ = {meteoswiss_icon_ch1:"ICON-CH1", meteoswiss_icon_ch2:"ICON-CH2", icon_d2:"ICON-D2", meteofrance_arome_france_hd:"AROME"};
const LAMBDA = 1, ALARM = 0.3, ZIEHUNGEN = 2000, MIN_LERN = {h:20, tage:5};
const REGEL = {tage:10, stunden:40, klasse:20, abw:0.15};
const KLASSEN = [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1.0001];

const raw = JSON.parse(fs.readFileSync(path.join(ROOT, "users/simon.json"), "utf8"));
const St = Object.assign(C.merge(C.sanitizeCfg(raw)), {T});
const [H0, H1] = C.WINS[St.win];

/* ---- Seemessung ---- */
const {lk} = M.loadArchive([], true);
const SEE = C.LAKE.filter(L=>St.spots[L.id]).map(L=>L.id);
const reihe = {};
SEE.forEach(id=>{ reihe[id] = ((lk.st[id] && lk.st[id].rows) || []).filter(r=>r.mean!=null).map(r=>({t:Date.parse(r.t), v:r.mean})).sort((a,b)=>a.t-b.t); });
const lastIdx = (rows, t) => { let lo = 0, hi = rows.length-1, k = -1; while(lo<=hi){ const m = (lo+hi)>>1; if(rows[m].t<=t){ k = m; lo = m+1; } else hi = m-1; } return k; };
function werte(id, a, b){ const r = reihe[id], out = []; let i = lastIdx(r, a-1)+1; for(; i<r.length && r[i].t<b; i++) out.push(r[i].v); return out; }
/* Wahrheit der Stunde [a, a+1h): 1, 0 oder null; dazu das Maximum der Zehnminutenmittel */
function stunde(a){
  let ja = false, alleBekannt = true, mx = null;
  SEE.forEach(id=>{ const w = werte(id, a, a+3600e3);
    if(w.length<4){ alleBekannt = false; return; }
    if(w.filter(v=>C.over(v, St)).length>=4) ja = true;
    w.forEach(v=>{ if(mx==null || v>mx) mx = v; }); });
  return {y: ja ? 1 : alleBekannt ? 0 : null, mx};
}

/* ---- Modellläufe ---- */
const git = args => execFileSync("git", args, {cwd:ROOT, encoding:"utf8", stdio:["ignore","pipe","ignore"], maxBuffer:256<<20});
const LAEUFE = {};    /* modell → [{t, spots}] nach Start sortiert */
function nimm(f){ Object.keys(f.runs||{}).forEach(m=>Object.keys(f.runs[m]).forEach(hh=>{
  const t = Date.parse(`${f.day}T${hh}:00:00Z`); (LAEUFE[m] || (LAEUFE[m] = new Map())).set(t, f.runs[m][hh]); })); }
let nDateien = 0;
try{ git(["ls-tree","origin/live","laeufe/"]).split("\n").filter(Boolean).forEach(l=>{ try{ nimm(JSON.parse(git(["cat-file","blob",l.split(/\s+/)[2]]))); nDateien++; }catch(e){} }); }catch(e){}
const LOKAL = path.join(__dirname, "cache", "laeufe");
if(fs.existsSync(LOKAL)) fs.readdirSync(LOKAL).filter(f=>/^\d{4}-\d{2}-\d{2}\.json$/.test(f)).forEach(f=>{ try{ nimm(JSON.parse(fs.readFileSync(path.join(LOKAL, f), "utf8"))); nDateien++; }catch(e){} });
Object.keys(LAEUFE).forEach(m=>{ LAEUFE[m] = [...LAEUFE[m].entries()].map(([t, sp])=>({t, sp})).sort((a,b)=>a.t-b.t); });
if(!MODELLE.every(m=>LAEUFE[m] && LAEUFE[m].length)){ console.error("Modellläufe fehlen: node push/laeufe.cjs --ordner eval/cache/laeufe (oder git fetch origin live)."); process.exit(1); }

/* Modellwert für die Zielstunde [a, a+1h) mit dem jüngsten Lauf, der zu t0 abrufbar war */
const STEP = Object.fromEntries(require(path.join(ROOT, "push/laeufe.cjs")).MODELLE.map(x=>[x.id, x.step*3600e3]));
function modellwert(m, t0, a){
  const ab = t0 - VERZUG[m]*3600e3, L = LAEUFE[m], k = lastIdx(L, ab); if(k<0) return null;
  /* fehlt im Archiv der Lauf, den die App zu t0 gehabt hätte, zählt der Fall nicht (sonst stünde das Modell zu schlecht da) */
  if(L[k].t < Math.floor(ab/STEP[m])*STEP[m]) return null;
  const run = L[k], i = Math.round((a - run.t)/3600e3); if(i<0 || i+1>=24+1) return null;
  let best = null;
  SEE.forEach(id=>{ const s = run.sp[id]; if(!s) return; const v0 = s.ws[i], v1 = s.ws[i+1]; if(v0==null || v1==null) return;
    const v = (v0+v1)/2; if(best==null || v>best.v) best = {v, wd:s.wd[i]}; });
  return best;
}
const inBogen = (d, a, b) => d!=null && d>=a && d<b;

/* ---- Fälle ---- */
const FAELLE = [];
const tage = new Set();
for(let t0 = Date.parse("2026-10-16T00:00:00Z"); C.dayOfDate(new Date(t0))<=BIS; t0 += 3600e3){
  const h = C.localHour(new Date(t0)); if(h<6 || h>20) continue;
  /* Seewind vor t0 mit Lieferverzug (wie eval/measure.cjs): die Stunde bis t0 − VERZUG */
  const lag = M.VERZUG*60000, vor = stunde(t0-3600e3-lag), vor2 = stunde(t0-7200e3-lag);
  if(vor.y==null || vor.mx==null || vor2.mx==null) continue;
  for(let L=1; L<=6; L++){
    const a = t0 + (L-1)*3600e3, day = C.dayOfDate(new Date(a)), ha = C.localHour(new Date(a));
    if(day>BIS || tabu(day) || ha<H0 || ha>=H1) continue;
    const w = stunde(a); if(w.y==null) continue;
    const mw = MODELLE.map(m=>modellwert(m, t0, a)); if(mw.some(x=>x==null)) continue;
    const v = mw.map(x=>x.v), mean = v.reduce((s,x)=>s+x,0)/v.length, max = Math.max(...v), anteil = v.filter(x=>C.over(x, St)).length/v.length;
    /* Sektor aus dem Mittel der Richtungsvektoren */
    let sx = 0, sy = 0; mw.forEach(x=>{ if(x.wd!=null){ sx += Math.sin(x.wd*Math.PI/180); sy += Math.cos(x.wd*Math.PI/180); } });
    const wd = (Math.atan2(sx, sy)*180/Math.PI+360)%360;
    const see = vor.mx/T, dsee = (vor.mx-vor2.mx)/T;
    FAELLE.push({t0, a, L, day, y:w.y, roh:Object.fromEntries(MODELLE.map((m,i)=>[m, C.over(v[i], St) ? 1 : 0])), modelle:anteil, pers:vor.y,
      x:[mean/T, max/T, anteil, see, dsee, L/6, see*L/6, inBogen(wd,215,280)?1:0, inBogen(wd,20,110)?1:0]});
    tage.add(day);
  }
}

/* ---- K1: logistische Regression mit Ridge, Newton-Verfahren ---- */
function fit(X, y){
  const n = X.length, p = X[0].length, mu = [], sd = [];
  for(let j=0;j<p;j++){ const c = X.map(r=>r[j]); const m = c.reduce((s,v)=>s+v,0)/n; const s = Math.sqrt(c.reduce((q,v)=>q+(v-m)*(v-m),0)/n) || 1; mu.push(m); sd.push(s); }
  const Z = X.map(r=>[1, ...r.map((v,j)=>(v-mu[j])/sd[j])]), q = p+1;
  let w = new Array(q).fill(0);
  for(let it=0; it<50; it++){
    const g = new Array(q).fill(0), Hm = Array.from({length:q}, ()=>new Array(q).fill(0));
    Z.forEach((z,i)=>{ const e = Math.max(-30, Math.min(30, z.reduce((s,v,j)=>s+v*w[j],0))), pr = 1/(1+Math.exp(-e)), r = pr*(1-pr);
      for(let j=0;j<q;j++){ g[j] += (pr-y[i])*z[j]; for(let k=0;k<q;k++) Hm[j][k] += r*z[j]*z[k]; } });
    for(let j=1;j<q;j++){ g[j] += LAMBDA*w[j]; Hm[j][j] += LAMBDA; }
    const d = loese(Hm, g); let gross = 0;
    for(let j=0;j<q;j++){ w[j] -= d[j]; gross = Math.max(gross, Math.abs(d[j])); }
    if(gross<1e-7) break;
  }
  return x => { const e = w[0] + x.reduce((s,v,j)=>s+w[j+1]*(v-mu[j])/sd[j], 0); return 1/(1+Math.exp(-Math.max(-30, Math.min(30, e)))); };
}
function loese(A, b){   /* Gauss mit Pivot */
  const n = b.length, M2 = A.map((r,i)=>[...r, b[i]]);
  for(let c=0;c<n;c++){ let p = c; for(let r=c+1;r<n;r++) if(Math.abs(M2[r][c])>Math.abs(M2[p][c])) p = r;
    [M2[c], M2[p]] = [M2[p], M2[c]]; const d = M2[c][c] || 1e-12;
    for(let r=0;r<n;r++){ if(r===c) continue; const f = M2[r][c]/d; for(let k=c;k<=n;k++) M2[r][k] -= f*M2[c][k]; } }
  return M2.map((r,i)=>r[n]/(r[i] || 1e-12));
}
/* Montag der Woche (Ortszeit) als Tagesstring */
const montag = day => { const d = new Date(day+"T12:00:00Z"), wd = (d.getUTCDay()+6)%7; return new Date(d - wd*864e5).toISOString().slice(0,10); };
const wochen = [...new Set(FAELLE.map(f=>montag(f.day)))].sort();
const TEST = [];
let ersteTestwoche = null;
wochen.forEach(W=>{
  const lern = FAELLE.filter(f=>f.day<W), pos = lern.filter(f=>f.y===1);
  if(pos.length<MIN_LERN.h || new Set(pos.map(f=>f.day)).size<MIN_LERN.tage) return;
  if(!ersteTestwoche) ersteTestwoche = W;
  const p = fit(lern.map(f=>f.x), lern.map(f=>f.y));
  FAELLE.filter(f=>montag(f.day)===W).forEach(f=>TEST.push(Object.assign({k1:p(f.x)}, f)));
});

/* ---- Masse ---- */
const PROG = [["K1", f=>f.k1], ["Modelle", f=>f.modelle], ["Persistenz", f=>f.pers], ...MODELLE.map(m=>[KURZ[m], f=>f.roh[m]])];
const brier = (F, g) => F.length ? F.reduce((s,f)=>s+(g(f)-f.y)**2, 0)/F.length : null;
let seed = 20261211; const zufall = () => { seed = (seed*1103515245+12345) % 2147483648; return seed/2147483648; };
function intervall(F, g1, g2){
  const perTag = {}; F.forEach(f=>(perTag[f.day] || (perTag[f.day] = [])).push((g1(f)-f.y)**2-(g2(f)-f.y)**2));
  const T2 = Object.values(perTag); if(!T2.length) return [null, null];
  const ds = [];
  for(let b=0;b<ZIEHUNGEN;b++){ let s = 0, n = 0; for(let i=0;i<T2.length;i++){ const x = T2[Math.floor(zufall()*T2.length)]; x.forEach(v=>{ s += v; }); n += x.length; } ds.push(s/n); }
  ds.sort((a,b)=>a-b);
  return [ds[Math.floor(0.05*ZIEHUNGEN)], ds[Math.floor(0.95*ZIEHUNGEN)]];
}
const f3 = v => v==null ? "–" : v.toFixed(3), pct = v => v==null ? "–" : Math.round(100*v)+" %";
const nPos = F => F.filter(f=>f.y===1).length, nTagePos = F => new Set(F.filter(f=>f.y===1).map(f=>f.day)).size;

console.log(`Kurzfristprognose: T ${T} kn, Zeitfenster ${C.WINS[St.win][2]}, Seestationen ${SEE.join("+")}, bis ${BIS}`);
console.log(`Läufe: ${nDateien} Tagesdateien; ${MODELLE.map(m=>KURZ[m]+" "+LAEUFE[m].length).join(", ")}. Verzug bis abrufbar: ${MODELLE.map(m=>KURZ[m]+" "+VERZUG[m]+" h").join(", ")}`);
console.log(`Fälle: ${FAELLE.length} (Stunde × Vorlauf) an ${tage.size} Tagen, davon foilbar ${nPos(FAELLE)} an ${nTagePos(FAELLE)} Tagen. Holdout 6.–10.11. tabu.`);
console.log(`Lernen: erste Testwoche ab ${ersteTestwoche || "– (zu wenig foilbare Stunden zum Lernen)"}; Testfälle ${TEST.length}, davon foilbar ${nPos(TEST)} an ${nTagePos(TEST)} Tagen.\n`);

const R = {T, bis:BIS, faelle:FAELLE.length, test:TEST.length, gruppen:{}};
/* Rückblick über alle Fälle: Wie gut sind die Modelle und die Persistenz? Braucht kein Lernen. */
if(FAELLE.length){
  const OHNE = PROG.filter(p=>p[0]!=="K1");
  console.log("Rückblick, alle Fälle: Brier-Score je Vorlauf (kleiner ist besser)");
  console.log(["Vorlauf".padEnd(8), "Fälle", "foilb.", ...OHNE.map(p=>p[0].padStart(10))].join(" "));
  for(let L=1; L<=6; L++){ const F = FAELLE.filter(f=>f.L===L);
    console.log([(L-1)+"–"+L+" h".padEnd(4), String(F.length).padStart(5), String(nPos(F)).padStart(6), ...OHNE.map(p=>f3(brier(F, p[1])).padStart(10))].join(" ")); }
  const P = nPos(FAELLE), N = FAELLE.length-P;
  console.log(`Modell ≥ T als Ja/Nein über alle Vorläufe (${P} foilbare, ${N} ruhige Zielstunden): `
    + MODELLE.map(m=>`${KURZ[m]} erfasst ${pct(FAELLE.filter(f=>f.y===1 && f.roh[m]===1).length/P)}, Fehlalarm ${pct(FAELLE.filter(f=>f.y===0 && f.roh[m]===1).length/N)}`).join(" · ")
    + ` · Mehrheit (≥ 3 von 4) erfasst ${pct(FAELLE.filter(f=>f.y===1 && f.modelle>=0.75).length/P)}, Fehlalarm ${pct(FAELLE.filter(f=>f.y===0 && f.modelle>=0.75).length/N)}\n`);
  R.rueckblick = {foilbar:P, ruhig:N, tage:nTagePos(FAELLE)};
}
if(TEST.length){
  console.log("Brier-Score je Vorlauf (kleiner ist besser; Testwochen, dieselben Fälle für alle):");
  console.log(["Vorlauf".padEnd(8), "Fälle", "foilb.", ...PROG.map(p=>p[0].padStart(10))].join(" "));
  for(let L=1; L<=6; L++){ const F = TEST.filter(f=>f.L===L);
    console.log([(L-1)+"–"+L+" h".padEnd(4), String(F.length).padStart(5), String(nPos(F)).padStart(6), ...PROG.map(p=>f3(brier(F, p[1])).padStart(10))].join(" ")); }

  console.log("\nGruppen und Regeln:");
  const ok = {};
  [["1–3 h", 1, 3], ["4–6 h", 4, 6]].forEach(([name, a, b])=>{
    const F = TEST.filter(f=>f.L>=a && f.L<=b);
    const roh = MODELLE.map(m=>({m, b:brier(F, f=>f.roh[m])})).sort((x,y)=>x.b-y.b)[0];
    const bK = brier(F, f=>f.k1), bM = brier(F, f=>f.modelle), bP = brier(F, f=>f.pers);
    const iM = intervall(F, f=>f.k1, f=>f.modelle), iR = intervall(F, f=>f.k1, f=>f.roh[roh.m]);
    const r1 = nTagePos(F)>=REGEL.tage && nPos(F)>=REGEL.stunden;
    const r2 = bK-bM<0 && bK-roh.b<0 && iM[1]!=null && iM[1]<0 && iR[1]<0;
    const kl = []; for(let i=0;i<KLASSEN.length-1;i++){ const G = F.filter(f=>f.k1>=KLASSEN[i] && f.k1<KLASSEN[i+1]);
      if(G.length) kl.push({von:KLASSEN[i], n:G.length, p:G.reduce((s,f)=>s+f.k1,0)/G.length, o:G.reduce((s,f)=>s+f.y,0)/G.length}); }
    const r3 = kl.filter(k=>k.n>=REGEL.klasse).every(k=>Math.abs(k.p-k.o)<=REGEL.abw);
    const erfK = F.filter(f=>f.y===1 && f.k1>=ALARM).length, erfR = F.filter(f=>f.y===1 && f.roh[roh.m]===1).length;
    const faK = F.filter(f=>f.y===0 && f.k1>=ALARM).length, faR = F.filter(f=>f.y===0 && f.roh[roh.m]===1).length;
    const r4 = erfK>=erfR;
    ok[name] = r1 && r2 && r3 && r4;
    R.gruppen[name] = {faelle:F.length, foilbar:nPos(F), tage:nTagePos(F), brier:{K1:bK, Modelle:bM, Persistenz:bP, bestesModell:roh.b},
      bestesModell:KURZ[roh.m], dModelle:{wert:bK-bM, iv:iM}, dBestes:{wert:bK-roh.b, iv:iR}, klassen:kl, erfasst:{K1:erfK, bestes:erfR}, fehlalarm:{K1:faK, bestes:faR}, regeln:{r1, r2, r3, r4}};
    console.log(`${name}: ${F.length} Fälle, ${nPos(F)} foilbare Zielstunden an ${nTagePos(F)} Tagen`);
    console.log(`  Brier K1 ${f3(bK)} · Modelle ${f3(bM)} · bestes Einzelmodell ${KURZ[roh.m]} ${f3(roh.b)} · Persistenz ${f3(bP)}`);
    console.log(`  ΔBrier K1 − Modelle ${f3(bK-bM)} [${f3(iM[0])}, ${f3(iM[1])}] · K1 − ${KURZ[roh.m]} ${f3(bK-roh.b)} [${f3(iR[0])}, ${f3(iR[1])}]`);
    console.log(`  Verlässlichkeit K1: ${kl.map(k=>`${k.von.toFixed(1)}+ n ${k.n}: P ${k.p.toFixed(2)} / beob. ${k.o.toFixed(2)}`).join(" · ")}`);
    console.log(`  Alarm ab P ≥ ${ALARM}: K1 erfasst ${erfK} von ${nPos(F)} foilbaren Stunden, ${faK} Fehlalarme · ${KURZ[roh.m]} ≥ T: ${erfR}, ${faR} Fehlalarme`);
    console.log(`  R1 Fallzahl ${r1?"ja":"nein"} · R2 besser als die Modelle ${r2?"ja":"nein"} · R3 verlässlich ${r3?"ja":"nein"} · R4 verpasst nicht mehr ${r4?"ja":"nein"}`);
  });
  R.besteht = Object.values(ok).every(Boolean);
  console.log(`\nK1 ${R.besteht ? "besteht R1–R4 in beiden Gruppen (R5: Lauf mit --T 14 prüfen). Entscheid nötig." : "besteht nicht. Keine Änderung."}`);
} else {
  R.besteht = false;
  console.log("Noch keine Testwoche: zu wenig foilbare Zielstunden zum Lernen. Keine Änderung.");
}
console.log("Brier: mittlere quadratische Abweichung der Wahrscheinlichkeit von 0/1. Intervall: 90 %, ganze Tage gezogen.");
if(JSONF) fs.writeFileSync(JSONF, JSON.stringify(R, null, 1)+"\n");
