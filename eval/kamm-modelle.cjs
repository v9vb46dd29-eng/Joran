#!/usr/bin/env node
/* Joran — Kamm je Modell: Faktor für den Wind und Trefferquote der Richtung auf dem Chasseral (Spec v3, «Vor dem Bau
   prüfen»). Auswertung, ändert nichts an der App.
   Prognose: Archiv der Modellläufe, Satz «lage», Punkt «cha» (origin/live:laeufe/*.json, push/laeufe.cjs), je Modell
   ICON-CH1, ICON-CH2, ICON-D2, AROME. Zwei Vorlaufzeiten für die Zielstunden 9–18 UTC eines Tages D:
     heute  = Lauf D 03 UTC (ICON-CH2: D 00 UTC), Vorlauf 6–18 h
     morgen = Lauf D−1 12 UTC (alle Modelle), Vorlauf 21–30 h
   Wahrheit: SwissMetNet Chasseral (CHA), Stundenmittel fu3010h0 (km/h → kn) und dkl010h0, Zeitstempel UTC.
   Lage einer Stunde wie in data/windbild.json: Sektor ab regeln.kammMin kn, sonst «schwach». Thermik zählt nicht.
   Masse je Modell und Faktor F (Modellwind × F):
     Lage    = Anteil Stunden mit gleicher Lage (inkl. «schwach»)   ← Hauptmass, bestimmt F
     Stärke  = Anteil Stunden mit gleichem Wort (unter 10, mässig 10–16, stark 17–27, stürmisch ab 28; Spec v3)
     Median  = Median gemessen / Modell (Stunden mit Messung ab 10 kn und Modell ab 3 kn)
     Richtung (ohne F): Stunden mit Messung ab 10 kn und Modell ab 5 kn; Sektor gleich, Nachbarsektor, Lage gleich.
   Ein F je Modell, auf den Entwicklungstagen aus beiden Vorlaufzeiten zusammen bestimmt (Raster 1,0–3,0, Schritt 0,1;
   bei Gleichstand das kleinere F; festgelegt vor dem Lesen des Holdouts, weil die Spec einen Faktor je Modell will), und auf dem
   Holdout gemessen (eval/split.json, kammModelle). Akzeptanz je Modell auf dem Holdout: Lage und Stärke mit F nicht
   schlechter als ohne Faktor (F = 1); für ICON-CH2 ersetzt F den heutigen Wert (data/windbild.json, regeln.kammFaktor)
   nur, wenn die Lage auf dem Holdout um mindestens 3 Prozentpunkte besser ist.
   Aufruf: node eval/kamm-modelle.cjs [--teil dev|holdout] [--F modell=wert,...] [--offline]
     --teil holdout  Schlussmessung (Holdout lesen); ohne: nur Entwicklungstage
     --F             Faktor fest vorgeben statt auf den Entwicklungstagen bestimmen
     --offline       Messung aus eval/cache/cha_h_recent.csv statt neu laden
   Vorab: git fetch origin "+live:refs/remotes/origin/live" */
"use strict";
const fs = require("fs"), path = require("path"), {execFileSync} = require("child_process");
const ROOT = path.join(__dirname, "..");
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "windbild.json"), "utf8"));
const SPLIT = JSON.parse(fs.readFileSync(path.join(__dirname, "split.json"), "utf8")).kammModelle;
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i+1] : d; };
const TEIL = arg("--teil", "dev"), OFFLINE = process.argv.includes("--offline");
const FEST = Object.fromEntries((arg("--F", "") || "").split(",").filter(Boolean).map(x => { const [m, v] = x.split("="); return [m, +v]; }));
if(!["dev", "holdout"].includes(TEIL)) throw new Error("--teil dev oder holdout");

