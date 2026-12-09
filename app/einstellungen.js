/* Joran — Oberfläche «einstellungen». Einstellungsblatt: Schwelle und Zeitfenster.
   Klassisches Skript: teilt sich die Namen mit den anderen Dateien unter app/. Reihenfolge in index.html:
   basis, see, live, einstellungen, push, windbild, start. Aufbau und Regeln: ARCHITEKTUR.md */
"use strict";
function chipGroup(el, items, isOn, onClick){
  el.innerHTML = items.map(it=>`<button class="chip" aria-pressed="${isOn(it)}" data-v="${esc(it.v)}">${esc(it.t)}</button>`).join("");
  el.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{ onClick(b.dataset.v); saveS(); renderAll(); }));
}
function renderSettings(){
  chipGroup($("#setWin"), Object.keys(WINS).map(k=>({v:k,t:WINS[k][2]})), it=>S.win===it.v, v=>{ S.win=v; });
}
