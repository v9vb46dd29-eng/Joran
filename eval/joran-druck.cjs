#!/usr/bin/env node
/* Joran — Kündigen Druck und Temperatur den Joran in Cressier an, bevor er da ist? Auswertung, kein Modell.
   Besitzer, 12.12.2026: «Luftdruck und Temperatur sind Parameter, die es sich lohnt zu beobachten, insbesondere für die
   Joran-Prognose.» Ein Kandidat ändert nichts an der App. Aufgenommen wird er nur über eval/IDEEN.md, inaktiv, und erst
   im Sommer 2027 gegen den See geprüft (Skill modell-messen).

   Festgelegt vor der ersten Messung (12.12.2026), nicht nachträglich ändern:

   Daten: SwissMetNet, Zehnminutenwerte 2020 bis gestern: Cressier (CRM, 431 m), Chasseral (CHA, 1594 m), Neuchâtel (NEU,
     485 m), La Chaux-de-Fonds (CDF, 1018 m). Druck: QFF in Neuchâtel; für Jura gegen See QNH an CDF und NEU, weil CDF keinen
     QFF liefert (0 % seit 2020). Lädt die Dateien einmal nach eval/cache/ (historical 2020–2029 und recent).
   Wahrheit: Joran in Cressier nach Regel E (core.ruleE, wie die App). Je Tag (Ortszeit) der erste Zeitpunkt zwischen 06:00
     und 23:50, an dem Regel E greift.
     - Joran-Tag: erster Zeitpunkt zwischen 12:00 und 21:50 (Beginn).
     - Tag ohne Joran: Regel E greift zwischen 06:00 und 23:50 nie.
     - ausgeschlossen: Beginn vor 12:00 oder ab 22:00; weniger als 90 % der Werte von Cressier zwischen 06:00 und 23:50.
     Typ des Joran-Tags (aus der Messung):
     - Front: von 6 h bis 1 h vor dem Beginn mindestens 3 Werte in Neuchâtel aus 215–280° ab 8 kn (Westwind vor der Front;
       Fenster und Grenzen wie die Bedingung «sw» in core.joranType).
     - Abend: sonst, Beginn ab 15:00.
     - übrig: sonst (Beginn 12:00–14:50 ohne Westwind davor); wird gezählt, nicht bewertet.
   Aufteilung (eval/split.json, Schlüssel joranDruck): Entwicklung 2020–2025, Holdout 2026 (1.1. bis gestern, enthält den Sommer 2026). Der Holdout wird nur mit
     --holdout gelesen, einmal, und in eval/HOLDOUT.txt protokolliert. Auswertbar sind alle Monate.
   Nachspielen: Prüfung alle 10 min von 09:00 bis 21:50 Ortszeit, Lieferverzug 10 min (beim Schritt t gilt der Wert von
     t − 10 min). Am Joran-Tag zählen nur Schritte vor dem Beginn.
   Treffer (Joran-Tag): Das Signal greift mindestens einmal 30 bis 180 min vor dem Beginn. Vorlauf = Beginn minus erster
     Schritt mit Signal in diesem Fenster. Fehlalarm (Tag ohne Joran): Das Signal greift mindestens einmal.
   Mass: Recall = Treffer / Joran-Tage des Typs; FPR = Fehlalarme / Tage ohne Joran; PSS = Recall − FPR.
   Kandidaten (Familie × Schwellen; je Typ und je Lern-Jahressatz die Schwelle mit dem höchsten PSS, bei Gleichstand die
     tiefere FPR):
     K0  Baseline, Nordwest auf dem Kamm: die letzten 3 Werte am Chasseral aus 270–350°, im Mittel ab s kn, nicht abnehmend.
         s ∈ {10, 12, 15, 18}.
     D1  Druckanstieg Neuchâtel: QFF jetzt minus Tiefstwert der letzten 3 h ≥ x hPa. x ∈ {0.5, 1, 1.5, 2, 2.5, 3}.
     D2  Druck Jura gegen See: g = QNH CDF − QNH NEU; g jetzt minus Tiefstwert von g in den letzten 3 h ≥ x hPa.
         x ∈ {0.3, 0.5, 0.75, 1, 1.5, 2}.
     T1  Temperatursturz Cressier: Höchstwert von 2 h bis 30 min vorher minus Wert jetzt ≥ x °C. x ∈ {1, 2, 3, 4, 5}.
     T2  Schichtung Jura gegen See: Temperatur CDF − NEU ≤ −x K (je grösser x, desto stärker durchmischt). x ∈ {4, 5, 6,
         7, 8, 9}. (Bis zum Review «Kaltluft auf dem Jura» genannt; gemessen wird die Durchmischung, Review 12.12.2026.)
     K0∧X und K0∨X für X ∈ {D1, D2, T1, T2}, beide Schwellen gemeinsam gewählt.
   Messung Entwicklung: Kreuzvalidierung über Jahre (Schwellen auf fünf Jahren gewählt, auf dem sechsten gezählt).
     ΔPSS gegen K0 mit 90-%-Intervall (Bootstrap über Tage, 2000×, Joran-Tage und Tage ohne Joran getrennt gezogen).
   Regeln je Typ (Front, Abend), Kandidat besteht, wenn alle gelten:
     R1 Fallzahl: mindestens 30 Joran-Tage des Typs in der Entwicklung und mindestens 5 im Holdout.
     R2 besser als K0: ΔPSS ≥ +0.05 und das 90-%-Intervall liegt über 0 (Entwicklung, Kreuzvalidierung).
     R3 verpasst nicht mehr: Recall höchstens 5 Punkte unter K0 (Vorrang verpasster Abende, eval/ITERATIONEN.md).
     R4 Vorlauf: Median der Treffer mindestens 45 min.
     R5 hält im Holdout: mit den Schwellen aus allen Entwicklungsjahren ΔPSS > 0 (nur --holdout).
   Grenze: Die Wahrheit ist Joran in Cressier, nicht foilbarer Wind am See. Ob ein Kandidat dort hilft, zeigt erst die
   Seemessung (Sommer 2027). Modellprognosen lassen sich über diese Jahre nicht vergleichen (Archiv der Läufe nur 92 Tage).

   Aufruf: node eval/joran-druck.cjs [--zaehlen | --holdout] [--gegenprobe] [--details]
     --zaehlen  nur die Wahrheit: Joran-Tage je Jahr und Typ (auch 2026, ohne Signale)
     --gegenprobe  zusätzlich, nachträglich: erklären Tageszeit (Prüfung erst ab U Uhr) und Jahreszeit (April–September)
                den Gewinn von K0∧T2? Und hält die Kopplung H3 mit (Temperaturabnahme Cressier → Chasseral ≥ L K je km,
                eval/ITERATIONEN.md)? Nicht Teil der Regeln oben; nur Entwicklung.
     --holdout  Schlussmessung auf 2026 (einmal; Protokoll in eval/HOLDOUT.txt)
     --details  PSS jeder Schwelle von K0, K0∧T2, K0∨D2 (und K0∧H3 mit --gegenprobe) auf allen Entwicklungsjahren */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), C = require(path.join(ROOT, "core.js"));
