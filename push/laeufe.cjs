/* Joran — Modellläufe sichern: jeden archivierten Lauf der vier Modelle (Open-Meteo Single Runs API) an den drei Spots
   als eine Datei pro Tag ablegen, Branch «live», laeufe/JJJJ-MM-TT.json (Tag = UTC-Datum des Modellstarts).
   Zweck: Prognose mit echter Vorlaufzeit nachspielen und gegen den See messen (eval/kurzfrist.cjs). Was ein Modell zur
   Zeit X vorhergesagt hat, lässt sich sonst nicht mehr feststellen: Die normale Forecast-API liefert nur den jüngsten Lauf.
   Open-Meteo archiviert seit 2.4.2026 höchstens einen Lauf je Modell und 3 Stunden; die eigene Kopie hält die Daten
   unabhängig davon fest.

   In der GitHub Action: liest die bisherigen Tagesdateien aus origin/live, holt fehlende Läufe (jüngste zuerst, damit der
   laufende Tag nie zurückfällt; ältere Tage füllen sich nach und nach) und schreibt den neuen Baum nach LAEUFE_TREE. Der
   Schritt «Messreihe veröffentlichen» hängt ihn ein. Jeder Fehler bricht nur das Sichern ab.
   Lokal (Auswertung): node push/laeufe.cjs --ordner eval/cache/laeufe [--von JJJJ-MM-TT] [--max N]
   legt die Tagesdateien in einen Ordner, ohne git; --max gilt je Satz.

   Drei Sätze in derselben Tagesdatei (ein eigener Ordner ginge beim Veröffentlichen in «live» verloren):
   - Spots (seit v55): Wind an Vingelz, Ipsach, Seemitte, 0 bis 24 h. Grundlage von eval/kurzfrist.cjs.
   - Wetterlage (seit 13.12.2026, Spec Wetterlage in eval/IDEEN.md): an neun Punkten die Grössen, mit denen sich die Lage
     am See erklären lässt, je Modell so weit es rechnet. So lässt sich nachprüfen, ob ein Modell Kamm, Luftschichten und
     Druckverteilung getroffen hat, und die Erklärung an den Prognosetagen stützt sich auf dieselben Modelle wie das Urteil.
       cha  Jurakamm (Koordinaten CREST wie in der App): Wind, Böen, 2 m Temperatur → Zeile «Jurakamm», oberer Wert der Schichtung
       crm  Cressier, Jurasüdfuss (Station SwissMetNet): Wind, Böen, 2 m Temperatur, Druck, tiefe Wolken, Sonne, Niederschlag,
            CAPE → unterer Wert der Schichtung (wie die Messung Cressier → Chasseral), Hochnebel, Sonne für Thermik und
              Abend-Joran, Front (Druck, Niederschlag), Gewitterneigung
       gve, klo  Genf und Kloten: Wind und Druck → Druckgefälle über das Mittelland (Bise oder Südwest), Bise im Genferseebecken
       bes, neu  Besançon und Neuchâtel: Druck → Joran-Zeichen «Kaltluft staut sich westlich» (Besançon − Neuchâtel);
            Besançon auch im Druckdreieck mit Genf und Kloten
       jur, mit  Jurahochfläche bei La Chaux-de-Fonds und Seemitte: Druck → Joran-Zeichen «Jura − See»
       lug  Lugano: Druck → Gefälle über die Alpen (Föhn, Nordstau)
     z = Höhe der Modellzelle in m (ohne Höhenkorrektur abgefragt, elevation=nan): Schichtung = Temperaturdifferenz / Höhendifferenz.
     AROME liefert weder Druck noch Sonne (LAGE_OHNE): die fünf reinen Druckpunkte fragt der Satz bei AROME nicht ab, Genf und
     Kloten haben dort nur Wind. Was ein Modell nicht liefert, fehlt in der Datei.
   - See (seit 13.12.2026): Wind an den drei Spots wie im Spot-Satz, aber ab Stunde 25 bis LAGE_STUNDEN. Darauf stützt sich
     das Urteil der App an den Prognosetagen (app/windbild.js, Modellwind an den Spots); die Spots enden nach 24 h.

   Format: {day, runs:{modell:{HH:{spot:{ws:[], wd:[], wg:[]}}}}, fehlt:{"modell|HH":{n, grund}},
            lage:{runs:{modell:{HH:{punkt:{z, la, lo, ws:[], wd:[], wg:[], t:[], p:[], cl:[], sw:[], pr:[], cp:[]}}}}, fehlt:{…}},
            see:{ab:25, runs:{modell:{HH:{spot:{ws:[], wd:[], wg:[]}}}}, fehlt:{…}}, updated}
   ws, wg in kn (0.1), wd in Grad, t in °C (0.1), p in hPa (0.1), cl in % (tiefe Wolken), sw in W/m² (Globalstrahlung),
   pr in mm je Stunde (0.1), cp in J/kg (CAPE). Index i = Modellstart + i Stunden; beim Satz See Modellstart + ab + i.
   Spots 0 bis STUNDEN-1, Wetterlage 0 bis LAGE_STUNDEN-1, See ab bis LAGE_STUNDEN-1.

   Last (Open-Meteo zählt jeden Punkt als Aufruf): Wetterlage 9 Aufrufe je Lauf (AROME 4), See 3. Die Action holt höchstens
   LAGE_MAX und SEE_MAX Läufe je Lauf (je 6): beim Nachholen rund 64 Aufrufe je Action-Lauf, danach rund 300 am Tag. */
