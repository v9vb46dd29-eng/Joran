#!/usr/bin/env node
/* Joran — Kurzfristprognose 1 bis 6 h: Wie gut treffen die Modelle den See, und schlägt eine lernende Prognose sie?
   Besitzer, 11.12.2026: «Die Prognose soll die Modelle lokal übertreffen, kurzfristig bis zu 6 Std. Claude soll mit
   wachsendem Datensatz selbständig dazulernen.» Auswertung, ändert nichts an der App (Skill modell-messen). Den Entscheid,
   ob die App die lernende Prognose zeigt, fällt der monatliche Lernlauf (eval/lernlauf.cjs) mit diesen Regeln.

   Nachspielen wie im Betrieb: Zu jeder vollen Stunde t0 (06 bis 20 Uhr Ortszeit) kennt jedes Modell nur seinen jüngsten
   Lauf, der zu t0 schon abrufbar war (Start + VERZUG; gemessen an Open-Meteo, 11.12.2026). Läufe aus push/laeufe.cjs
   (Branch live, laeufe/; lokal eval/cache/laeufe). Zielstunde für Vorlauf L: [t0+(L-1) h, t0+L h), L = 1 bis 6, nur
   Zielstunden im Zeitfenster aus users/simon.json. Fehlt im Archiv der Lauf, den ein Modell zu t0 gehabt hätte, zählt der
   Fall nicht. Merkmale, Seestunde, Modellwert und Lernen rechnet der Kern (core/kurzfrist.js), wie in der App.

   Festgelegt vor der ersten Messung (11.12.2026), nicht nachträglich ändern:
   - Wahrheit je Zielstunde: foilbar, wenn an Vingelz oder Ipsach mindestens 4 Zehnminutenmittel der Stunde gerundet ≥ T
     sind (40 min). Nicht foilbar, wenn beide Stationen mindestens 4 Werte haben und keine das erfüllt. Sonst unbekannt.
     Tage im Holdout aus eval/split.json (6.–10.11.2026) bleiben tabu.
   - Modellwert je Zielstunde: Mittel der Stundenwerte an Anfang und Ende der Stunde, Maximum über Vingelz und Ipsach.
   - Prognosen (Wahrscheinlichkeit, dass die Zielstunde foilbar ist):
     · je Modell roh: 1, wenn der Modellwert gerundet ≥ T, sonst 0 (so zeigt die App die Modelle);
     · «Modelle»: Anteil der vier Modelle mit Modellwert ≥ T (die Messlatte «besser als die Modelle»);
     · «Persistenz»: 1, wenn die Stunde vor t0 foilbar war (Seewerte mit 10 min Lieferverzug wie eval/measure.cjs);
     · K1 (lernend, K1b und K3 siehe Varianten): logistische Regression mit Ridge (λ = 1, Merkmale standardisiert), Merkmale fest: Mittel und
       Maximum der Modellwerte / T, Anteil Modelle ≥ T, Seewind der letzten Stunde / T (Maximum der Zehnminutenmittel),
       Änderung zur Stunde davor / T, Vorlauf / 6, Seewind × Vorlauf, Sektor des Modellwinds West/SW (215–280°) und Bise
       (20–110°). Lernt nur aus früheren Wochen: Für jede Testwoche (Montag bis Sonntag) wird auf allen Fällen mit Zieltag
       vor dem Montag gefittet. Getestet wird erst ab der Woche, vor der mindestens 20 foilbare Zielstunden an mindestens
       5 Tagen liegen. Mit jedem Monat wächst so der Lerndatensatz: Das ist das «selbständige Dazulernen».
   - Verglichen wird auf denselben Fällen (Testwochen; alle vier Modelle, Wahrheit und Persistenz bekannt).
   - Mass: Brier-Score je Vorlauf; ΔBrier = Variante − Vergleich, Intervall 90 % aus 2000 Ziehungen ganzer Tage
     (Startwert fest, je Messung neu gesetzt).
   - Eine Variante besteht, wenn alle Regeln gelten, je Vorlaufgruppe 1–3 h und 4–6 h:
     R1 Fallzahl: mindestens 10 Tage mit foilbaren Zielstunden und mindestens 40 foilbare Zielstunden.
     R2 Deutlich besser als die Modelle: ΔBrier gegen «Modelle» und gegen das beste Einzelmodell < 0, obere
        Intervallgrenze < 0, und der Brier-Score mindestens 20 % kleiner als der des besten Einzelmodells
        (1 − B_Variante / B_bestes ≥ 0.20), und auch diese 20 % gesichert: obere Intervallgrenze von
        B_Variante − 0.8 · B_bestes < 0 (eigene Ziehungen, Startwert fest). Die 20 % hat der Besitzer am 11.12.2026 nach der
        ersten Messung festgelegt («die Meteo-Modelle sollen lokal deutlich übertroffen werden»), dass sie gesichert sein
        müssen am selben Tag nach dem Hinweis des Reviewers. Beides verschärft die Regel, nichts ist gelockert.
     R3 Verlässlich: In jeder Klasse (0–0.1, 0.1–0.3, 0.3–0.5, 0.5–0.7, 0.7–0.9, 0.9–1) mit mindestens 20 Prognosen weicht
        die beobachtete Häufigkeit höchstens 0.15 von der mittleren Prognose ab. Zusätzlich der ganze mittlere Bereich
        0.1–0.9 zusammen, ab 20 Prognosen, ebenfalls höchstens 0.15 (Besitzer, 11.12.2026, nach dem Hinweis des Reviewers:
        sonst fällt eine zu vorsichtige Prognose nicht auf, wenn jede Klasse für sich zu klein ist).
     R4 Verpasst nicht mehr: Bei Alarm ab P ≥ 0.3 erfasst die Variante mindestens so viele foilbare Zielstunden wie das
        beste Einzelmodell (Besitzer: ein verpasster Abend wiegt schwerer als ein Fehlalarm).
     R5 Kontrolle (Messung mit T 14): ΔBrier gegen «Modelle» ≤ 0 (Punktwert) in beiden Gruppen. Diese Messung weist R5
        je Variante aus; zusammengeführt wird im Lernlauf.
   - Varianten (VARIANTEN unten). Eine spätere Variante gilt erst auf den Wochen ab ihrem Startmontag («ab») als
     unabhängig gemessen; ihr Rückblick auf frühere Wochen wird ausgewiesen, zählt für den Entscheid aber nicht. K1 ist
     vor jeder Messung eingefroren (11.12.2026), sein Rückblick zählt. K1b ist am 11.12.2026 eingefroren und zählt ab
     der Woche vom 14.12.2026: dieselbe Regression, aber jedes Modell mit eigenem Gewicht statt Mittel, Maximum und
     Anteil (Satz «einzeln» in core/kurzfrist.js). Gewählt nach einer Probe auf den Testwochen bis 10.12. (zählt nicht):
     weniger Strafe (λ 0.1) rechnete fast gleich wie K1, Merkmale zur Persistenz brachten nichts.
     K3 ist am 12.12.2026 eingefroren, ohne Probe auf den Testwochen, und zählt ab der Woche vom 14.12.2026: K1 und drei
     Merkmale der Schichtung bei t0 (Satz «k3» in core/kurzfrist.js): Temperaturabnahme Cressier → Chasseral in K je km,
     Kammwind Chasseral und das Produkt (Kopplung). Werte mit Lieferverzug 10 min, höchstens 60 min alt; fehlt einer,
     gilt 6.5 K je km bzw. 0 kn. Grund: eval/joran-druck.cjs (2020–2025: Nordwest auf dem Kamm kommt nur bei durchmischter
     Luft in Cressier an; Druck allein trägt nicht) und das Lagebild vom 10.11.2026 (West: Ipsach 18 kn durchmischt, 2 kn
     stabil). Daten: eval/data/stationen/ (node eval/stationen.cjs).
   Aktiv wird höchstens eine Variante, und nur über den Lernlauf (Besitzer, 11.12.2026: «Automatisch nach Regeln»).

   Aufruf: node eval/kurzfrist.cjs [--T 12] [--bis JJJJ-MM-TT] [--json datei]
   Braucht das Seearchiv (git fetch origin live), die Läufe (origin/live:laeufe oder node push/laeufe.cjs --ordner
   eval/cache/laeufe) und für K3 das Stationsarchiv (eval/data/stationen/, vorher node eval/stationen.cjs). */