const CACHE = path.join(__dirname, "cache"), MIN = 60000, H = 60*MIN, KN = 1/1.852;
const HAS = k => process.argv.includes(k);
const SPLIT = JSON.parse(fs.readFileSync(path.join(__dirname, "split.json"), "utf8")).joranDruck;
const DEV = SPLIT.entwicklung, HOLD = SPLIT.holdout;
const VERZUG = 10*MIN, FENSTER = [30*MIN, 180*MIN], PRUEF = [9, 21];
const REGEL = {n:30, nHold:5, dPss:0.05, recall:0.05, vorlauf:45};
const FAM = {
  K0:{s:[10, 12, 15, 18]},
  D1:{x:[0.5, 1, 1.5, 2, 2.5, 3]},
  D2:{x:[0.3, 0.5, 0.75, 1, 1.5, 2]},
  T1:{x:[1, 2, 3, 4, 5]},
  T2:{x:[4, 5, 6, 7, 8, 9]}};

/* ---------- Daten ---------- */
async function datei(abk, teil){
  const f = path.join(CACHE, `${abk}_t_${teil==="historical" ? "2020" : "recent"}.csv`);
  if(!fs.existsSync(f)){
    const u = `https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/${abk}/ogd-smn_${abk}_t_${teil==="historical" ? "historical_2020-2029" : "recent"}.csv`;
    const r = await fetch(u); if(!r.ok) throw new Error(r.status+" "+u); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); }
  return new TextDecoder("latin1").decode(fs.readFileSync(f));
}
function lies(txt){
  const L = txt.trim().split(/\r?\n/), h = L[0].split(";").map(s=>s.trim()), ix = k => h.indexOf(k);
  const iT = ix("reference_timestamp"), iD = ix("dkl010z0"), iM = ix("fu3010z0"), iG = ix("fu3010z1"), iTe = ix("tre200s0"), iQ = ix("pp0qffs0"), iN = ix("pp0qnhs0");
  const num = v => v==null || v.trim()==="" ? null : +v, out = new Map();
  for(let k=1;k<L.length;k++){ const c = L[k].split(";"), s = c[iT]; if(!s) continue;
    const t = Date.UTC(+s.slice(6,10), +s.slice(3,5)-1, +s.slice(0,2), +s.slice(11,13), +s.slice(14,16));
    const m = num(c[iM]), g = num(c[iG]);
    out.set(t, {t:new Date(t), dir:num(c[iD]), mean:m==null ? null : m*KN, gust:g==null ? null : g*KN, temp:num(c[iTe]), qff:num(c[iQ]), qnh:num(c[iN])}); }
  return out;
}
async function station(abk){ const m = lies(await datei(abk, "historical")); lies(await datei(abk, "recent")).forEach((r, t)=>m.set(t, r)); return m; }