"use strict";
const fs = require("fs"), path = require("path"), {execFileSync} = require("child_process");
const C = require("../core.js");

/* Modelle wie die App (core MODELS). step: Abstand der archivierten Läufe in Stunden. */
const MODELLE = [
  {id:"meteoswiss_icon_ch1", step:3},
  {id:"meteoswiss_icon_ch2", step:6},
  {id:"icon_d2", step:3},
  {id:"meteofrance_arome_france_hd", step:3}
];
const START = "2026-10-15";      /* Beginn des Seearchivs */
const STUNDEN = 25;              /* 0 bis 24 h ab Modellstart */
const REIF_H = 6;                /* ein Lauf wird frühestens 6 h nach dem Start geholt: dann ist er sicher vollständig */
const VERSUCHE = 3;              /* so oft wird ein nicht lieferbarer Lauf erneut versucht */
const URL0 = "https://single-runs-api.open-meteo.com/v1/forecast";

/* Satz Wetterlage. Koordinaten der Stationen: SwissMetNet-Stationsliste (ogd-smn_meta_stations.csv); Besançon,
   Neuchâtel, Jurahochfläche und Seemitte mit den Koordinaten der Joran-Zeichen der App (core BES, NEUP, JURA, SPOTS).
   Die Zelle wählt Open-Meteo hier ohne Höhenanpassung (elevation=nan), die App mit: gleiche Koordinaten, nicht
   unbedingt gleiche Zelle (beim Druck kaum spürbar, am Kamm siehe Spec «Kammzelle»). muss: ohne diese Grössen gilt der Lauf als unvollständig.
   Ein Punkt, der später dazukommt, fehlt in allen schon gesicherten Läufen: hat() holt einen gesicherten Lauf nie neu.
   Neue Punkte deshalb als eigenen Satz anlegen. */