"use strict";
const fs = require("fs"), path = require("path"), {execFileSync} = require("child_process");
const ROOT = path.join(__dirname, ".."), C = require(path.join(ROOT, "core.js")), M = require("./measure.cjs");
const split = JSON.parse(fs.readFileSync(path.join(__dirname, "split.json"), "utf8"));
const tabu = d => d>split.devBis && d<=split.holdoutBis;

const VERZUG = C.KF.VERZUG, MODELLE = Object.keys(VERZUG);
const KURZ = {meteoswiss_icon_ch1:"ICON-CH1", meteoswiss_icon_ch2:"ICON-CH2", icon_d2:"ICON-D2", meteofrance_arome_france_hd:"AROME"};
const VARIANTEN = [
  {name:"K1",  satz:"k1",      lambda:1, ab:null,         eingefroren:"2026-12-11"},
  {name:"K1b", satz:"einzeln", lambda:1, ab:"2026-12-14", eingefroren:"2026-12-11"},
  {name:"K3",  satz:"k3",      lambda:1, ab:"2026-12-14", eingefroren:"2026-12-12"}];
const ALARM = 0.3, ZIEHUNGEN = 2000, MIN_LERN = {h:20, tage:5}, SEED = 20261211;
const REGEL = {tage:10, stunden:40, klasse:20, abw:0.15, skill:0.20};
const KLASSEN = [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1.0001];
const GRUPPEN = [["1–3 h", 1, 3], ["4–6 h", 4, 6]];
const START = "2026-10-16";