/* ---------- Wahrheit ---------- */
const inArc = (d, a, b) => d!=null && d>=a && d<=b;
function wahrheit(crm, neu){
  const zeiten = [...crm.keys()].sort((a,b)=>a-b), tage = {};
  const tagVon = t => C.dayOfDate(new Date(t)), stunde = t => C.localHour(new Date(t));
  zeiten.forEach(t=>{ const h = stunde(t); if(h<6) return; const d = tagVon(t), o = tage[d] = tage[d] || {n:0, beginn:null, zeiten:[]};
    if(crm.get(t).mean!=null) o.n++; o.zeiten.push(t); });   /* Werte zählen, nicht Zeilen (Review 12.12.2026: die CSV haben alle Zeilen) */
  const erg = {};
  Object.entries(tage).forEach(([d, o])=>{
    if(o.n < 0.9*108){ erg[d] = {art:"lücke"}; return; }   /* 06:00–23:50 = 108 Werte */
    let beginn = null;
    /* wie eval/regel-e.cjs: Regel E auf den Werten bis t; die letzten 3 müssen lückenlos sein (t − 20 min bis t) */
    for(const t of o.zeiten){ const last = [2,1,0].map(k=>crm.get(t-k*10*MIN));
      if(!last.every(r=>r && r.mean!=null)) continue;
      const rows = [4,3].map(k=>crm.get(t-k*10*MIN)).filter(r=>r && r.mean!=null).concat(last);
      if(C.ruleE(rows).ok){ beginn = t; break; } }
    if(beginn==null){ erg[d] = {art:"ohne"}; return; }
    const h = stunde(beginn);
    if(h<12 || h>=22){ erg[d] = {art:h<12 ? "morgen" : "spät", beginn}; return; }
    let sw = 0; for(let x=beginn-6*H; x<=beginn-H; x+=10*MIN){ const r = neu.get(x); if(r && r.dir!=null && r.dir>=215 && r.dir<280 && r.mean>=8) sw++; }   /* [215, 280) wie core.joranType */
    erg[d] = {art:"joran", beginn, typ:sw>=3 ? "Front" : h>=15 ? "Abend" : "übrig"};
  });
  return erg;
}