const LAGE_PUNKTE = [
  {id:"cha", lat:C.CREST.lat, lon:C.CREST.lon, v:["ws","wd","wg","t"], muss:["ws","wd","t"]},
  {id:"crm", lat:47.047581, lon:7.059147, v:["ws","wd","wg","t","p","cl","sw","pr","cp"], muss:["ws","wd","t"]},
  {id:"gve", lat:46.247519, lon:6.127742, v:["ws","wd","p"], muss:[]},
  {id:"klo", lat:47.479611, lon:8.535961, v:["ws","wd","p"], muss:[]},
  {id:"bes", lat:C.BES.lat, lon:C.BES.lon, v:["p"], muss:[]},
  {id:"jur", lat:C.JURA.lat, lon:C.JURA.lon, v:["p"], muss:[]},
  {id:"lug", lat:46.004217, lon:8.960322, v:["p"], muss:[]},
  {id:"neu", lat:C.NEUP.lat, lon:C.NEUP.lon, v:["p"], muss:[]},
  {id:"mit", lat:C.SPOTS[2].lat, lon:C.SPOTS[2].lon, v:["p"], muss:[]}
];
/* Was ein Modell im Archiv nicht liefert (Single Runs, Doku geprüft am 13.12.2026). Ein Punkt, dem dann nichts bleibt,
   wird für dieses Modell nicht abgefragt: spart bei AROME fünf Aufrufe je Lauf. */
const LAGE_OHNE = {meteofrance_arome_france_hd:["p","sw"]};
const lagePunkte = m => LAGE_PUNKTE.filter(P=>P.v.some(k=>!(LAGE_OHNE[m]||[]).includes(k)));
/* Stunden je Modell, so weit es rechnet: ICON-CH1 bis 33 h, ICON-D2 bis 48 h, AROME bis 42 h, ICON-CH2 bis 98 h (reicht für
   den Abend von Tag 4 der Vorschau). Mindestens die ersten LAGE_MIN Stunden müssen da sein. */
const LAGE_STUNDEN = {meteoswiss_icon_ch1:34, meteoswiss_icon_ch2:99, icon_d2:49, meteofrance_arome_france_hd:43};
const LAGE_MIN = 25;
const LAGE_REIF_H = 8;           /* lange Läufe brauchen länger, bis sie ganz im Archiv stehen */
/* Satz See: Modellwind an den Spots nach den 24 h des Spot-Satzes, ab Stunde SEE_AB bis LAGE_STUNDEN. Mindestens
   SEE_MIN Stunden ab SEE_AB müssen da sein (ICON-CH1 liefert 9). */
const SEE_AB = STUNDEN, SEE_MIN = 8;

const pad = n => String(n).padStart(2, "0");
const isoDay = t => new Date(t).toISOString().slice(0, 10);
const r1 = v => v==null ? null : Math.round(v*10)/10;
const ri = v => v==null ? null : Math.round(v);
const r3 = v => v==null ? null : Math.round(v*1000)/1000;
/* Kurzname → Variable bei Open-Meteo und Rundung */
const VAR = {ws:["wind_speed_10m", r1], wd:["wind_direction_10m", ri], wg:["wind_gusts_10m", r1], t:["temperature_2m", r1],
  p:["pressure_msl", r1], cl:["cloud_cover_low", ri], sw:["shortwave_radiation", ri], pr:["precipitation", r1], cp:["cape", ri]};
/* Stunden am Ende ohne jeden Wert abschneiden, gleich lang über alle Reihen eines Punkts */
function kuerze(p){
  const ks = Object.keys(p); if(!ks.length) return p;
  const n = Math.max(...ks.map(k=>{ let e = p[k].length; while(e>0 && p[k][e-1]==null) e--; return e; }));
  ks.forEach(k=>{ p[k] = p[k].slice(0, n); });
  return p;
}

/* alle Läufe (Modell, Tag, Stunde), die bis jetzt reif sind, jüngste zuerst */
function faellig(von, jetzt, reifH){
  const out = [], reif = (reifH==null ? REIF_H : reifH)*3600e3;
  for(let t = Date.parse(von+"T00:00:00Z"); t <= jetzt; t += 3600e3){
    const h = new Date(t).getUTCHours();
    MODELLE.forEach(m=>{ if(h % m.step===0 && t + reif <= jetzt) out.push({m:m.id, day:isoDay(t), hh:pad(h), t}); });
  }
  return out.sort((a,b)=>b.t-a.t);
}