/* ---- Daten (einmal laden) ---- */
const git = args => execFileSync("git", args, {cwd:ROOT, encoding:"utf8", stdio:["ignore","pipe","ignore"], maxBuffer:256<<20});
const lastIdx = (rows, t) => { let lo = 0, hi = rows.length-1, k = -1; while(lo<=hi){ const m = (lo+hi)>>1; if(rows[m].t<=t){ k = m; lo = m+1; } else hi = m-1; } return k; };
let DATEN = null;
function ladeDaten(){
  if(DATEN) return DATEN;
  const {lk} = M.loadArchive([], true);
  const reihe = {};
  C.LAKE.forEach(L=>{ reihe[L.id] = ((lk.st[L.id] && lk.st[L.id].rows) || []).filter(r=>r.mean!=null).map(r=>({t:Date.parse(r.t), v:r.mean})).sort((a,b)=>a.t-b.t); });
  const LAEUFE = {};    /* modell → [{t, sp}] nach Start sortiert */
  const nimm = f => Object.keys(f.runs||{}).forEach(m=>Object.keys(f.runs[m]).forEach(hh=>{
    const t = Date.parse(`${f.day}T${hh}:00:00Z`); (LAEUFE[m] || (LAEUFE[m] = new Map())).set(t, f.runs[m][hh]); }));
  let nDateien = 0;
  try{ git(["ls-tree","origin/live","laeufe/"]).split("\n").filter(Boolean).forEach(l=>{ try{ nimm(JSON.parse(git(["cat-file","blob",l.split(/\s+/)[2]]))); nDateien++; }catch(e){} }); }catch(e){}
  const LOKAL = path.join(__dirname, "cache", "laeufe");
  if(fs.existsSync(LOKAL)) fs.readdirSync(LOKAL).filter(f=>/^\d{4}-\d{2}-\d{2}\.json$/.test(f)).forEach(f=>{ try{ nimm(JSON.parse(fs.readFileSync(path.join(LOKAL, f), "utf8"))); nDateien++; }catch(e){} });
  Object.keys(LAEUFE).forEach(m=>{ LAEUFE[m] = [...LAEUFE[m].entries()].map(([t, sp])=>({t, sp})).sort((a,b)=>a.t-b.t); });
  const fehlt = MODELLE.filter(m=>!(LAEUFE[m] && LAEUFE[m].length));
  const STAT = require("./stationen.cjs").lade();   /* Schichtung für K3 (eval/data/stationen/) */
  return (DATEN = {reihe, LAEUFE, nDateien, fehlt, STAT});
}

