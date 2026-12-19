/* Joran — Oberfläche «push». Push für den Besitzer: Stand aus users/simon.json zeigen, Einstellungen mit Token dorthin speichern, Testlauf starten. Einziger Ort mit Zugriff auf die GitHub-API.
   Klassisches Skript: teilt sich die Namen mit den anderen Dateien unter app/. Reihenfolge in index.html:
   basis, see, live, einstellungen, push, windbild, start. Aufbau und Regeln: ARCHITEKTUR.md */
"use strict";
/* Eine Datei, ein Empfänger. Die GitHub Action (push/check.cjs) liest users/simon.json und schickt an das ntfy-Thema
   aus dem Secret NTFY_TOPICS. Lesen geht ohne Token (GitHub Pages), Speichern und Testlauf brauchen ihn. */
const ME = "simon";
let MINE = undefined;
const same = (a,b) => JSON.stringify(C.pushCfg(C.sanitizeCfg(a)))===JSON.stringify(C.pushCfg(C.sanitizeCfg(b)));
function b64(str){ const b = new TextEncoder().encode(str); let s = ""; b.forEach(x=>s+=String.fromCharCode(x)); return btoa(s); }
function unb64(s){ const bin = atob(s.replace(/\n/g,"")); return new TextDecoder().decode(Uint8Array.from(bin, c=>c.charCodeAt(0))); }
/* missingOk: 404 heisst «Datei fehlt noch» und gibt null zurück (Lesen, sha vor dem Speichern). Sonst ist 404 ein Fehler:
   GitHub antwortet mit 404 auch bei falschem Besitzer oder Repo und bei fehlenden Token-Rechten. Vor v64 kam auch dann
   null zurück, und Speichern und Testlauf meldeten Erfolg, obwohl nichts passiert war (Code-Review 17.12.2026, Nr. 1). */