function url(m, day, hh, n){
  const S = C.SPOTS;
  return URL0 + `?latitude=${S.map(s=>s.lat).join(",")}&longitude=${S.map(s=>s.lon).join(",")}&run=${day}T${hh}:00`
    + `&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m&models=${m}&wind_speed_unit=kn&timezone=GMT`
    + `&forecast_hours=${n || STUNDEN}&cell_selection=sea`;
}

/* Antwort prüfen und verdichten. Wirft mit Grund, wenn der Lauf fehlt oder unvollständig ist. */
function verdichte(j, day, hh){
  if(j && j.error) throw new Error(String(j.reason || "Fehler").slice(0, 120));
  const arr = Array.isArray(j) ? j : [j];
  if(arr.length!==C.SPOTS.length) throw new Error("Spots fehlen");
  const o = {};
  arr.forEach((x, i)=>{
    const h = x && x.hourly;
    if(!h || !h.time || h.time[0]!==`${day}T${hh}:00`) throw new Error("falscher Lauf");
    if(!h.wind_speed_10m || h.wind_speed_10m.filter(v=>v!=null).length < STUNDEN-2) throw new Error("unvollständig");
    o[C.SPOTS[i].id] = {ws:h.wind_speed_10m.map(r1), wd:(h.wind_direction_10m||[]).map(ri), wg:(h.wind_gusts_10m||[]).map(r1)};
  });
  return o;
}

/* Satz Wetterlage: alle Punkte in einer Abfrage, ohne Höhenkorrektur (elevation=nan), Zelle an Land (Standard) */
function urlLage(m, day, hh){
  const P = lagePunkte(m), ohne = LAGE_OHNE[m] || [];
  const vars = [...new Set(P.flatMap(p=>p.v))].filter(k=>!ohne.includes(k)).map(k=>VAR[k][0]);
  return URL0 + `?latitude=${P.map(p=>p.lat).join(",")}&longitude=${P.map(p=>p.lon).join(",")}&elevation=${P.map(()=>"nan").join(",")}`
    + `&run=${day}T${hh}:00&hourly=${vars.join(",")}&models=${m}&wind_speed_unit=kn&timezone=GMT&forecast_hours=${LAGE_STUNDEN[m]}`;
}

/* Antwort des Satzes Wetterlage prüfen und verdichten. Leere Reihen fallen weg, ebenso Stunden am Ende ohne jeden Wert;
   ein Punkt ohne jede Reihe fehlt ganz. m: Modell (bestimmt die abgefragten Punkte; ohne m alle). */
function verdichteLage(j, day, hh, m){
  if(j && j.error) throw new Error(String(j.reason || "Fehler").slice(0, 120));
  const arr = Array.isArray(j) ? j : [j], PP = lagePunkte(m);
  if(arr.length!==PP.length) throw new Error("Punkte fehlen");
  const o = {};
  arr.forEach((x, i)=>{
    const P = PP[i], h = x && x.hourly;
    if(!h || !h.time || h.time[0]!==`${day}T${hh}:00`) throw new Error("falscher Lauf");
    P.muss.forEach(k=>{ const a = h[VAR[k][0]];
      if(!a || a.slice(0, LAGE_MIN).filter(v=>v!=null).length < LAGE_MIN-2) throw new Error("unvollständig"); });
    const p = {};
    P.v.forEach(k=>{ const a = h[VAR[k][0]]; if(Array.isArray(a) && a.some(v=>v!=null)) p[k] = a.map(VAR[k][1]); });
    if(!Object.keys(p).length) return;
    const z = Number.isFinite(x.elevation) ? Math.round(x.elevation) : null;
    o[P.id] = Object.assign({z, la:r3(x.latitude), lo:r3(x.longitude)}, kuerze(p));
  });
  return o;
}

