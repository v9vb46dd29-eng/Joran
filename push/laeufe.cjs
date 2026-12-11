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
   legt die Tagesdateien in einen Ordner, ohne git.

   Format: {day, runs:{modell:{HH:{spot:{ws:[], wd:[], wg:[]}}}}, fehlt:{"modell|HH":{n, grund}}, updated}
   ws, wg in kn (0.1), wd in Grad; Index i = Modellstart + i Stunden, 0 bis STUNDEN-1. */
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

const pad = n => String(n).padStart(2, "0");
const isoDay = t => new Date(t).toISOString().slice(0, 10);
const r1 = v => v==null ? null : Math.round(v*10)/10;
const ri = v => v==null ? null : Math.round(v);

/* alle Läufe (Modell, Tag, Stunde), die bis jetzt reif sind, jüngste zuerst */
function faellig(von, jetzt){
  const out = [];
  for(let t = Date.parse(von+"T00:00:00Z"); t <= jetzt; t += 3600e3){
    const h = new Date(t).getUTCHours();
    MODELLE.forEach(m=>{ if(h % m.step===0 && t + REIF_H*3600e3 <= jetzt) out.push({m:m.id, day:isoDay(t), hh:pad(h), t}); });
  }
  return out.sort((a,b)=>b.t-a.t);
}

function url(m, day, hh){
  const S = C.SPOTS;
  return URL0 + `?latitude=${S.map(s=>s.lat).join(",")}&longitude=${S.map(s=>s.lon).join(",")}&run=${day}T${hh}:00`
    + `&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m&models=${m}&wind_speed_unit=kn&timezone=GMT`
    + `&forecast_hours=${STUNDEN}&cell_selection=sea`;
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

async function hole(m, day, hh){
  const res = await fetch(url(m, day, hh), {signal:AbortSignal.timeout(25000)});
  let j = null; try{ j = await res.json(); }catch(e){ throw new Error(`HTTP ${res.status}`); }
  return verdichte(j, day, hh);
}

const leer = day => ({day, runs:{}, fehlt:{}});
const hat = (f, m, hh) => !!(f && f.runs[m] && f.runs[m][hh]);
const aufgegeben = (f, m, hh) => !!(f && f.fehlt[m+"|"+hh] && f.fehlt[m+"|"+hh].n >= VERSUCHE);

/* holt fehlende Läufe; files: Tag → Datei (wird verändert). Rückgabe: Liste der veränderten Tage */
async function sammle(files, {von, jetzt, max, budgetS, log, parallel, zwischendurch}){
  const ende = Date.now() + budgetS*1000, todo = faellig(von, jetzt).filter(x=>!hat(files[x.day], x.m, x.hh) && !aufgegeben(files[x.day], x.m, x.hh));
  const neu = new Set(); let n = 0, ok = 0, i = 0, gesperrt = false;
  const eins = async x => {
    const f = files[x.day] || (files[x.day] = leer(x.day));
    try{
      const o = await hole(x.m, x.day, x.hh);
      (f.runs[x.m] || (f.runs[x.m] = {}))[x.hh] = o; delete f.fehlt[x.m+"|"+x.hh]; ok++;
    }catch(e){
      const grund = String(e.message||e).slice(0, 120), k = x.m+"|"+x.hh, a = f.fehlt[k] || {n:0};
      /* Tageslimit von Open-Meteo: sofort aufhören, nichts als Versuch zählen */
      if(/limit/i.test(grund)){ gesperrt = true; return; }
      /* nur «nicht verfügbar» zählt als Versuch; Netzfehler werden beim nächsten Mal einfach wiederholt */
      f.fehlt[k] = {n:a.n + (/not available/i.test(grund) ? 1 : 0), grund};
    }
    neu.add(x.day);
    if(zwischendurch && n % 100===0) zwischendurch([...neu]);
  };
  /* parallel > 1 nur lokal; die Action holt einzeln, um Open-Meteo zu schonen */
  const arbeiter = async () => { while(!gesperrt && i < todo.length && n < max && Date.now() <= ende){ const x = todo[i++]; n++; await eins(x); } };
  await Promise.all(Array.from({length:parallel||1}, arbeiter));
  log(`Modellläufe: ${ok} von ${n} geholt, ${Math.max(0, todo.length-ok)} noch offen${gesperrt ? "; Tageslimit von Open-Meteo erreicht, Rest beim nächsten Lauf" : ""}.`);
  return [...neu].sort();
}

/* Datei sortiert ausgeben: gleicher Inhalt ergibt gleichen Blob */
function serialisiere(f){
  const runs = {};
  Object.keys(f.runs).sort().forEach(m=>{ runs[m] = {}; Object.keys(f.runs[m]).sort().forEach(h=>{ runs[m][h] = f.runs[m][h]; }); });
  const fehlt = {}; Object.keys(f.fehlt).sort().forEach(k=>{ fehlt[k] = f.fehlt[k]; });
  return JSON.stringify({day:f.day, runs, fehlt, updated:new Date().toISOString()})+"\n";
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
  const tage = await sammle(files, {von:START, jetzt:Date.now(), max:+(process.env.LAEUFE_MAX||30), budgetS:+(process.env.LAEUFE_S||100), log:console.log});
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
  schreibe(await sammle(files, {von, jetzt:Date.now(), max, budgetS:1e6, log:console.log, parallel:4, zwischendurch:schreibe}));
}

if(require.main===module){
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i>0 ? process.argv[i+1] : d; };
  const dir = arg("--ordner", null);
  (dir ? lokal(path.resolve(dir), arg("--von", START), +arg("--max", 5000)) : action())
    .catch(e=>{ console.log("Modellläufe: Fehler, bisheriges Archiv bleibt — "+(e.message||e)); });
}
module.exports = {MODELLE, START, STUNDEN, faellig, verdichte, serialisiere, url};