/* Einstellungen wie in der App: Datei des Besitzers, Schwelle T */
function einstellungen(T){
  const raw = JSON.parse(fs.readFileSync(path.join(ROOT, "users/simon.json"), "utf8"));
  return Object.assign(C.merge(C.sanitizeCfg(raw)), {T});
}

/* ---- Fälle: Stunde t0 × Vorlauf L ---- */
const STEP = Object.fromEntries(require(path.join(ROOT, "push/laeufe.cjs")).MODELLE.map(x=>[x.id, x.step*3600e3]));
function faelle(T, bis){
  const D = ladeDaten(), St = einstellungen(T), [H0, H1] = C.WINS[St.win];
  const SEE = C.LAKE.filter(L=>St.spots[L.id]).map(L=>L.id);
  const reihen = Object.fromEntries(SEE.map(id=>[id, D.reihe[id]]));
  const stunde = a => C.kfSeeStunde(reihen, a, St);
  /* Modellwert für die Zielstunde [a, a+1h) mit dem jüngsten Lauf, der zu t0 abrufbar war */
  function modellwert(m, t0, a){
    const ab = t0 - VERZUG[m]*3600e3, L = D.LAEUFE[m], k = lastIdx(L, ab); if(k<0) return null;
    /* fehlt im Archiv der Lauf, den die App zu t0 gehabt hätte, zählt der Fall nicht (sonst stünde das Modell zu schlecht da) */
    if(L[k].t < Math.floor(ab/STEP[m])*STEP[m]) return null;
    const run = L[k], i = Math.round((a - run.t)/3600e3); if(i<0 || i+1>=24+1) return null;
    return C.kfModellwert(SEE.map(id=>{ const s = run.sp[id]; return s ? {v0:s.ws[i], v1:s.ws[i+1], wd:s.wd[i]} : null; }));
  }
  const F = [], tage = new Set();
  for(let t0 = Date.parse(START+"T00:00:00Z"); C.dayOfDate(new Date(t0))<=bis; t0 += 3600e3){
    const h = C.localHour(new Date(t0)); if(h<6 || h>20) continue;
    /* Seewind vor t0 mit Lieferverzug (wie eval/measure.cjs): die Stunde bis t0 − VERZUG */
    const lag = C.KF.SEE_VERZUG*60000, vor = stunde(t0-3600e3-lag), vor2 = stunde(t0-7200e3-lag);
    if(vor.y==null || vor.mx==null || vor2.mx==null) continue;
    const sch = C.kfSchicht(D.STAT, t0);
    for(let L=1; L<=C.KF.VORLAUF; L++){
      const a = t0 + (L-1)*3600e3, day = C.dayOfDate(new Date(a)), ha = C.localHour(new Date(a));
      if(day>bis || tabu(day) || ha<H0 || ha>=H1) continue;
      const w = stunde(a); if(w.y==null) continue;
      const mw = MODELLE.map(m=>modellwert(m, t0, a)); if(mw.some(x=>x==null)) continue;
      const {k1, einzeln, k3, anteil} = C.kfMerkmale(mw, vor.mx, vor2.mx, L, St, sch);
      F.push({t0, a, L, day, y:w.y, v:mw.map(z=>z.v), roh:Object.fromEntries(MODELLE.map((m,i)=>[m, C.over(mw[i].v, St) ? 1 : 0])), modelle:anteil, pers:vor.y,
        schicht:sch.lapse!=null && sch.kamm!=null, xs:{k1, einzeln, k3}});
      tage.add(day);
    }
  }
  return {St, SEE, F, tage};
}