/* Satz See: dieselbe Abfrage wie die Spots (Zelle über Wasser wie die App), nur länger; gesichert ab Stunde SEE_AB */
const urlSee = (m, day, hh) => url(m, day, hh, LAGE_STUNDEN[m]);
function verdichteSee(j, day, hh){
  if(j && j.error) throw new Error(String(j.reason || "Fehler").slice(0, 120));
  const arr = Array.isArray(j) ? j : [j];
  if(arr.length!==C.SPOTS.length) throw new Error("Spots fehlen");
  const o = {};
  arr.forEach((x, i)=>{
    const h = x && x.hourly;
    if(!h || !h.time || h.time[0]!==`${day}T${hh}:00`) throw new Error("falscher Lauf");
    const ws = h.wind_speed_10m || [];
    if(ws.slice(SEE_AB, SEE_AB+SEE_MIN).filter(v=>v!=null).length < SEE_MIN-2) throw new Error("unvollständig");
    const ab = a => (a || []).slice(SEE_AB);
    o[C.SPOTS[i].id] = kuerze({ws:ab(ws).map(r1), wd:ab(h.wind_direction_10m).map(ri), wg:ab(h.wind_gusts_10m).map(r1)});
  });
  return o;
}

/* Die drei Sätze. teil(f, anlegen): Ort in der Tagesdatei, an dem der Satz seine Läufe und Fehlversuche hält. */
const SAETZE = {
  spots: {name:"Modellläufe", reifH:REIF_H, url, verdichte, teil:f=>f},
  lage:  {name:"Modellläufe Wetterlage", reifH:LAGE_REIF_H, url:urlLage, verdichte:verdichteLage,
          teil:(f, anlegen)=>f.lage || (anlegen ? (f.lage = {runs:{}, fehlt:{}}) : null)},
  see:   {name:"Modellläufe See ab 25 h", reifH:LAGE_REIF_H, url:urlSee, verdichte:verdichteSee,
          teil:(f, anlegen)=>f.see || (anlegen ? (f.see = {ab:SEE_AB, runs:{}, fehlt:{}}) : null)}
};

async function hole(S, m, day, hh){
  const res = await fetch(S.url(m, day, hh), {signal:AbortSignal.timeout(25000)});
  let j = null; try{ j = await res.json(); }catch(e){ throw new Error(`HTTP ${res.status}`); }
  return S.verdichte(j, day, hh, m);
}

const leer = day => ({day, runs:{}, fehlt:{}});
const teilVon = (f, S) => f ? S.teil(f, false) : null;
const hat = (f, S, m, hh) => { const T = teilVon(f, S); return !!(T && T.runs[m] && T.runs[m][hh]); };
const aufgegeben = (f, S, m, hh) => { const T = teilVon(f, S); return !!(T && T.fehlt[m+"|"+hh] && T.fehlt[m+"|"+hh].n >= VERSUCHE); };

/* holt fehlende Läufe eines Satzes (spots oder lage); files: Tag → Datei (wird verändert). ende: Zeitpunkt in ms, ab dem
   nichts mehr geholt wird. Rückgabe: {tage: veränderte Tage, gesperrt: Tageslimit von Open-Meteo erreicht} */