/* ---------- Signale ---------- */
function signale(S){
  const {cha, neu, cdf, crm} = S;
  const wert = (m, t, k) => { const r = m.get(t); return r ? r[k] : null; };
  const minIn = (f, a, b) => { let m = null; for(let x=a; x<=b; x+=10*MIN){ const v = f(x); if(v!=null && (m==null || v<m)) m = v; } return m; };
  const maxIn = (f, a, b) => { let m = null; for(let x=a; x<=b; x+=10*MIN){ const v = f(x); if(v!=null && (m==null || v>m)) m = v; } return m; };
  const g = x => { const a = wert(cdf, x, "qnh"), b = wert(neu, x, "qnh"); return a!=null && b!=null ? a-b : null; };
  /* Grössen beim Schritt t (Wert von tv = t − Verzug); je Familie die Grösse, die Schwelle vergleicht */
  return t => { const tv = t-VERZUG;
    const k3 = [tv-20*MIN, tv-10*MIN, tv].map(x=>cha.get(x));
    const kamm = k3.every(r=>r && r.mean!=null && inArc(r.dir, 270, 350)) && k3[2].mean>=k3[0].mean ? (k3[0].mean+k3[1].mean+k3[2].mean)/3 : null;
    const q = wert(neu, tv, "qff"), qMin = minIn(x=>wert(neu, x, "qff"), tv-3*H, tv);
    const gj = g(tv), gMin = minIn(g, tv-3*H, tv);
    const tc = wert(crm, tv, "temp"), tMax = maxIn(x=>wert(crm, x, "temp"), tv-2*H, tv-30*MIN);
    const tj = wert(cdf, tv, "temp"), tn = wert(neu, tv, "temp");
    const mo = +C.dayOfDate(new Date(t)).slice(5,7);
    return {K0:kamm, D1:q!=null && qMin!=null ? q-qMin : null, D2:gj!=null && gMin!=null ? gj-gMin : null,
      T1:tc!=null && tMax!=null ? tMax-tc : null, T2:tj!=null && tn!=null ? tn-tj : null,
      U:C.localHour(new Date(t)), S:mo>=4 && mo<=9 ? 1 : 0,   /* U, S, L nur für --gegenprobe */
      L:tc!=null && wert(cha, tv, "temp")!=null ? (tc-wert(cha, tv, "temp"))/((1594-431)/1000) : null};   /* K je km, wie H3 (core.lapseRate) */
  };
}
/* Grösse ≥ Schwelle (T2: NEU − CDF ≥ x heisst CDF − NEU ≤ −x; K0: Mittel ab s kn; U: Prüfung ab s Uhr; S: April–September) */
const greift = (v, s) => v!=null && v>=s;

/* ---------- Kandidaten ---------- */
/* Variante = Liste von Bedingungen [Familie, Schwelle], verknüpft mit op; Kandidat = alle Varianten einer Familie */
const kreuz = (fams, op) => fams.reduce((acc, f)=>{ const out = []; acc.forEach(c=>f[1].forEach(s=>out.push(c.concat([[f[0], s]])))); return out; }, [[]]).map(c=>({c, op}));
const SCH = f => FAM[f].s || FAM[f].x;
function kandidaten(gegenprobe){
  const out = Object.keys(FAM).map(f=>({name:f, var:kreuz([[f, SCH(f)]], "∧")}));
  ["D1","D2","T1","T2"].forEach(f=>["∧","∨"].forEach(op=>out.push({name:"K0"+op+f, var:kreuz([["K0", SCH("K0")], [f, SCH(f)]], op)})));
  if(gegenprobe){ /* nachträglich (12.12.2026, nach der ersten Messung): erklären Tageszeit und Jahreszeit den Gewinn von K0∧T2? */
    const U = ["U", [10, 11, 12, 13, 14, 15]], S1 = ["S", [1]], K = ["K0", SCH("K0")], T2 = ["T2", SCH("T2")];
    out.push({name:"K0∧Uhr", var:kreuz([K, U], "∧")}, {name:"K0∧Sommer", var:kreuz([K, S1], "∧")},
      {name:"K0∧Uhr∧Som", var:kreuz([K, U, S1], "∧")}, {name:"K0∧Uhr∧Som∧T2", var:kreuz([K, U, S1, T2], "∧")},
      {name:"K0∧H3", var:kreuz([K, ["L", [2, 3, 4, 5, 6, 7, 8]]], "∧")}); }
  return out;
}