/* ---- Lernen: je Testwoche auf allen früheren Wochen fitten, jede Variante auf denselben Fällen ---- */
const montag = day => { const d = new Date(day+"T12:00:00Z"), wd = (d.getUTCDay()+6)%7; return new Date(d - wd*864e5).toISOString().slice(0,10); };
function vorwaerts(F){
  const wochen = [...new Set(F.map(f=>montag(f.day)))].sort(), TEST = [];
  let ersteTestwoche = null;
  wochen.forEach(W=>{
    const lern = F.filter(f=>f.day<W), pos = lern.filter(f=>f.y===1);
    if(pos.length<MIN_LERN.h || new Set(pos.map(f=>f.day)).size<MIN_LERN.tage) return;
    if(!ersteTestwoche) ersteTestwoche = W;
    const y = lern.map(f=>f.y);
    const par = Object.fromEntries(VARIANTEN.map(v=>[v.name, C.kfFit(lern.map(f=>f.xs[v.satz]), y, v.lambda)]));
    F.filter(f=>montag(f.day)===W).forEach(f=>TEST.push(Object.assign({p:Object.fromEntries(VARIANTEN.map(v=>[v.name, C.kfP(par[v.name], f.xs[v.satz])])), woche:W}, f)));
  });
  return {TEST, ersteTestwoche};
}
/* Gewichte auf allen Fällen (für die App) */
const endfit = (F, v) => C.kfFit(F.map(f=>f.xs[v.satz]), F.map(f=>f.y), v.lambda);

/* ---- Masse ---- */
const brier = (F, g) => F.length ? F.reduce((s,f)=>s+(g(f)-f.y)**2, 0)/F.length : null;
let seed = SEED; const zufallStd = () => { seed = (seed*1103515245+12345) % 2147483648; return seed/2147483648; };
/* Für das 20-%-Intervall eigene Ziehungen, damit die übrigen Intervalle dieselben bleiben */
let seed20 = SEED+20; const zufall20 = () => { seed20 = (seed20*1103515245+12345) % 2147483648; return seed20/2147483648; };
function intervall(F, g1, g2, k, rnd){
  k = k==null ? 1 : k; const zufall = rnd || (()=>zufallStd());
  const perTag = {}; F.forEach(f=>(perTag[f.day] || (perTag[f.day] = [])).push((g1(f)-f.y)**2-k*(g2(f)-f.y)**2));
  const T2 = Object.values(perTag); if(!T2.length) return [null, null];
  const ds = [];
  for(let b=0;b<ZIEHUNGEN;b++){ let s = 0, n = 0; for(let i=0;i<T2.length;i++){ const x = T2[Math.floor(zufall()*T2.length)]; x.forEach(v=>{ s += v; }); n += x.length; } ds.push(s/n); }
  ds.sort((a,b)=>a-b);
  return [ds[Math.floor(0.05*ZIEHUNGEN)], ds[Math.floor(0.95*ZIEHUNGEN)]];
}
const nPos = F => F.filter(f=>f.y===1).length, nTagePos = F => new Set(F.filter(f=>f.y===1).map(f=>f.day)).size;