const MODELLE = {meteoswiss_icon_ch1:"ICON-CH1", meteoswiss_icon_ch2:"ICON-CH2", icon_d2:"ICON-D2", meteofrance_arome_france_hd:"AROME"};
const KMIN = DATA.regeln.kammMin, F_HEUTE = {meteoswiss_icon_ch2: DATA.regeln.kammFaktor || 1};
const STUNDEN = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
const SEK = ["N","NO","O","SO","S","SW","W","NW"], sek = d => Math.round(((d % 360) + 360) % 360 / 45) % 8;
const LAGE = {}; DATA.lagen.forEach(l => (l.kamm || []).forEach(s => { LAGE[s] = l.id; }));
const lage = (kn, d) => kn >= KMIN && d != null ? LAGE[SEK[sek(d)]] : "schwach";
const wort = kn => kn < 10 ? 0 : kn < 17 ? 1 : kn < 28 ? 2 : 3;
const tagPlus = (day, n) => new Date(Date.parse(day+"T00:00:00Z") + n*864e5).toISOString().slice(0, 10);

/* Wahrheit: Chasseral je Stunde (UTC) */
function messung(){
  const f = path.join(__dirname, "cache", "cha_h_recent.csv");
  if(!OFFLINE){
    fs.mkdirSync(path.dirname(f), {recursive:true});
    execFileSync("curl", ["-sf", "--max-time", "60", "-o", f, "https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/cha/ogd-smn_cha_h_recent.csv"]);
  }
  const zeilen = fs.readFileSync(f, "latin1").trim().split(/\r?\n/), kopf = zeilen[0].split(";");
  const iT = kopf.indexOf("reference_timestamp"), iW = kopf.indexOf("fu3010h0"), iD = kopf.indexOf("dkl010h0");
  const M = {};
  for(const z of zeilen.slice(1)){
    const c = z.split(";"), t = c[iT], w = parseFloat(c[iW]), d = parseFloat(c[iD]);
    if(!Number.isFinite(w) || !Number.isFinite(d)) continue;
    M[`${t.slice(6,10)}-${t.slice(3,5)}-${t.slice(0,2)}|${+t.slice(11,13)}`] = {kn: w/1.852, d};
  }
  return M;
}

/* Prognose: Archiv aus origin/live */
function archiv(){
  const git = (...a) => execFileSync("git", a, {cwd:ROOT, encoding:"utf8", maxBuffer:1<<28});
  const A = {};
  git("ls-tree", "--name-only", "origin/live", "laeufe/").trim().split("\n").forEach(p => {
    const day = path.basename(p, ".json"), j = JSON.parse(git("show", "origin/live:"+p));
    if(j.lage && j.lage.runs) A[day] = j.lage.runs;
  });
  return A;
}

/* Stundenpaare (Prognose, Messung) je Modell, Vorlauf und Tag */
function paare(A, M, von, bis){
  const P = {};
  for(const m in MODELLE){ P[m] = {heute:[], morgen:[]};
    for(let day = von; day <= bis; day = tagPlus(day, 1)){
      const laeufe = {heute:[day, m === "meteoswiss_icon_ch2" ? "00" : "03"], morgen:[tagPlus(day, -1), "12"]};
      for(const v in laeufe){
        const [rd, hh] = laeufe[v], r = A[rd] && A[rd][m] && A[rd][m][hh];
        if(!r || !r.cha) continue;
        const off = (Date.parse(day+"T00:00:00Z") - Date.parse(`${rd}T${hh}:00:00Z`)) / 36e5;
        for(const h of STUNDEN){
          const i = off + h, w = r.cha.ws[i], d = r.cha.wd[i], x = M[day+"|"+h];
          if(w == null || d == null || !x) continue;
          P[m][v].push({day, w, d, x});
        }
      }
    }
  }
  return P;
}

function masse(L, F){
  if(!L.length) return null;
  let la = 0, st = 0; const rat = [];
  for(const p of L){
    const wf = p.w * F;
    la += lage(wf, p.d) === lage(p.x.kn, p.x.d);
    st += wort(wf) === wort(p.x.kn);
    if(p.x.kn >= 10 && p.w >= 3) rat.push(p.x.kn / p.w);
  }
  rat.sort((a, b) => a - b);
  return {n:L.length, tage:new Set(L.map(p => p.day)).size, lage:la/L.length, staerke:st/L.length, median:rat.length ? rat[rat.length>>1] : null, nRat:rat.length};
}
function richtung(L){
  let n = 0, gleich = 0, nachbar = 0, lg = 0;
  for(const p of L){
    if(p.x.kn < 10 || p.w < 5) continue;
    n++; const a = sek(p.d), b = sek(p.x.d), dd = Math.min((a-b+8)%8, (b-a+8)%8);
    gleich += dd === 0; nachbar += dd === 1; lg += LAGE[SEK[a]] === LAGE[SEK[b]];
  }
  return {n, gleich:gleich/n, nachbar:nachbar/n, weiter:(n-gleich-nachbar)/n, lage:lg/n};
}
function bestimme(L){
  let best = null;
  for(let k = 10; k <= 30; k++){ const F = k/10, r = masse(L, F); if(!best || r.lage > best.r.lage + 1e-9) best = {F, r}; }
  return best.F;
}