async function sammle(files, {satz, von, jetzt, max, ende, log, parallel, zwischendurch}){
  const S = SAETZE[satz || "spots"];
  const todo = faellig(von, jetzt, S.reifH).filter(x=>!hat(files[x.day], S, x.m, x.hh) && !aufgegeben(files[x.day], S, x.m, x.hh));
  const neu = new Set(); let n = 0, ok = 0, i = 0, gesperrt = false;
  const eins = async x => {
    const f = files[x.day] || (files[x.day] = leer(x.day)), T = S.teil(f, true);
    try{
      const o = await hole(S, x.m, x.day, x.hh);
      (T.runs[x.m] || (T.runs[x.m] = {}))[x.hh] = o; delete T.fehlt[x.m+"|"+x.hh]; ok++;
    }catch(e){
      const grund = String(e.message||e).slice(0, 120), k = x.m+"|"+x.hh, a = T.fehlt[k] || {n:0};
      /* Tageslimit von Open-Meteo: sofort aufhören, nichts als Versuch zählen */
      if(/limit/i.test(grund)){ gesperrt = true; return; }
      /* nur «nicht verfügbar» zählt als Versuch; Netzfehler werden beim nächsten Mal einfach wiederholt */
      T.fehlt[k] = {n:a.n + (/not available/i.test(grund) ? 1 : 0), grund};
    }
    neu.add(x.day);
    if(zwischendurch && n % 100===0) zwischendurch([...neu]);
  };
  /* parallel > 1 nur lokal; die Action holt einzeln, um Open-Meteo zu schonen */
  const arbeiter = async () => { while(!gesperrt && i < todo.length && n < max && Date.now() <= ende){ const x = todo[i++]; n++; await eins(x); } };
  await Promise.all(Array.from({length:parallel||1}, arbeiter));
  log(`${S.name}: ${ok} von ${n} geholt, ${Math.max(0, todo.length-ok)} noch offen${gesperrt ? "; Tageslimit von Open-Meteo erreicht, Rest beim nächsten Lauf" : ""}.`);
  return {tage:[...neu].sort(), gesperrt};
}

/* die Sätze nacheinander: zuerst die Spots (laufende Kurzfristmessung), dann Wetterlage und See mit der restlichen Zeit.
   Das Tageslimit stoppt alle folgenden Sätze. Ein unerwarteter Fehler in einem neuen Satz kostet nur diesen Satz: Was die
   Spots geholt haben, wird trotzdem geschrieben. */
async function sammleAlle(files, {von, jetzt, maxSpots, maxLage, maxSee, ende, log, parallel, zwischendurch}){
  const tage = new Set(); let gesperrt = false;
  for(const [satz, max] of [["spots", maxSpots], ["lage", maxLage], ["see", maxSee]]){
    if(gesperrt || !(max > 0)) continue;
    try{
      const r = await sammle(files, {satz, von, jetzt, max, ende, log, parallel, zwischendurch});
      r.tage.forEach(d=>tage.add(d)); gesperrt = r.gesperrt;
    }catch(e){
      if(satz==="spots") throw e;
      /* in der Action als Warnung sichtbar: ein Satz, der dauernd scheitert, soll auffallen */
      log(`${process.env.GITHUB_ACTIONS ? "::warning::" : ""}${SAETZE[satz].name}: Fehler, Satz übersprungen — ${String(e.message||e).slice(0, 120)}`);
    }
  }
  return [...tage].sort();
}

/* Datei sortiert ausgeben: gleicher Inhalt ergibt gleichen Blob */
function sortiert(T){
  const runs = {}, src = T.runs || {}, fe = T.fehlt || {};
  Object.keys(src).sort().forEach(m=>{ runs[m] = {}; Object.keys(src[m]).sort().forEach(h=>{ runs[m][h] = src[m][h]; }); });
  const fehlt = {}; Object.keys(fe).sort().forEach(k=>{ fehlt[k] = fe[k]; });
  return {runs, fehlt};
}
function serialisiere(f){
  const o = Object.assign({day:f.day}, sortiert(f));
  if(f.lage) o.lage = sortiert(f.lage);
  if(f.see) o.see = Object.assign({ab:f.see.ab==null ? SEE_AB : f.see.ab}, sortiert(f.see));
  o.updated = new Date().toISOString();
  return JSON.stringify(o)+"\n";
}

const DAYF = /^(\d{4}-\d{2}-\d{2})\.json$/;