/* Eine Variante auf ihren zählenden Testwochen: je Gruppe Brier, ΔBrier mit Intervall, Verlässlichkeit, Alarm, R1–R5 */
function bewerte(TEST, v, T){
  const g = f=>f.p[v.name], Z = TEST.filter(f=>!v.ab || f.woche>=v.ab), gruppen = {};
  GRUPPEN.forEach(([name, a, b])=>{
    const F = Z.filter(f=>f.L>=a && f.L<=b);
    if(!F.length){ gruppen[name] = {faelle:0, foilbar:0, tage:0, regeln:{r1:false, r2:false, r3:false, r4:false, r5:false}}; return; }
    const roh = MODELLE.map(m=>({m, b:brier(F, f=>f.roh[m])})).sort((x,y)=>x.b-y.b)[0];
    const bK = brier(F, g), bM = brier(F, f=>f.modelle), bP = brier(F, f=>f.pers);
    const iM = intervall(F, g, f=>f.modelle), iR = intervall(F, g, f=>f.roh[roh.m]);
    const skill = roh.b>0 ? 1-bK/roh.b : null, i20 = intervall(F, g, f=>f.roh[roh.m], 1-REGEL.skill, zufall20);
    const r1 = nTagePos(F)>=REGEL.tage && nPos(F)>=REGEL.stunden;
    const r2 = bK-bM<0 && bK-roh.b<0 && iM[1]!=null && iM[1]<0 && iR[1]<0 && skill!=null && skill>=REGEL.skill && i20[1]!=null && i20[1]<0;
    const kl = []; for(let i=0;i<KLASSEN.length-1;i++){ const G = F.filter(f=>g(f)>=KLASSEN[i] && g(f)<KLASSEN[i+1]);
      if(G.length) kl.push({von:KLASSEN[i], n:G.length, p:G.reduce((s,f)=>s+g(f),0)/G.length, o:G.reduce((s,f)=>s+f.y,0)/G.length}); }
    const MI = F.filter(f=>g(f)>=0.1 && g(f)<0.9), mitte = MI.length ? {n:MI.length, p:MI.reduce((s,f)=>s+g(f),0)/MI.length, o:MI.reduce((s,f)=>s+f.y,0)/MI.length} : null;
    const r3 = kl.filter(k=>k.n>=REGEL.klasse).every(k=>Math.abs(k.p-k.o)<=REGEL.abw) && !(mitte && mitte.n>=REGEL.klasse && Math.abs(mitte.p-mitte.o)>REGEL.abw);
    const erfK = F.filter(f=>f.y===1 && g(f)>=ALARM).length, erfR = F.filter(f=>f.y===1 && f.roh[roh.m]===1).length;
    const faK = F.filter(f=>f.y===0 && g(f)>=ALARM).length, faR = F.filter(f=>f.y===0 && f.roh[roh.m]===1).length;
    const r4 = erfK>=erfR, r5 = bK-bM<=0;
    gruppen[name] = {faelle:F.length, foilbar:nPos(F), tage:nTagePos(F), brier:{[v.name]:bK, Modelle:bM, Persistenz:bP, bestesModell:roh.b},
      bestesModell:KURZ[roh.m], skill, dModelle:{wert:bK-bM, iv:iM}, dBestes:{wert:bK-roh.b, iv:iR}, d20:{wert:bK-(1-REGEL.skill)*roh.b, iv:i20}, klassen:kl, mitte,
      erfasst:{[v.name]:erfK, bestes:erfR}, fehlalarm:{[v.name]:faK, bestes:faR}, regeln:{r1, r2, r3, r4, r5}};
  });
  const G = Object.values(gruppen);
  return {name:v.name, lambda:v.lambda, ab:v.ab, test:Z.length, foilbar:nPos(Z), tage:nTagePos(Z), gruppen,
    besteht:G.length>0 && G.every(x=>x.regeln.r1 && x.regeln.r2 && x.regeln.r3 && x.regeln.r4), r5:G.length>0 && G.every(x=>x.regeln.r5)};
}

/* Ganze Messung bei Schwelle T bis Tag bis */
function messung(T, bis){
  seed = SEED; seed20 = SEED+20;
  const D = ladeDaten();
  if(D.fehlt.length) return {T, bis, fehler:"Modellläufe fehlen: "+D.fehlt.map(m=>KURZ[m]).join(", ")};
  const {St, SEE, F, tage} = faelle(T, bis), {TEST, ersteTestwoche} = vorwaerts(F);
  const R = {T, bis, win:C.WINS[St.win][2], see:SEE, nDateien:D.nDateien, laeufe:Object.fromEntries(MODELLE.map(m=>[m, D.LAEUFE[m].length])),
    faelle:F.length, tage:tage.size, foilbar:nPos(F), tageFoilbar:nTagePos(F), ersteTestwoche, test:TEST.length,
    testFoilbar:nPos(TEST), testTage:nTagePos(TEST), varianten:{}};
  VARIANTEN.forEach(v=>{ R.varianten[v.name] = bewerte(TEST, v, T); });
  return Object.assign(R, {_F:F, _TEST:TEST});
}

module.exports = {VARIANTEN, REGEL, GRUPPEN, MODELLE, KURZ, ladeDaten, einstellungen, faelle, vorwaerts, bewerte, endfit, messung, brier};