const pct = x => x == null ? "–" : (100*x).toFixed(0).padStart(3)+" %";
const M = messung(), A = archiv();
const [dv, db] = SPLIT.entwicklung, [hv, hb] = SPLIT.holdout;
const dev = paare(A, M, dv, db), hold = TEIL === "holdout" ? paare(A, M, hv, hb) : null;
console.log(`Kamm je Modell — Chasseral, Stunden ${STUNDEN[0]}–${STUNDEN[STUNDEN.length-1]} UTC, Lage ab ${KMIN} kn`);
console.log(`Entwicklung ${dv} – ${db}` + (hold ? `, Holdout ${hv} – ${hb}` : " (Holdout nicht gelesen)"));
const zeile = (name, r) => r ? `  ${name.padEnd(16)} Lage ${pct(r.lage)}  Stärke ${pct(r.staerke)}  (${r.n} h, ${r.tage} Tage)` : `  ${name.padEnd(16)} keine Daten`;
const FM = {};
for(const m in MODELLE) FM[m] = FEST[m] || bestimme(dev[m].heute.concat(dev[m].morgen));
for(const v of ["heute", "morgen"]){
  console.log(`\n=== Vorlauf ${v} (${v === "heute" ? "Lauf 03 UTC, ICON-CH2 00 UTC" : "Lauf Vortag 12 UTC"}) ===`);
  for(const m in MODELLE){
    const Ld = dev[m][v], F = FM[m], md = masse(Ld, 1);
    console.log(`${MODELLE[m]}: F = ${F.toFixed(1)}${FEST[m] ? " (vorgegeben)" : " (Entwicklung)"}; Median gemessen/Modell ${md.median ? md.median.toFixed(2) : "–"} (${md.nRat} h)`);
    console.log(zeile("Entw. F = 1", md)); console.log(zeile(`Entw. F = ${F.toFixed(1)}`, masse(Ld, F)));
    if(F_HEUTE[m]) console.log(zeile(`Entw. F = ${F_HEUTE[m]} (App)`, masse(Ld, F_HEUTE[m])));
    const rd = richtung(Ld);
    console.log(`  Richtung Entw.   Sektor gleich ${pct(rd.gleich)}, Nachbar ${pct(rd.nachbar)}, weiter ${pct(rd.weiter)}, Lage gleich ${pct(rd.lage)} (${rd.n} h)`);
    if(hold){
      const Lh = hold[m][v], h1 = masse(Lh, 1), hF = masse(Lh, F);
      console.log(zeile("Hold. F = 1", h1)); console.log(zeile(`Hold. F = ${F.toFixed(1)}`, hF));
      let ok = hF && h1 && hF.lage >= h1.lage && hF.staerke >= h1.staerke, txt = ok ? "angenommen" : "abgelehnt";
      if(F_HEUTE[m]){
        const hA = masse(Lh, F_HEUTE[m]); console.log(zeile(`Hold. F = ${F_HEUTE[m]} (App)`, hA));
        if(ok && Math.abs(F - F_HEUTE[m]) > 1e-9) txt = hF.lage - hA.lage >= 0.03 ? `angenommen, ersetzt ${F_HEUTE[m]}` : `${F_HEUTE[m]} bleibt (Vorsprung unter 3 Prozentpunkten)`;
      }
      const rh = richtung(Lh);
      console.log(`  Richtung Hold.   Sektor gleich ${pct(rh.gleich)}, Nachbar ${pct(rh.nachbar)}, weiter ${pct(rh.weiter)}, Lage gleich ${pct(rh.lage)} (${rh.n} h)`);
      console.log(`  Akzeptanz: ${txt}`);
    }
  }
}