async function gh(path, opt, missingOk){
  const g = loadG();
  const r = await fetch(`https://api.github.com/repos/${g.owner}/${g.repo}/${path}`, Object.assign({headers:{
    "Authorization":"Bearer "+g.token, "Accept":"application/vnd.github+json", "X-GitHub-Api-Version":"2022-11-28"}}, opt||{}));
  if(r.status===404 && missingOk) return null;
  if(r.status===404) throw new Error("HTTP 404: Besitzer, Repository und Token-Rechte prüfen");
  if(!r.ok){ let m = "HTTP "+r.status; try{ const j = await r.json(); if(j.message) m += ": "+j.message; }catch(e){} throw new Error(m); }
  return r.status===204 ? {} : r.json();
}
async function readMine(){
  const g = loadG();
  try{
    if(g.token){ const j = await gh("contents/users/"+ME+".json", null, true); MINE = j ? {cfg:JSON.parse(unb64(j.content))} : null; }
    else { const r = await fetch(`users/${ME}.json?${Date.now()}`); MINE = r.ok ? {cfg:await r.json()} : null; }
  }catch(e){ MINE = null; PUSHMSG = "Push-Stand nicht lesbar: "+e.message; }
  renderPush();
}
function myCode(pushOn){ const c = C.pushCfg(S); c.push = pushOn; return c; }
async function sendMine(pushOn){
  if(!loadG().token){ PUSHMSG = "Zum Speichern unten den Token eintragen."; renderPush(); return; }
  PUSHMSG = "Übertrage …"; renderPush();
  try{
    const cur = await gh("contents/users/"+ME+".json", null, true);
    const body = {message:"Joran: Einstellungen "+ME, content:b64(JSON.stringify(C.pushCfg(C.sanitizeCfg(myCode(pushOn))), null, 1)+"\n")};
    if(cur) body.sha = cur.sha;
    await gh("contents/users/"+ME+".json", {method:"PUT", body:JSON.stringify(body)});
    MINE = {cfg:myCode(pushOn)}; PUSHMSG = `Gespeichert, ${hhmm(new Date())}.`;
  }catch(e){ PUSHMSG = "Übertragen fehlgeschlagen: "+e.message; }
  renderPush();
}
async function testPush(){
  PUSHMSG = "Starte Testlauf …"; renderPush();
  try{
    await gh("actions/workflows/joran-push.yml/dispatches", {method:"POST", body:JSON.stringify({ref:"main", inputs:{test:true, user:ME}})});
    PUSHMSG = "Testlauf gestartet. Die Nachricht kommt in 1–2 Minuten.";
  }catch(e){ PUSHMSG = "Testlauf nicht gestartet: "+e.message; }
  renderPush();
}
function renderPush(){
  const el = $("#pushOut"); if(!el) return;
  const g = loadG();
  const rc = MINE && MINE.cfg ? (()=>{ try{ return C.sanitizeCfg(MINE.cfg); }catch(e){ return null; } })() : null;
  const on = rc ? rc.push : false;
  let h = `<div class="sw" style="margin-top:10px"><input type="checkbox" id="pushSw" ${on?"checked":""} aria-label="Push ein oder aus"${g.token?"":" disabled"}>
    <div class="t"><b>${on?"Push ist eingeschaltet":"Push ist ausgeschaltet"}</b>
    <small>${rc?`Gespeichert: Schwelle ${rc.T} kn, ${WINS[rc.win][2]}`:MINE===null?"Noch nichts gespeichert":"Wird geladen …"}</small></div></div>`;
  h += `<div class="chips" style="margin-top:10px">
    <button class="chip" id="pF" aria-pressed="${!!S.pushForecast}">Prognose-Push</button>
    <button class="chip" id="pL" aria-pressed="${!!S.pushLive}">Mess-Push (Upwind)</button></div>`;
  if(rc && !same(rc, myCode(rc.push)))
    h += `<div class="note">Die Einstellungen in der App weichen vom gespeicherten Push ab.${g.token?` <button class="btn2" id="pSync" style="margin-top:6px">Einstellungen für Push speichern</button>`:""}</div>`;
  if(PUSHMSG) h += `<div class="note">${esc(PUSHMSG)}</div>`;
  if(!g.token) h += `<p style="font-size:.85rem">Ohne Token zeigt die App nur den gespeicherten Stand. Zum Ändern den Token eintragen.</p>`;
  h += `<details${g.token?"":" open"}><summary>GitHub-Verbindung</summary><div class="fld" style="margin-top:10px">
      <input type="text" id="gOwner" value="${esc(g.owner)}" aria-label="GitHub-Besitzer des Repos" placeholder="GitHub-Besitzer">
      <input type="text" id="gRepo" value="${esc(g.repo)}" aria-label="Repository" placeholder="Repository">
      <input type="password" id="gTok" value="${esc(g.token)}" aria-label="Token" placeholder="Fine-grained Token (Contents und Actions: Read and write)" autocomplete="off">
      <div class="chips"><button class="btn2" id="gSave">Verbinden</button>${g.token?`<button class="btn2" id="gTest">Testlauf</button><button class="btn2" id="gDel">Token löschen</button>`:""}</div>
    </div></details>`;
  el.innerHTML = h;

  const sw = $("#pushSw"); if(sw) sw.addEventListener("change", e=>sendMine(e.target.checked));
  $("#pF").addEventListener("click", ()=>{ S.pushForecast = !S.pushForecast; saveS(); renderPush(); });
  $("#pL").addEventListener("click", ()=>{ S.pushLive = !S.pushLive; saveS(); renderPush(); });
  const ps = $("#pSync"); if(ps) ps.addEventListener("click", ()=>sendMine(rc ? rc.push : true));
  $("#gSave").addEventListener("click", ()=>{ saveG(Object.assign(loadG(), {owner:$("#gOwner").value.trim(), repo:$("#gRepo").value.trim(), token:$("#gTok").value.trim()})); PUSHMSG = ""; readMine(); });
  const gt = $("#gTest"); if(gt) gt.addEventListener("click", testPush);
  const gd = $("#gDel"); if(gd) gd.addEventListener("click", ()=>{ const x = loadG(); x.token = ""; saveG(x); PUSHMSG = "Token gelöscht."; readMine(); });
}