/* ---- Bericht ---- */
if(require.main===module){
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i>0 ? process.argv[i+1] : d; };
  const T = +arg("--T", 12), BIS = arg("--bis", C.dayOfDate(new Date(Date.now()-864e5))), JSONF = arg("--json", null);
  const R = messung(T, BIS);
  if(R.fehler){ console.error(R.fehler+". node push/laeufe.cjs --ordner eval/cache/laeufe (oder git fetch origin live)."); process.exit(1); }
  const F = R._F, TEST = R._TEST, D = ladeDaten();
  const f3 = v => v==null ? "–" : v.toFixed(3), pct = v => v==null ? "–" : Math.round(100*v)+" %";
  console.log(`Kurzfristprognose: T ${T} kn, Zeitfenster ${R.win}, Seestationen ${R.see.join("+")}, bis ${BIS}`);
  console.log(`Läufe: ${R.nDateien} Tagesdateien; ${MODELLE.map(m=>KURZ[m]+" "+D.LAEUFE[m].length).join(", ")}. Verzug bis abrufbar: ${MODELLE.map(m=>KURZ[m]+" "+VERZUG[m]+" h").join(", ")}`);
  console.log(`Fälle: ${F.length} (Stunde × Vorlauf) an ${R.tage} Tagen, davon foilbar ${R.foilbar} an ${R.tageFoilbar} Tagen. Holdout 6.–10.11. tabu.`);
  console.log(`Schichtung (K3): bei ${F.filter(f=>f.schicht).length} von ${F.length} Fällen gemessen, sonst Ersatzwert. Archiv eval/data/stationen/ (node eval/stationen.cjs).`);
  console.log(`Lernen: erste Testwoche ab ${R.ersteTestwoche || "– (zu wenig foilbare Stunden zum Lernen)"}; Testfälle ${TEST.length}, davon foilbar ${nPos(TEST)} an ${nTagePos(TEST)} Tagen.\n`);

  const PROG = [...VARIANTEN.map(v=>[v.name, f=>f.p[v.name]]), ["Modelle", f=>f.modelle], ["Persistenz", f=>f.pers], ...MODELLE.map(m=>[KURZ[m], f=>f.roh[m]])];
  if(F.length){
    const OHNE = PROG.slice(VARIANTEN.length);
    console.log("Rückblick, alle Fälle: Brier-Score je Vorlauf (kleiner ist besser)");
    console.log(["Vorlauf".padEnd(8), "Fälle", "foilb.", ...OHNE.map(p=>p[0].padStart(10))].join(" "));
    for(let L=1; L<=6; L++){ const G = F.filter(f=>f.L===L);
      console.log([(L-1)+"–"+L+" h".padEnd(4), String(G.length).padStart(5), String(nPos(G)).padStart(6), ...OHNE.map(p=>f3(brier(G, p[1])).padStart(10))].join(" ")); }
    const P = nPos(F), N = F.length-P;
    console.log(`Modell ≥ T als Ja/Nein über alle Vorläufe (${P} foilbare, ${N} ruhige Zielstunden): `
      + MODELLE.map(m=>`${KURZ[m]} erfasst ${pct(F.filter(f=>f.y===1 && f.roh[m]===1).length/P)}, Fehlalarm ${pct(F.filter(f=>f.y===0 && f.roh[m]===1).length/N)}`).join(" · ")
      + ` · Mehrheit (≥ 3 von 4) erfasst ${pct(F.filter(f=>f.y===1 && f.modelle>=0.75).length/P)}, Fehlalarm ${pct(F.filter(f=>f.y===0 && f.modelle>=0.75).length/N)}\n`);
    R.rueckblick = {foilbar:P, ruhig:N, tage:nTagePos(F)};
  }
  if(TEST.length){
    console.log("Brier-Score je Vorlauf (kleiner ist besser; alle Testwochen, dieselben Fälle für alle; K1b und K3 zählen erst ab 14.12.):");
    console.log(["Vorlauf".padEnd(8), "Fälle", "foilb.", ...PROG.map(p=>p[0].padStart(10))].join(" "));
    for(let L=1; L<=6; L++){ const G = TEST.filter(f=>f.L===L);
      console.log([(L-1)+"–"+L+" h".padEnd(4), String(G.length).padStart(5), String(nPos(G)).padStart(6), ...PROG.map(p=>f3(brier(G, p[1])).padStart(10))].join(" ")); }
  }
  VARIANTEN.forEach(v=>{
    const V = R.varianten[v.name];
    console.log(`\n${v.name} (Satz ${v.satz}, λ ${v.lambda}, zählt ${v.ab ? "ab Woche "+v.ab : "alle Testwochen"}): ${V.test} Fälle, ${V.foilbar} foilbare Zielstunden an ${V.tage} Tagen`);
    if(!V.test){ console.log("  Noch keine zählende Testwoche."); return; }
    GRUPPEN.forEach(([name])=>{ const g = V.gruppen[name]; if(!g.faelle){ console.log(`${name}: keine Fälle`); return; }
      console.log(`${name}: ${g.faelle} Fälle, ${g.foilbar} foilbare Zielstunden an ${g.tage} Tagen`);
      console.log(`  Brier ${v.name} ${f3(g.brier[v.name])} · Modelle ${f3(g.brier.Modelle)} · bestes Einzelmodell ${g.bestesModell} ${f3(g.brier.bestesModell)} · Persistenz ${f3(g.brier.Persistenz)}`);
      console.log(`  ΔBrier ${v.name} − Modelle ${f3(g.dModelle.wert)} [${f3(g.dModelle.iv[0])}, ${f3(g.dModelle.iv[1])}] · ${v.name} − ${g.bestesModell} ${f3(g.dBestes.wert)} [${f3(g.dBestes.iv[0])}, ${f3(g.dBestes.iv[1])}] · besser als ${g.bestesModell}: ${pct(g.skill)} (nötig ${pct(REGEL.skill)} gesichert: ${v.name} − 0.8 · ${g.bestesModell} ${f3(g.d20.wert)} [${f3(g.d20.iv[0])}, ${f3(g.d20.iv[1])}])`);
      console.log(`  Verlässlichkeit: ${g.klassen.map(k=>`${k.von.toFixed(1)}+ n ${k.n}: P ${k.p.toFixed(2)} / beob. ${k.o.toFixed(2)}`).join(" · ")}${g.mitte ? ` · Mitte 0.1–0.9 n ${g.mitte.n}: P ${g.mitte.p.toFixed(2)} / beob. ${g.mitte.o.toFixed(2)}` : ""}`);
      console.log(`  Alarm ab P ≥ ${ALARM}: ${v.name} erfasst ${g.erfasst[v.name]} von ${g.foilbar} foilbaren Stunden, ${g.fehlalarm[v.name]} Fehlalarme · ${g.bestesModell} ≥ T: ${g.erfasst.bestes}, ${g.fehlalarm.bestes} Fehlalarme`);
      const r = g.regeln;
      console.log(`  R1 Fallzahl ${r.r1?"ja":"nein"} · R2 deutlich besser ${r.r2?"ja":"nein"} · R3 verlässlich ${r.r3?"ja":"nein"} · R4 verpasst nicht mehr ${r.r4?"ja":"nein"} · R5 (bei 14 kn massgebend) ${r.r5?"ja":"nein"}`); });
  });
  const ok = VARIANTEN.filter(v=>R.varianten[v.name].besteht).map(v=>v.name);
  R.besteht = ok;
  console.log(`\n${ok.length ? ok.join(" und ")+" besteht R1–R4 in beiden Gruppen (R5: Messung mit --T 14). Der Lernlauf schaltet nach den Regeln ein." : "Keine Variante besteht R1–R4. Keine Änderung."}`);
  console.log("Brier: mittlere quadratische Abweichung der Wahrscheinlichkeit von 0/1. Intervall: 90 %, ganze Tage gezogen.");
  if(JSONF){ const out = Object.assign({}, R); delete out._F; delete out._TEST; fs.writeFileSync(JSONF, JSON.stringify(out, null, 1)+"\n"); }
}
