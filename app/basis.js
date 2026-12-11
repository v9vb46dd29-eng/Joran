/* Joran — Oberfläche «basis». Grundlage der Oberfläche: Kurzformen aus dem Rechenkern, kleine Helfer, Speicher im Browser (Einstellungen, GitHub-Angaben), Gesamt-Rendern.
   Klassisches Skript: teilt sich die Namen mit den anderen Dateien unter app/. Reihenfolge in index.html:
   basis, see, live, einstellungen, push, windbild, start. Aufbau und Regeln: ARCHITEKTUR.md */
"use strict";
const C = window.JoranCore;
const {SPOTS, MODELS, DIRS, WINS, LEVELS, UPWIND, REGEL_E, DEF} = C;
const {r0, r1, card, dirOf, dirOn, over, spotName, hhmm, localDay, dayLabel, summarize, evalHours, clsOf} = C;

const S_KEY = "joran.settings.v2", G_KEY = "joran.github.v1";
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const localHourNow = () => C.localHour();
const shortDay = (k, day) => k===0?"Heute":k===1?"Morgen":dayLabel(day,{weekday:"short",day:"numeric"});
function arrow(dir){
  if(dir==null) return "";
  return `<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true" style="transform:rotate(${dir+180}deg)"><path d="M8 1 L12.5 14 L8 11 L3.5 14 Z"/></svg>`;
}
const winTxt = w => w ? `${w.from}–${w.to} Uhr` : "";

/* ================= Speicher ================= */
/* Einstellbar sind seit v49 nur Schwelle und Zeitfenster. Alles andere hat den Startwert wie im Push: Faktor 1,
   Startwerte der Stationen, alle Windrichtungen, alle drei Spots, mindestens 1 Stunde */
function loadS(){ let s; try{ s = C.merge(JSON.parse(localStorage.getItem(S_KEY))); }catch(e){ s = C.merge(null); }
  const d = C.merge(null);
  return Object.assign(s, {k:1, kDir:{}, st:{}, dirs:d.dirs, spots:d.spots, minH:d.minH}); }
function saveS(){ try{ localStorage.setItem(S_KEY, JSON.stringify(S)); }catch(e){} }
function repoFromURL(){
  const h = location.hostname, p = location.pathname.split("/").filter(Boolean);
  return h.endsWith(".github.io") ? {owner:h.replace(".github.io",""), repo:p[0]||""} : {owner:"v9vb46dd29-eng", repo:"Joran"};
}
function loadG(){ const d = Object.assign(repoFromURL(), {token:""}); try{ return Object.assign(d, JSON.parse(localStorage.getItem(G_KEY))||{}); }catch(e){ return d; } }
function saveG(g){ try{ localStorage.setItem(G_KEY, JSON.stringify(g)); }catch(e){} }

let S = loadS();
let D = null, SEL = null, LK = null, LKERR = "";
let LERN = null, LERN_AT = 0;   /* Lernstand der Kurzfristprognose (Branch live, lernen/kurzfrist.json) */
let PUSHMSG = "";

/* ================= Rendern: gesamt ================= */
function renderAll(){
  $("#thrNum").innerHTML = `${S.T}<span>kn</span>`;
  $("#thr").value = S.T;
  renderSettings();
  renderPush();
  renderLake();
  if(D) renderLive();
}
