/* Joran — Silo «kurzfrist». Lernende Kurzfristprognose für die nächsten 1 bis 6 Stunden: Merkmale aus den vier Modellen
   und der Seemessung, Wahrscheinlichkeit, dass eine Stunde foilbar ist, und das Lernen der Gewichte (logistische
   Regression mit Ridge). Dieselben Funktionen rechnen in der Messung (eval/kurzfrist.cjs), im monatlichen Lernlauf
   (eval/lernlauf.cjs) und in der App. Die gelernten Gewichte stehen im Branch live (lernen/kurzfrist.json).
   Hängt ab von: konstanten, helfer. Aufbau und Regeln: ARCHITEKTUR.md */
(function(root, make){
  const dep = n => typeof module!=="undefined" && module.exports ? require("./"+n+".js") : root.Joran[n];
  const api = make(dep);
  if(typeof module!=="undefined" && module.exports) module.exports = api; else (root.Joran = root.Joran || {}).kurzfrist = api;
})(typeof self!=="undefined" ? self : this, function(dep){
"use strict";
const {LAKE} = dep("konstanten");
const {over, localHour, dayOfDate} = dep("helfer");

/* Fest seit 11.12.2026. Ändert sich ein Merkmal, steigt VERSION: Gewichte einer anderen Version rechnet die App nicht.
   VERZUG: Stunden, bis ein Lauf abrufbar ist (Open-Meteo meta.json, 11.12.2026: CH1 1.95, CH2 3.21, D2 1.28, AROME 4.29).
   SEE_VERZUG: Minuten, bis die Seemessung da ist (wie eval/measure.cjs).
   SAETZE: die Merkmalsätze der Varianten. k1 (K1): Modelle zusammengefasst; einzeln (K1b): jedes Modell mit eigenem
   Gewicht, so kann das Lernen ein Modell stärker gewichten als ein anderes; k3 (K3, eingefroren 12.12.2026): k1 und die
   Schichtung. Grund: eval/joran-druck.cjs (Nordwest auf dem Kamm kommt nur bei durchmischter Luft an) und das Lagebild vom
   10.11.2026 (West: Ipsach 18 kn durchmischt, 2 kn stabil). SCHICHT: Stationen und Höhen dafür, höchstes Alter der Werte
   (min), Ersatz, wenn ein Wert fehlt (Standardatmosphäre 6.5 K je km, kein Kammwind). Neue Sätze lassen die alten
   unverändert, VERSION bleibt. */
const KF = {VERSION:1, VORLAUF:6, SEE_VERZUG:10,
  VERZUG:{meteoswiss_icon_ch1:2, meteoswiss_icon_ch2:3.25, icon_d2:1.5, meteofrance_arome_france_hd:4.5},
  SAETZE:{
    k1:["Mittel der Modelle / T", "Maximum der Modelle / T", "Anteil Modelle ≥ T", "See letzte Stunde / T",
      "Änderung See / T", "Vorlauf / 6", "See × Vorlauf / 6", "Sektor West/SW 215–280°", "Sektor Bise 20–110°"],
    einzeln:["ICON-CH1 / T", "ICON-CH2 / T", "ICON-D2 / T", "AROME / T", "See letzte Stunde / T", "Änderung See / T",
      "Vorlauf / 6", "See × Vorlauf / 6", "Sektor West/SW 215–280°", "Sektor Bise 20–110°"],
    k3:["Mittel der Modelle / T", "Maximum der Modelle / T", "Anteil Modelle ≥ T", "See letzte Stunde / T",
      "Änderung See / T", "Vorlauf / 6", "See × Vorlauf / 6", "Sektor West/SW 215–280°", "Sektor Bise 20–110°",
      "Schichtung Cressier–Chasseral (K je km) / 10", "Kammwind Chasseral / T", "Kammwind / T × Schichtung / 10"]},
  SCHICHT:{unten:"crm", oben:"cha", hoehe:[431, 1594], alter:60, ersatz:{lapse:6.5, kamm:0}}};
const MODELLE = Object.keys(KF.VERZUG);

const ms = t => typeof t==="number" ? t : t instanceof Date ? +t : Date.parse(t);
/* letzter Index mit Zeit ≤ t (Reihe nach Zeit sortiert) */
function letzter(rows, t){ let lo = 0, hi = rows.length-1, k = -1; while(lo<=hi){ const m = (lo+hi)>>1; if(ms(rows[m].t)<=t){ k = m; lo = m+1; } else hi = m-1; } return k; }

/* Seemessung der Stunde [a, a+1h). reihen: {station: [{t, v}]} nach Zeit sortiert (t als Zahl, Date oder ISO-Text),
   v = Zehnminutenmittel. Foilbar (y = 1), wenn an einer Station mindestens 4 Werte gerundet ≥ T sind; nicht foilbar
   (y = 0), wenn jede Station mindestens 4 Werte hat und keine das erfüllt; sonst y = null. mx: höchstes Zehnminutenmittel. */
function kfSeeStunde(reihen, a, St){
  let ja = false, alleBekannt = true, mx = null;
  Object.keys(reihen).forEach(id=>{
    const r = reihen[id] || [], w = [];
    for(let i = letzter(r, a-1)+1; i<r.length && ms(r[i].t)<a+3600e3; i++) w.push(r[i].v);
    if(w.length<4){ alleBekannt = false; return; }
    if(w.filter(v=>over(v, St)).length>=4) ja = true;
    w.forEach(v=>{ if(mx==null || v>mx) mx = v; }); });
  return {y: ja ? 1 : alleBekannt ? 0 : null, mx};
}

/* Modellwert einer Zielstunde: je Seestation Mittel der Stundenwerte an Anfang und Ende der Stunde, davon das Maximum.
   spots: [{v0, v1, wd}] in der Reihenfolge der Seestationen. */
function kfModellwert(spots){
  let best = null;
  spots.forEach(s=>{ if(!s || s.v0==null || s.v1==null) return; const v = (s.v0+s.v1)/2; if(best==null || v>best.v) best = {v, wd:s.wd}; });
  return best;
}

/* Schichtung und Kammwind bei t0, wie die App sie zu t0 hätte: je Station der jüngste Wert bis t0 − Lieferverzug
   (KF.SEE_VERZUG), höchstens KF.SCHICHT.alter min alt. st: {crm: rows, cha: rows}, rows nach Zeit sortiert, t als Zahl,
   Date oder ISO-Text. Gibt {lapse (K je km), kamm (kn)} zurück, fehlende Werte als null. */
function kfSchicht(st, t0){
  const S = KF.SCHICHT, bis = ms(t0)-KF.SEE_VERZUG*60000, ab = bis-S.alter*60000;
  const wert = (rows, k) => { if(!rows || !rows.length) return null; for(let i = letzter(rows, bis); i>=0 && ms(rows[i].t)>=ab; i--) if(rows[i][k]!=null) return rows[i][k]; return null; };
  const u = st && st[S.unten], o = st && st[S.oben], tu = wert(u, "temp"), to = wert(o, "temp");
  return {lapse: tu!=null && to!=null ? (tu-to)/((S.hoehe[1]-S.hoehe[0])/1000) : null, kamm: wert(o, "mean")};
}

const inBogen = (d, a, b) => d!=null && d>=a && d<b;
/* Merkmale eines Falls, je Satz (KF.SAETZE). mw: Modellwert je Modell (Reihenfolge KF.VERZUG), see/see2: Höchstwert der
   Seemessung in der Stunde vor t0 und der Stunde davor (je mit Lieferverzug), L: Vorlauf in Stunden, sch: kfSchicht bei
   t0 (fehlt sie oder ein Wert, gilt KF.SCHICHT.ersatz). */
function kfMerkmale(mw, see, see2, L, St, sch){
  const T = St.T, v = mw.map(x=>x.v), mean = v.reduce((s,x)=>s+x,0)/v.length, max = Math.max(...v), anteil = v.filter(x=>over(x, St)).length/v.length;
  /* Sektor aus dem Mittel der Richtungsvektoren */
  let sx = 0, sy = 0; mw.forEach(x=>{ if(x.wd!=null){ sx += Math.sin(x.wd*Math.PI/180); sy += Math.cos(x.wd*Math.PI/180); } });
  const wd = (Math.atan2(sx, sy)*180/Math.PI+360)%360;
  const s = see/T, ds = (see-see2)/T;
  const sek = [inBogen(wd,215,280)?1:0, inBogen(wd,20,110)?1:0];
  const E = KF.SCHICHT.ersatz, lp = (sch && sch.lapse!=null ? sch.lapse : E.lapse)/10, km = (sch && sch.kamm!=null ? sch.kamm : E.kamm)/T;
  const k1 = [mean/T, max/T, anteil, s, ds, L/6, s*L/6, ...sek];
  return {anteil, k1, einzeln:[...v.map(x=>x/T), s, ds, L/6, s*L/6, ...sek], k3:[...k1, lp, km, km*lp]};
}

/* Logistische Regression mit Ridge (Strafe lambda, Achsenabschnitt frei), Merkmale standardisiert, Newton-Verfahren.
   Gibt {w, mu, sd} zurück; kfP rechnet daraus die Wahrscheinlichkeit. */
function kfFit(X, y, lambda){
  const n = X.length, p = X[0].length, mu = [], sd = [];
  for(let j=0;j<p;j++){ const c = X.map(r=>r[j]); const m = c.reduce((s,v)=>s+v,0)/n; const s = Math.sqrt(c.reduce((q,v)=>q+(v-m)*(v-m),0)/n) || 1; mu.push(m); sd.push(s); }
  const Z = X.map(r=>[1, ...r.map((v,j)=>(v-mu[j])/sd[j])]), q = p+1;
  const w = new Array(q).fill(0);
  for(let it=0; it<50; it++){
    const g = new Array(q).fill(0), Hm = Array.from({length:q}, ()=>new Array(q).fill(0));
    Z.forEach((z,i)=>{ const e = Math.max(-30, Math.min(30, z.reduce((s,v,j)=>s+v*w[j],0))), pr = 1/(1+Math.exp(-e)), r = pr*(1-pr);
      for(let j=0;j<q;j++){ g[j] += (pr-y[i])*z[j]; for(let k=0;k<q;k++) Hm[j][k] += r*z[j]*z[k]; } });
    for(let j=1;j<q;j++){ g[j] += lambda*w[j]; Hm[j][j] += lambda; }
    const d = loese(Hm, g); let gross = 0;
    for(let j=0;j<q;j++){ w[j] -= d[j]; gross = Math.max(gross, Math.abs(d[j])); }
    if(gross<1e-7) break;
  }
  return {w, mu, sd};
}
function loese(A, b){   /* Gauss mit Pivot */
  const n = b.length, M2 = A.map((r,i)=>[...r, b[i]]);
  for(let c=0;c<n;c++){ let p = c; for(let r=c+1;r<n;r++) if(Math.abs(M2[r][c])>Math.abs(M2[p][c])) p = r;
    [M2[c], M2[p]] = [M2[p], M2[c]]; const d = M2[c][c] || 1e-12;
    for(let r=0;r<n;r++){ if(r===c) continue; const f = M2[r][c]/d; for(let k=c;k<=n;k++) M2[r][k] -= f*M2[c][k]; } }
  return M2.map((r,i)=>r[n]/(r[i] || 1e-12));
}
function kfP(par, x){ const e = par.w[0] + x.reduce((s,v,j)=>s+par.w[j+1]*(v-par.mu[j])/par.sd[j], 0); return 1/(1+Math.exp(-Math.max(-30, Math.min(30, e)))); }

/* Gilt die lernende Prognose für diese Schwelle? lern: Inhalt von lernen/kurzfrist.json. Gibt den Eintrag der Schwelle
   zurück, wenn der Lernlauf sie nach den Regeln eingeschaltet hat und die Gewichte zu dieser Version passen, sonst null. */
function kfAktiv(lern, St){
  if(!lern || lern.version!==KF.VERSION || !lern.aktiv || !lern.T || !lern.varianten) return null;
  const e = lern.T[String(St.T)], v = lern.varianten[lern.aktiv], par = e && e.par && e.par[lern.aktiv];
  return e && e.aktiv && v && KF.SAETZE[v.satz] && par && par.w && par.w.length===KF.SAETZE[v.satz].length+1 ? e : null;
}

/* Wahrscheinlichkeit je Stunde für die nächsten 6 Stunden, wie in der Messung nachgespielt: Stand t0 = volle Stunde,
   Seemessung bis t0 mit Lieferverzug, Modelle mit ihrer jüngsten Prognose. models: wie fetchModel sie liefert
   ({modell: [{id, h:{ws, wd}, idx}]}, Zeit in Ortszeit), lk: Seemessung (mergeLake). Nur Zielstunden im Zeitfenster
   [h0, h1). stations: wie fetchStations sie liefert ({abk: {rows}}), nur für den Satz k3 (Schichtung; fehlt sie, ist
   stunden leer und fehlt "Stationen"). Gibt null zurück,
   wenn die Prognose nicht aktiv ist; fehlen Daten, ist stunden leer und fehlt nennt, was. */
function kfJetzt(models, lk, St, lern, h0, h1, now, stations){
  const e = kfAktiv(lern, St); if(!e) return null;
  if(!lk || !lk.st) return {t0:null, stunden:[], fehlt:"Seemessung"};
  if(!models) return {t0:null, stunden:[], fehlt:"Modelle"};
  const par = e.par[lern.aktiv], satz = lern.varianten[lern.aktiv].satz, see = LAKE.filter(L=>St.spots[L.id] && lk.st[L.id]).map(L=>L.id);
  if(!see.length) return {t0:null, stunden:[], fehlt:"Seemessung"};
  const reihen = {}; see.forEach(id=>{ reihen[id] = (lk.st[id].rows||[]).filter(r=>r.mean!=null).map(r=>({t:ms(r.t), v:r.mean})).sort((a,b)=>a.t-b.t); });
  const t0 = Math.floor(ms(now||new Date())/3600e3)*3600e3, lag = KF.SEE_VERZUG*60000;
  const vor = kfSeeStunde(reihen, t0-3600e3-lag, St), vor2 = kfSeeStunde(reihen, t0-7200e3-lag, St);
  if(vor.y==null || vor.mx==null || vor2.mx==null) return {t0, stunden:[], fehlt:"Seemessung"};
  const lab = t => { const d = new Date(t); return dayOfDate(d)+"T"+String(localHour(d)).padStart(2,"0")+":00"; };
  const rowsOf = abk => stations && stations[abk] && !stations[abk].err ? stations[abk].rows : null;
  const sch = satz==="k3" ? kfSchicht({[KF.SCHICHT.unten]:rowsOf(KF.SCHICHT.unten), [KF.SCHICHT.oben]:rowsOf(KF.SCHICHT.oben)}, t0) : null;
  /* Ohne gemessene Schichtung keine Zahl: Die Lernfälle sind gemessen, der Ersatzwert gilt nur für seltene Lücken dort (Review 12.12.2026) */
  if(sch && (sch.lapse==null || sch.kamm==null)) return {t0, stunden:[], fehlt:"Stationen", variante:lern.aktiv, eintrag:e};
  const stunden = [];
  for(let L=1; L<=KF.VORLAUF; L++){
    const a = t0+(L-1)*3600e3, ha = localHour(new Date(a));
    if(ha<h0 || ha>=h1) continue;
    const k0 = lab(a), k1 = lab(a+3600e3);
    const mw = MODELLE.map(m=>kfModellwert(see.map(id=>{ const s = (models[m]||[]).find(x=>x.id===id); if(!s) return null;
      const i0 = s.idx[k0], i1 = s.idx[k1]; return i0==null || i1==null ? null : {v0:s.h.ws[i0], v1:s.h.ws[i1], wd:s.h.wd[i0]}; })));
    if(mw.some(x=>x==null)) continue;
    stunden.push({a, L, hour:ha, p:kfP(par, kfMerkmale(mw, vor.mx, vor2.mx, L, St, sch)[satz])});
  }
  return {t0, stunden, variante:lern.aktiv, eintrag:e};
}

return {KF, kfSeeStunde, kfModellwert, kfSchicht, kfMerkmale, kfFit, kfP, kfAktiv, kfJetzt};
});