/* ---- GitHub Action: Baum im Branch «live» ---- */
const git = (args, input) => execFileSync("git", args, {encoding:"utf8", input, stdio:["pipe","pipe","pipe"], timeout:20000, maxBuffer:64<<20});
async function action(){
  const OUT = process.env.LAEUFE_TREE;
  if(!OUT){ console.log("Modellläufe: LAEUFE_TREE fehlt — übersprungen."); return; }
  let base = null;
  try{ base = git(["rev-parse","-q","--verify","origin/live^{commit}"]).trim(); }catch(e){}
  if(!base){ console.log("Modellläufe: Branch live nicht geholt — übersprungen."); return; }
  const old = {}, files = {};
  let tree = "";
  try{ tree = git(["rev-parse","-q","--verify",base+":laeufe"]).trim(); }catch(e){}
  if(tree) git(["ls-tree", tree]).split("\n").filter(Boolean).forEach(l=>{ const name = l.split("\t")[1]; old[name] = l;
    const m = name.match(DAYF); if(!m) return;
    try{ files[m[1]] = JSON.parse(git(["cat-file","blob",l.split(/\s+/)[2]])); }
    catch(e){ console.log(`Modellläufe: ${name} nicht lesbar — bleibt unverändert.`); } });
  const lesbar = new Set(Object.keys(files));
  const tage = await sammleAlle(files, {von:START, jetzt:Date.now(), maxSpots:+(process.env.LAEUFE_MAX||30), maxLage:+(process.env.LAGE_MAX||6), maxSee:+(process.env.SEE_MAX||6),
    ende:Date.now() + 1000*+(process.env.LAEUFE_S||100), log:console.log});
  const lines = Object.assign({}, old);
  let changed = 0;
  tage.forEach(d=>{ const name = d+".json";
    if(old[name] && !lesbar.has(d)) return;            /* unlesbare Datei nicht überschreiben */
    const blob = git(["hash-object","-w","--stdin"], serialisiere(files[d])).trim();
    lines[name] = `100644 blob ${blob}\t${name}`; changed++; });
  if(!changed){ console.log(`Modellläufe: unverändert (${Object.keys(old).length} Tage).`); return; }
  if(Object.keys(lines).length < Object.keys(old).length) throw new Error("Archiv würde schrumpfen");
  const t = git(["mktree"], Object.keys(lines).sort().map(k=>lines[k]).join("\n")+"\n").trim();
  fs.writeFileSync(OUT, t+"\n");
  console.log(`Modellläufe: ${changed} Tag(e) nachgeführt, ${Object.keys(lines).length} Tage gesichert.`);
}

/* ---- lokal: Ordner ---- */
async function lokal(dir, von, max){
  fs.mkdirSync(dir, {recursive:true});
  const files = {};
  fs.readdirSync(dir).filter(f=>DAYF.test(f)).forEach(f=>{ try{ files[f.slice(0,10)] = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); }catch(e){} });
  const schreibe = tage => tage.forEach(d=>fs.writeFileSync(path.join(dir, d+".json"), serialisiere(files[d])));
  schreibe(await sammleAlle(files, {von, jetzt:Date.now(), maxSpots:max, maxLage:max, maxSee:max, ende:Date.now() + 1e9, log:console.log, parallel:4, zwischendurch:schreibe}));
}

if(require.main===module){
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i>0 ? process.argv[i+1] : d; };
  const dir = arg("--ordner", null);
  (dir ? lokal(path.resolve(dir), arg("--von", START), +arg("--max", 5000)) : action())
    .catch(e=>{ console.log("Modellläufe: Fehler, bisheriges Archiv bleibt — "+(e.message||e)); });
}
module.exports = {MODELLE, START, STUNDEN, LAGE_PUNKTE, LAGE_OHNE, LAGE_STUNDEN, LAGE_MIN, SEE_AB, lagePunkte, faellig, verdichte,
  verdichteLage, verdichteSee, serialisiere, url, urlLage, urlSee, sammle, sammleAlle};