(async()=>{
  const S = {crm:await station("crm"), cha:await station("cha"), neu:await station("neu"), cdf:await station("cdf")};
  const W = wahrheit(S.crm, S.neu);
  const jahre = [...new Set(Object.keys(W).map(d=>d.slice(0,4)))].sort();
  const gestern = C.dayOfDate(new Date(Date.now()-864e5));
  const tageIn = J => Object.keys(W).filter(d=>J.includes(d.slice(0,4)) && d<=gestern);
  const zaehle = J => { const z = {Front:0, Abend:0, "übrig":0, ohne:0, morgen:0, "spät":0, "lücke":0};
    tageIn(J).forEach(d=>{ const w = W[d]; z[w.art==="joran" ? w.typ : w.art]++; }); return z; };
  console.log("Joran in Cressier nach Regel E, Beginn 12:00–21:50 (Ortszeit). Typen aus der Messung (Westwind in Neuchâtel davor).");
  console.log("  Jahr    Front  Abend  übrig   ohne  morgen  spät  Lücke");
  jahre.forEach(j=>{ const z = zaehle([j]); console.log(`  ${j}${j===HOLD ? "*" : " "}  ${[z.Front, z.Abend, z["übrig"], z.ohne, z.morgen, z["spät"], z["lücke"]].map((v,i)=>String(v).padStart(i===4 ? 7 : i===5 ? 5 : 6)).join(" ")}`); });
  const zd = zaehle(DEV), zh = zaehle([HOLD]);
  console.log(`  Entwicklung 2020–2025: Front ${zd.Front}, Abend ${zd.Abend}; Holdout 2026 (* bis ${gestern}): Front ${zh.Front}, Abend ${zh.Abend}`);
  const monate = {}; tageIn(DEV).forEach(d=>{ const w = W[d]; if(w.art!=="joran" || w.typ==="übrig") return; const m = d.slice(5,7); (monate[m] = monate[m] || {Front:0, Abend:0})[w.typ]++; });
  console.log("  je Monat (Entwicklung) Front/Abend: " + Object.keys(monate).sort().map(m=>`${m}: ${monate[m].Front}/${monate[m].Abend}`).join(", "));
  if(HAS("--zaehlen")) return;

  /* Signale je Tag und Prüfschritt vorrechnen, dann je Variante und Tag das Ergebnis (unabhängig von der Aufteilung) */
  const sig = signale(S), TYPEN = ["Front","Abend"], GEGEN = HAS("--gegenprobe"), K = kandidaten(GEGEN);
  const VAR = []; K.forEach(k=>{ k.ix = k.var.map(v=>{ VAR.push(v); return VAR.length-1; }); });
  const tage = tageIn(DEV.concat([HOLD])).filter(d=>W[d].art==="joran" || W[d].art==="ohne").map(d=>{
    const w = W[d], schritte = [], t0 = Date.parse(d+"T00:00:00Z")-3*H;
    for(let t=t0; t<t0+30*H; t+=10*MIN){ if(C.dayOfDate(new Date(t))!==d) continue; const h = C.localHour(new Date(t));
      if(h<PRUEF[0] || h>PRUEF[1]) continue; if(w.art==="joran" && t>=w.beginn) continue; schritte.push({t, v:sig(t)}); }
    return {d, j:d.slice(0,4), art:w.art, typ:w.typ, beginn:w.beginn, schritte}; });
  const ok = (v, st) => v.op==="∧" ? v.c.every(([f, s])=>greift(st.v[f], s)) : v.c.some(([f, s])=>greift(st.v[f], s));
  /* R[vi][ti]: Tag ohne Joran → 1 Fehlalarm / 0; Joran-Tag → Vorlauf in min bei Treffer, sonst null */
  const R = VAR.map(v=>tage.map(tag=>{
    if(tag.art==="ohne") return tag.schritte.some(st=>ok(v, st)) ? 1 : 0;
    const st = tag.schritte.find(st=>st.t>=tag.beginn-FENSTER[1] && st.t<=tag.beginn-FENSTER[0] && ok(v, st));
    return st ? (tag.beginn-st.t)/MIN : null; }));
  const idx = (J, typ) => tage.map((t, i)=>i).filter(i=>J.includes(tage[i].j) && (tage[i].art==="ohne" || tage[i].typ===typ));
  const zahl = (vi, ix) => { let jt = 0, hit = 0, oh = 0, fa = 0; const vl = [];
    ix.forEach(i=>{ const r = R[vi][i]; if(tage[i].art==="joran"){ jt++; if(r!=null){ hit++; vl.push(r); } } else { oh++; fa += r; } });
    const rec = jt ? hit/jt : null, fpr = oh ? fa/oh : null; return {jt, hit, oh, fa, rec, fpr, pss:rec!=null && fpr!=null ? rec-fpr : null, vl}; };
  const waehle = (k, ix) => { let best = null;
    k.ix.forEach(vi=>{ const z = zahl(vi, ix); if(z.pss==null) return;
      if(!best || z.pss>best.z.pss+1e-12 || (Math.abs(z.pss-best.z.pss)<1e-12 && z.fpr<best.z.fpr)) best = {vi, z}; });
    return best; };
  const txt = vi => VAR[vi].c.map(([f, s])=>f==="S" ? "Apr–Sep" : f==="U" ? `ab ${s} h` : f==="L" ? `${s} K/km` : f+" "+s).join(` ${VAR[vi].op} `);
  const med = a => { if(!a.length) return null; const s = a.slice().sort((x,y)=>x-y), m = s.length>>1; return s.length%2 ? s[m] : (s[m-1]+s[m])/2; };
  const pct = x => x==null ? "  –" : String(Math.round(100*x)).padStart(3);
  const sgn = (x, n) => (x>=0 ? "+" : "")+x.toFixed(n||2);

  if(!HAS("--holdout")){
    console.log(`\nEntwicklung 2020–2025, Kreuzvalidierung über Jahre. Tage ohne Joran: ${idx(DEV, "Front").filter(i=>tage[i].art==="ohne").length}. Treffer: Signal 30–180 min vor dem Beginn.`);
    TYPEN.forEach(typ=>{
      const alle = idx(DEV, typ), nJ = alle.filter(i=>tage[i].art==="joran").length;
      console.log(`\n${typ}-Joran: ${nJ} Tage${nJ<REGEL.n ? ` (unter ${REGEL.n}: R1 nicht erfüllt)` : ""}`);
      /* Kreuzvalidierung: je Tag das Ergebnis der Variante, die auf den anderen fünf Jahren gewählt wurde */
      const pro = {};
      K.forEach(k=>{ const erg = new Map();
        DEV.forEach(y=>{ const b = waehle(k, idx(DEV.filter(x=>x!==y), typ)); if(!b) return;
          idx([y], typ).forEach(i=>erg.set(i, R[b.vi][i])); });
        const jt = alle.filter(i=>tage[i].art==="joran" && erg.has(i)), oh = alle.filter(i=>tage[i].art==="ohne" && erg.has(i));
        const hits = jt.filter(i=>erg.get(i)!=null);
        const rec = hits.length/jt.length, fpr = oh.reduce((a,i)=>a+erg.get(i), 0)/oh.length, w = waehle(k, alle);
        pro[k.name] = {erg, jt, oh, rec, fpr, pss:rec-fpr, vorlauf:med(hits.map(i=>erg.get(i))), wahl:w ? txt(w.vi) : "–"}; });
      const B = pro.K0;
      /* Bootstrap über Tage, Joran-Tage und Tage ohne Joran getrennt gezogen, beide Kandidaten auf denselben Tagen */
      const boot = (p, B) => { const jt = p.jt, oh = p.oh, ds = []; let seed = 12345;
        const rnd = n => { seed = (seed+0x6D2B79F5)|0; let x = Math.imul(seed^(seed>>>15), 1|seed);
          x = (x+Math.imul(x^(x>>>7), 61|x))^x; return Math.floor(((x^(x>>>14))>>>0)/4294967296*n); };
        for(let b=0; b<2000; b++){ let dh = 0, df = 0;
          for(let n=0; n<jt.length; n++){ const i = jt[rnd(jt.length)]; dh += (p.erg.get(i)!=null) - (B.erg.get(i)!=null); }
          for(let n=0; n<oh.length; n++){ const i = oh[rnd(oh.length)]; df += p.erg.get(i) - B.erg.get(i); }
          ds.push(dh/jt.length - df/oh.length); }
        ds.sort((a,b)=>a-b); return [ds[Math.floor(0.05*ds.length)], ds[Math.floor(0.95*ds.length)-1]]; };
      console.log("  Kandidat         Recall  FPR   PSS   ΔPSS [90 %]         Vorlauf  Schwelle (alle Jahre)               R2   R3   R4");
      Object.entries(pro).forEach(([name, p])=>{
        const [lo, hi] = name==="K0" ? [null, null] : boot(p, B);
        const d = p.pss-B.pss, r2 = name!=="K0" && d>=REGEL.dPss && lo>0, r3 = p.rec>=B.rec-REGEL.recall, r4 = p.vorlauf!=null && p.vorlauf>=REGEL.vorlauf;
        console.log(`  ${name.padEnd(15)} ${pct(p.rec)} %  ${pct(p.fpr)} %  ${sgn(p.pss)}  ${name==="K0" ? "".padEnd(19) : `${sgn(d)} [${sgn(lo)}, ${sgn(hi)}]`.padEnd(19)} ${p.vorlauf==null ? "   –" : String(Math.round(p.vorlauf)).padStart(4)} min  ${p.wahl.padEnd(35)} ${name==="K0" ? "   –    –    –" : [r2, r3, r4].map(x=>x ? "  ja" : "nein").join(" ")}`);
      });
      if(HAS("--details")) ["K0", "K0∧T2", "K0∨D2", "K0∧H3"].forEach(n=>{ const k = K.find(x=>x.name===n); if(!k) return;
        console.log(`  Schwellenverlauf ${n} (alle Entwicklungsjahre, angepasst, nicht unabhängig): ` + k.ix.map(vi=>{ const z = zahl(vi, alle);
          return `${txt(vi)}: ${sgn(z.pss)}`; }).join("; ")); });
      if(GEGEN){ /* nachträglich, nicht Teil der Regeln: paarweise Vergleiche und nur Mai–August */
        console.log("  Gegenprobe (nachträglich, nicht Teil der Regeln):");
        [["K0∧T2", "K0∧Uhr"], ["K0∧T2", "K0∧Uhr∧Som"], ["K0∧Uhr∧Som∧T2", "K0∧Uhr∧Som"], ["K0∧H3", "K0∧Uhr"], ["K0∧T2", "K0∧H3"]].forEach(([a, b])=>{
          const [lo, hi] = boot(pro[a], pro[b]); console.log(`    ${a} gegen ${b}: ΔPSS ${sgn(pro[a].pss-pro[b].pss)} [${sgn(lo)}, ${sgn(hi)}]`); });
        const sub = i => { const m = +tage[i].d.slice(5,7); return m>=5 && m<=8; };
        ["K0", "K0∧T2", "K0∧Uhr", "K0∧Uhr∧Som∧T2", "K0∧H3"].forEach(n=>{ const p = pro[n], jt = p.jt.filter(sub), oh = p.oh.filter(sub);
          const rec = jt.filter(i=>p.erg.get(i)!=null).length/jt.length, fpr = oh.reduce((a,i)=>a+p.erg.get(i), 0)/oh.length;
          console.log(`    nur Mai–August (${jt.length} Joran-Tage, ${oh.length} ohne): ${n.padEnd(15)} Recall ${pct(rec)} %, FPR ${pct(fpr)} %, PSS ${sgn(rec-fpr)}`); });
      }
    });
    console.log("\nR1 (Fallzahl im Holdout) und R5 prüft erst --holdout. Kein Kandidat ändert die App.");
    return;
  }

  /* Holdout: Schwellen aus allen Entwicklungsjahren, gezählt auf 2026 */
  const prot = [], log = s => { console.log(s); prot.push(s); };
  log(`\nHoldout ${HOLD} (bis ${gestern}), Schwellen aus 2020–2025. Tage ohne Joran: ${idx([HOLD], "Front").filter(i=>tage[i].art==="ohne").length}.`);
  TYPEN.forEach(typ=>{
    const iD = idx(DEV, typ), iH = idx([HOLD], typ);
    const nD = iD.filter(i=>tage[i].art==="joran").length, nH = iH.filter(i=>tage[i].art==="joran").length, r1 = nD>=REGEL.n && nH>=REGEL.nHold;
    log(`\n${typ}-Joran: Entwicklung ${nD} Tage, Holdout ${nH} Tage → R1 ${r1 ? "erfüllt" : "nicht erfüllt"}`);
    const zB = zahl(waehle(K[0], iD).vi, iH);
    log("  Kandidat    Schwelle                      Recall  FPR   PSS   ΔPSS  Vorlauf   R5");
    K.forEach(k=>{ const b = waehle(k, iD); if(!b) return; const z = zahl(b.vi, iH), d = z.pss-zB.pss;
      log(`  ${k.name.padEnd(10)}  ${txt(b.vi).padEnd(28)} ${pct(z.rec)} %  ${pct(z.fpr)} %  ${sgn(z.pss)}  ${k.name==="K0" ? "     " : sgn(d)}  ${med(z.vl)==null ? "   –" : String(Math.round(med(z.vl))).padStart(4)} min  ${k.name==="K0" ? "  –" : d>0 ? "  ja" : "nein"}`); });
  });
  fs.appendFileSync(path.join(__dirname, "HOLDOUT.txt"), `\n=== eval/joran-druck.cjs --holdout, ${new Date().toISOString()} ===\n` + prot.join("\n") + "\n");
  console.log("\nProtokolliert in eval/HOLDOUT.txt.");
})().catch(e=>{ console.error(e.stack||e); process.exitCode = 1; });
