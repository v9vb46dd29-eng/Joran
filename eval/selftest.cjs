#!/usr/bin/env node
/* Joran — Selbsttest des Messskripts und des Modells v2 mit synthetischen Daten (ohne Netz, ohne Archiv).
   Aufruf: node eval/selftest.cjs
   1. Modell nicht aktiv: upwindNow und isTrusted verhalten sich wie in der Baseline (falls sie per Git erreichbar ist).
   2. Synthetische Lage: An Windtagen misst Cressier aus West die Hälfte des Seewinds, eine Stunde früher. fitModel muss den höchsten
      Faktor finden, der bei allen Schwellen des Rasters noch alle Abende erkennt, die Messung Recall 1 und FPR 0 ergeben; ein zu hoher Startwert verpasst die Abende. */
"use strict";
const path = require("path"), os = require("os"), fs = require("fs"), {execFileSync} = require("child_process");
const ROOT = path.join(__dirname, "..");
const C = require(path.join(ROOT, "core.js")), M = require("./measure.cjs");
let fail = 0;
const ok = (name, cond, info) => { console.log(`${cond ? "ok  " : "FEHL"} ${name}${info ? " — "+info : ""}`); if(!cond) fail++; };

/* ---------- synthetische Daten ---------- */
const St = C.merge({T:12, win:"abend", minH:1});
const days = []; for(let i=1; i<=20; i++) days.push(`2026-06-${String(i).padStart(2,"0")}`);
const windy = new Set(days.filter((d,i)=>i%4===1));                     /* 5 Windtage */
const lake = {}, S = {crm:[], cha:[]};
let seed = 7; const rnd = () => (seed = (seed*16807)%2147483647)/2147483647;
days.forEach(d=>{
  const t0 = Date.parse(d+"T00:00:00Z"), o = {day:d, st:{vin:{rows:[]}, ips:{rows:[]}}};
  for(let m=10*60; m<=20*60; m+=10){                                     /* 12–22 Uhr MESZ */
    const t = new Date(t0+m*60000), hrL = m/60+2;
    const w = windy.has(d) && hrL>=16.5 && hrL<=19.5 ? 18 : 3+rnd();     /* See: 18 kn von 16:30 bis 19:30 */
    const u = windy.has(d) && hrL>=15.5 && hrL<=19.5 ? 9+rnd()*0.4 : 2+rnd();   /* Cressier: 9 kn West ab 15:30 */
    o.st.ips.rows.push({t:t.toISOString(), mean:w, dir:250, gust:w+3});
    o.st.vin.rows.push({t:t.toISOString(), mean:w*0.5, dir:250, gust:w});
    S.crm.push({t, mean:u, dir:250, gust:u+2, temp:20, qff:1015});
    S.cha.push({t, mean:5, dir:180, gust:7, temp:10, qff:1015});
  }
  lake[d] = o;
});

/* ---------- 1. Modell nicht aktiv = Baseline ---------- */
let B = null;
for(const ref of ["origin/baseline-2026-11-10", "baseline-2026-11-10"]){
  try{ B = M.coreAt(ref); break; }catch(e){}
}
if(B){
  let diff = 0, n = 0;
  C.UPWIND.forEach(up=>{ const ub = B.UPWIND.find(x=>x.abk===up.abk); if(!ub) return;
    for(let i=5; i<S.crm.length; i+=3){ const rows = S.crm.slice(i-5, i+1).map(r=>Object.assign({}, r, {dir:(r.dir+i*7)%360, mean:r.mean*(1+i%5)}));
      const a = C.upwindNow(rows, up, St, null), b = B.upwindNow(rows, ub, St, null); n++;
      if(a.ok!==b.ok || a.ts!==b.ts || C.isTrusted({up, u:a})!==B.isTrusted({up:ub, u:b})) diff++; } });
  ok("Modell nicht aktiv: Signale wie Baseline", diff===0, `${n} Vergleiche, ${diff} Abweichungen`);
} else console.log("—    Baseline per Git nicht erreichbar, Vergleich übersprungen");
ok("MODEL.active ist false (App rechnet wie bisher)", C.MODEL.active===false);

/* ---------- 2. fitModel und Messung ---------- */
const Mo = C.fitModel({days, lake, S, St});
const e = Mo.f.crm && Mo.f.crm.w;
ok("fitModel findet Cressier/West", !!e, e ? JSON.stringify(e) : "kein Eintrag");
/* Station misst 9 kn, höchste Schwelle im Raster 14 kn: 9/14 = 0.64, davon 90 % Sicherheit */
ok("Faktor rund 0.6 und verlässlich", !!e && e.f>=0.5 && e.f<=0.65 && e.rel===1 && e.rec===1 && e.fpr===0);
ok("Schwelle folgt T", !!e && C.stTs(C.UPWIND[0], Object.assign({}, St, {T:20, model:Mo}), "w")===Math.round(20*e.f));
const T = M.buildTruth(lake, days, St, null, S);
ok("Wahrheit: 5 foilbare, 15 ruhige Abende", Object.values(T.see).filter(x=>x.v==="y").length===5 && Object.values(T.see).filter(x=>x.v==="n").length===15);
ok("Wahrheit je Seestation: Ipsach 5, Vingelz 0", Object.values(T.st.ips).filter(x=>x.v==="y").length===5 && Object.values(T.st.vin).filter(x=>x.v==="y").length===0);
const base = M.score(C, S, St, T, days, null), neu = M.score(C, S, St, T, days, () => Mo);
ok("Startwert (10 kn) verpasst die Abende", base.lake.see.rec===0 && base.lake.see.fpr===0, `Recall ${base.lake.see.rec}`);
ok("Modell v2 erkennt alle, ohne Fehlalarm", neu.lake.see.rec===1 && neu.lake.see.fpr===0 && neu.lake.ips.rec===1, `Recall ${neu.lake.see.rec}, FPR ${neu.lake.see.fpr}`);
ok("Vorlaufzeit rund 30–60 min", neu.lake.see.lead>=20 && neu.lake.see.lead<=70, `${Math.round(neu.lake.see.lead)} min`);
ok("Zelle Cressier/West: Recall 1", neu.up.crm.cells.w.rec===1 && neu.up.crm.cells.w.ev===5);
/* ---------- 3. Kopplung der Schichten (H3) ---------- */
{
  const now = new Date("2026-06-10T15:00:00Z"), mk = (mean, dir, temp) => [20,10,0].map(m=>({t:new Date(now-m*60000), mean, dir, gust:mean+3, temp, qff:1015}));
  const st = (tCha, tCrm) => ({cha:{rows:mk(20, 320, tCha)}, crm:{rows:mk(2, 90, tCrm)}});
  const Sm = Object.assign({}, St, {model:C.fitModel({days:[], lake:{}, S:{}, St}, {fest:true})});
  const sig = (stn, S2) => C.nowcast(stn, S2, now, null).sig.some(x=>x.up.abk==="cha");
  ok("Kopplung: durchmischt (8.6 K/km) → Chasseral-Signal zählt", sig(st(8, 18), Sm));
  ok("Kopplung: stabil (1.7 K/km) → Chasseral-Signal gesperrt", !sig(st(16, 18), Sm));
  ok("Kopplung: Temperatur fehlt → Signal zählt", sig(st(null, 18), Sm));
  ok("Kopplung: Modell nicht aktiv → Signal zählt wie bisher", sig(st(16, 18), St));
}
/* ---------- 4. Archiv, Höhenwind (H4) und Prognose-Stufe ---------- */
{
  const page = `<b>11.11.2026 (CET) 10:39</b> Wind-10min-Ø: 8.3km/h (4.5kn, 2Bf) SW Wind-10min-Max: 10.4km/h (5.6kn, 2Bf) SW Gust-Factor (GF): 1.6 / Richtungstreue: 98&#037; Wassertemperatur: 11.0&deg;C`;
  const r = C.parseMeteobase(page);
  ok("Seemessung: Richtungstreue wird gelesen (auch als &#037;)", r.steady===98 && r.mean===4.5, `steady ${r.steady}`);
  ok("Seemessung: Richtungstreue mit %-Zeichen", C.parseMeteobase(page.replace("&#037;", "%")).steady===98);
  const time = [], w = [], d = [], t8 = [], t2 = [];
  for(let h=0; h<24; h++){ time.push(`2026-06-10T${String(h).padStart(2,"0")}:00`); w.push(20); d.push(250); t8.push(10); t2.push(18); }
  const H = {time, wind_speed_850hPa:w, wind_direction_850hPa:d, temperature_850hPa:t8, temperature_2m:t2};
  const hd = C.hoeheDay(H, "2026-06-10", St), Sm = Object.assign({}, St, {model:{hoehe:C.MODEL.hoehe}});
  ok("Höhenwind: Tagesmittel, Richtung und Kopplung", !!hd && Math.round(hd.v)===20 && Math.round(hd.d)===250 && hd.coupled===true, hd ? `${hd.v} kn, ${hd.lapse.toFixed(1)} K/km` : "null");
  ok("H4 nicht aktiv: Prognose zählt immer", C.hoeheOk(Object.assign({}, hd, {coupled:false}), St)===true);
  ok("H4 aktiv: durchmischt und stark genug zählt, stabil oder zu schwach nicht",
    C.hoeheOk(hd, Sm) && !C.hoeheOk(Object.assign({}, hd, {coupled:false}), Sm) && !C.hoeheOk(Object.assign({}, hd, {v:10}), Sm));
  ok("H4: fehlende Höhendaten sperren nichts", C.hoeheOk(null, Sm)===true);
  const part = C.hoeheDay({time, wind_speed_850hPa:w}, "2026-06-10", St);
  ok("Höhenwind: fehlende Felder brechen nichts", !!part && part.d===null && part.coupled===null && C.hoeheOk(part, Sm)===true);
  ok("Prognose-Stufe ohne Archivprognosen: nicht gemessen", M.forecastStage(C, St, T, days, null)===null);
}
/* ---------- 5. H3/H4 je Block bestimmen, Lieferverzug, Sturmsperre, Markierungen ---------- */
{
  ok("fitModel fest: hinterlegte Werte für Kopplung und Höhenwind", (m=>m.kopplung.min===C.MODEL.kopplung.min && m.hoehe.f===C.MODEL.hoehe.f)(C.fitModel({days, lake, S, St}, {fest:true})));
  ok("Kopplung ohne Kammsignal an foilbaren Abenden: keine Grenze", Mo.kopplung===null);
  /* Chasseral meldet an Windtagen ab 15 Uhr 20 kn aus 320°; Temperaturabnahme zu Cressier (20 °C, 1163 m tiefer) wählbar */
  const withCha = lp => Object.assign({}, S, {cha:S.crm.map(r=>{ const d = r.t.toISOString().slice(0,10), hrL = r.t.getUTCHours()+2+r.t.getUTCMinutes()/60;
    return {t:r.t, mean:windy.has(d) && hrL>=15 ? 20 : 4, dir:320, gust:25, temp:20-lp*1.163, qff:1015}; })});
  const k3 = C.fitModel({days, lake, S:withCha(3), St}).kopplung, k8 = C.fitModel({days, lake, S:withCha(8), St}).kopplung;
  ok("Kopplung je Block: 90 % der tiefsten Abnahme bei einem Treffer (3 K/km → 2.7)", !!k3 && k3.min===2.7 && k3.days===5, JSON.stringify(k3));
  ok("Kopplung je Block: nie über der hinterlegten Grenze", !!k8 && k8.min===C.MODEL.kopplung.max, JSON.stringify(k8));
  ok("Kopplung je Block: zu wenige Abende → keine Grenze", C.fitModel({days:days.slice(0,3), lake, S:withCha(8), St}).kopplung===null);
  /* Höhenwind 20 kn an allen Tagen, durchmischt; foilbar bei 10, 12 und 14 kn → kleinstes Verhältnis 20/14, davon 90 % */
  const time = [], w = [], t8 = [], t2 = [];
  days.forEach(d=>{ for(let h=0; h<24; h++){ time.push(`${d}T${String(h).padStart(2,"0")}:00`); w.push(20); t8.push(10); t2.push(18); } });
  const H = {time, wind_speed_850hPa:w, wind_direction_850hPa:w.map(()=>250), temperature_850hPa:t8, temperature_2m:t2};
  const h4 = C.fitModel({days, lake, S, St, hoehe:H}).hoehe;
  ok("Höhenwind je Block: Faktor aus dem schwächsten Abend (20/14 × 0.9 → 1.25)", !!h4 && h4.f===1.25 && h4.days===5, JSON.stringify(h4));
  const first = [...windy][0], Hs = Object.assign({}, H, {temperature_2m:t2.map((v,i)=>time[i].slice(0,10)===first ? 11 : v)});
  ok("Höhenwind je Block: foilbarer Abend bei stabiler Schichtung → keine Regel", C.fitModel({days, lake, S, St, hoehe:Hs}).hoehe===null);
  ok("Höhenwind je Block: zu wenige Abende → keine Regel", C.fitModel({days:days.slice(0,8), lake, S, St, hoehe:H}).hoehe===null);
  ok("Höhenwind ohne Höhendaten: hinterlegter Wert", C.fitModel({days, lake, S, St}).hoehe.f===C.MODEL.hoehe.f);
  /* Lieferverzug: dieselben Werte kommen später an, der Push verschiebt sich um den Verzug */
  const Sm = Object.assign({}, St, {model:Mo}), r0 = M.replay(C, S, Sm, first), r30 = M.replay(C, S, Sm, first, {verzug:30});
  ok("Lieferverzug 30 min: Push 30 min später", !!r0.push && !!r30.push && r30.push-r0.push===30*60000, r0.push && r30.push ? `${C.hhmm(r0.push)} → ${C.hhmm(r30.push)}` : "kein Push");
  /* Sturmsperre: Böen am See über der Grenze halten den Push zurück */
  const storm = {st:{vin:{rows:[]}, ips:{rows:lake[first].st.ips.rows.map(r=>Object.assign({}, r, {gust:St.maxGust+10}))}}};
  const rs = M.replay(C, S, Sm, first, {lake:storm}), rl = M.replay(C, S, Sm, first, {lake:lake[first]});
  ok("Sturmsperre vom See: kein Push, Sperre ausgewiesen", !rs.push && !!rs.held && !!rs.storm, rs.held ? "gesperrt ab "+C.hhmm(rs.held) : "keine Sperre");
  ok("Seemessung ohne Sturm: Push unverändert", !!rl.push && +rl.push===+r0.push && !rl.held);
  ok("lakeStorm rechnet mit dem übergebenen Zeitpunkt", C.lakeStorm(storm, St, new Date(storm.st.ips.rows[20].t)).length===1 && C.lakeStorm(storm, St, new Date("2030-01-01")).length===0);
  const mk = M.checkMarks({"2026-06-01":"y", "2026-06-02":"x", "tl:2026-06-01":1, "sys:2026-06-01":"joran", "sys:2026-06-02":"quer", "notiz":"hallo", "2026-06-03":"k"});
  ok("Markierungen: gültige übernommen, ungültige gemeldet", mk.n.y===1 && mk.n.k===1 && mk.n.tl===1 && mk.n.sys===1 && mk.bad.length===3 && !("2026-06-02" in mk.marks), mk.bad.join(" | "));
}
const F = M.folds(days);
ok("Kreuzvalidierung: Blöcke zeitlich nach dem Trainingsteil", F.length===3 && F.every(f=>f.train[f.train.length-1] < f.test[0]));
const R = M.measureAll({per:lake, S, marks:{"2026-06-01":"y"}, St, ctl:14, cores:{basis:{K:C}, neu:{K:C}}, split:{devBis:"2026-06-16", holdoutBis:"2026-06-20"}, teil:"dev"});
ok("Markierung überstimmt und wird ausgewiesen", R.main.neu.truth.dev.length===1 && R.main.neu.truth.see["2026-06-01"].v==="y");
ok("Holdout bleibt im Entwicklungslauf ungelesen", !Object.keys(R.main.neu.truth.see).some(d=>d>"2026-06-16"));
ok("Zu wenige Ereignistage → vorläufig", /VORLÄUFIG/.test(R.verdict));

/* Weitere Seestationen (v47): Erlach als Upwind-Station aus der Seemessreihe, ungeprüft; Wahrheit nur aus Vingelz und Ipsach */
{
  const t0 = Date.parse("2026-06-10T15:00:00Z"), now = new Date(t0+30*60000);
  const row = (k, kn, dir) => ({t:new Date(t0+k*600000).toISOString(), mean:kn, dir, gust:kn+4, air:18});
  const lkX = {st:{vin:{rows:[row(0,3,200)]}, ips:{rows:[row(0,3,200)]}, erl:{rows:[row(0,14,240), row(1,15,245), row(2,16,250), row(3,16,250)]}}};
  const StX = Object.assign(C.clone(C.DEF), {T:14});
  const nc = C.nowcast({}, StX, now, lkX), e = nc.sig.find(x=>x.up.abk==="erl");
  ok("Erlach: West-Signal aus der Seemessreihe", !!e && e.u.sys && e.u.sys.id==="w", e ? `${Math.round(e.u.mean30)} kn, Schwelle ${e.u.ts} kn` : "kein Signal");
  ok("Erlach: ungeprüft, löst keinen Push aus", !!e && !nc.trusted.includes(e));
  const lkH = {st:{vin:{rows:[row(2,8,240), row(3,8,240)]}, ips:{rows:[row(2,14,235), row(3,14,235)]}, erl:lkX.st.erl}};
  const ncH = C.nowcast({}, StX, now, lkH);
  ok("Erlach-Signal bei West löst keinen Hinweis «Joran-Lage» aus (extraSys)", ncH.sig.some(x=>x.up.abk==="erl") && C.lageHint(ncH, C.lakeNow(lkH, StX, now, ncH.upSys))==="");
  ok("Seestation wird im Nachspielen aus stations gelesen", C.nowcast({erl:{rows:[]}}, StX, now, lkX).sig.every(x=>x.up.abk!=="erl"));
  const lkW = {st:{erl:{rows:Array.from({length:30}, (_,k)=>({t:new Date(Date.parse("2026-06-10T14:00:00Z")+k*600000).toISOString(), mean:20, dir:240}))}}};
  ok("Wahrheit: weitere Seestationen zählen nicht", !C.lakeDay(lkW, "2026-06-10", Object.assign(C.clone(C.DEF), {T:14})).ev);
  const A = require(path.join(ROOT, "push", "archive.cjs"));
  const md = A.mergeDay(null, lkX, "2026-06-10");
  ok("Archiv: Tagesdatei führt alle Seestationen", C.LAKE_ALL.every(L=>md.st[L.id]) && md.st.erl.rows.length===4 && md.st.bhf.rows.length===0);
  const html = `<p class="lead">29.11.2026 (CET) 22:53 :: 434müM</p><div>Wind-10min-Ø: 4.7km/h (2.5kn, 1Bf) SSW</div><div>Wind-10min-Max: 6.8km/h (3.7kn, 1Bf) SW</div><div>Gust-Factor (GF): 2.3 / Richtungstreue: 91%</div>`;
  const pm = C.parseMeteobase(html);
  const fehler = h => { try{ C.parseMeteobase(h); return ""; }catch(e){ return e.message; } };
  ok("meteoBase ohne Wind (Nidau Strandbad) oder leer (Wingreis): Fehler statt Wert", fehler(`<p class="lead">29.11.2026 (CET) 23:14 :: 435müM</p>ouups.... wind data currently missing`)==="kein Windwert" && fehler(`<h1>Wingreis</h1><p class="lead"></p>`)==="kein Zeitstempel");
  ok("meteoBase ohne Temperaturen (Erlach): Wind gelesen", pm.mean===2.5 && pm.dir===202.5 && pm.gust===3.7 && pm.air===null && pm.t==="2026-11-29T21:53:00.000Z");
}

/* Name des Signals (v51) und «Noch kein Wind» trotz Upwind-Signal (v52): Ein Signal ist ein Hinweis, keine Ankündigung */
{
  const at = hm => new Date(`2026-12-11T${hm}:00+01:00`);
  const sys = C.DIRS.find(y=>y.id==="joran");
  const cha = (since, eOk) => ({eOk:!!eOk, e:{since:at("07:30")}, front:[], sig:[{}], trusted:[{up:{name:"Chasseral", abk:"cha"}, u:{since, sys}}]});
  const ruhig = [{fresh:true, ok:false, L:{id:"vin", name:"Vingelz"}, last:{mean:3, dir:60}}];
  ok("nochKeinWind: Upwind-Signal hält «Noch kein Wind» nicht auf", (r=>!!r && r.length===1 && r[0]===ruhig[0])(C.nochKeinWind(cha(at("07:00")), ruhig, C.merge({T:12}))));
  ok("nochKeinWind: Sturm geht vor", C.nochKeinWind(Object.assign(cha(at("07:00")), {front:[{}]}), ruhig, C.merge({T:12}))===null);
  const s0 = cha(at("07:00")).trusted[0];
  ok("sysName: Nordwest auf dem Chasseral ohne Regel E heisst «Nordwest auf dem Kamm»", C.sysName(s0, {eOk:false})==="Nordwest auf dem Kamm");
  ok("sysName: mit Regel E heisst es Joran", C.sysName(s0, {eOk:true})==="Joran");
  ok("sysName: andere Station ohne Regel E heisst «Nordwest», ohne System leer", C.sysName({up:{abk:"crm"}, u:{sys}}, {eOk:false})==="Nordwest" && sys.name==="Nordwest" && C.sysName({up:{abk:"cha"}, u:{}}, {eOk:false})==="");
  ok("sysName: West bleibt West", C.sysName({up:{abk:"pay"}, u:{sys:C.DIRS.find(y=>y.id==="w")}}, {eOk:true})==="West/SW");
}

/* Modellläufe sichern (push/laeufe.cjs): Antwort prüfen, fällige Läufe, sortierte Ausgabe */
{
  const LF = require("../push/laeufe.cjs");
  const spot = (t0, n) => ({hourly:{time:Array.from({length:n}, (_, i)=>`2026-11-15T${String(6+i).padStart(2,"0")}:00`),
    wind_speed_10m:Array.from({length:n}, ()=>10.04), wind_direction_10m:Array.from({length:n}, ()=>225.4), wind_gusts_10m:Array.from({length:n}, ()=>15)}});
  const gut = [0,1,2].map(()=>spot("06", LF.STUNDEN));
  const v = LF.verdichte(gut, "2026-11-15", "06");
  ok("Läufe: Antwort wird verdichtet (kn auf 0.1, Grad ganz)", v.vin && v.vin.ws[0]===10 && v.vin.wd[0]===225 && v.mit && v.mit.ws.length===LF.STUNDEN);
  const wirft = f => { try{ f(); return false; }catch(e){ return true; } };
  ok("Läufe: falscher Lauf, fehlende Spots und Fehlermeldung werden abgewiesen",
    wirft(()=>LF.verdichte(gut, "2026-11-15", "09")) && wirft(()=>LF.verdichte(gut.slice(0,2), "2026-11-15", "06")) && wirft(()=>LF.verdichte({error:true, reason:"x"}, "2026-11-15", "06")));
  const f = LF.faellig("2026-11-15", Date.parse("2026-11-15T12:30:00Z"));
  ok("Läufe: fällig sind nur reife Läufe, jüngste zuerst, CH2 nur alle 6 h",
    f.length===11 && f[0].hh==="06" && f.every(x=>Date.parse(`${x.day}T${x.hh}:00:00Z`)+6*3600e3<=Date.parse("2026-11-15T12:30:00Z"))
    && f.filter(x=>x.m==="meteoswiss_icon_ch2").length===2);
  const s1 = JSON.parse(LF.serialisiere({day:"2026-11-15", runs:{b:{"09":1, "03":2}, a:{"00":3}}, fehlt:{}}));
  ok("Läufe: Ausgabe ist sortiert", Object.keys(s1.runs).join()==="a,b" && Object.keys(s1.runs.b).join()==="03,09");
}

/* Modellläufe Wetterlage und See (push/laeufe.cjs, Sätze «lage» und «see», Spec Wetterlage in eval/IDEEN.md) */
const spaeter = [];   /* asynchrone Prüfungen, vor der Schlusszeile abgewartet */
{
  const LF = require("../push/laeufe.cjs");
  const H = 43, day = "2026-11-19", hh = "09", AR = "meteofrance_arome_france_hd", D2 = "icon_d2", CH2 = "meteoswiss_icon_ch2";
  const zeit = (d, h, n) => Array.from({length:n}, (_, i)=>new Date(Date.parse(`${d}T${h}:00:00Z`)+i*3600e3).toISOString().slice(0, 16));
  const reihe = (v, n, erstNull) => Array.from({length:n}, (_, i)=>erstNull && i===0 ? null : v);
  /* gebaut wie die Antwort von Open-Meteo (Single Runs, AROME 19.11.2026 09 UTC): Böen, Wolken, Niederschlag zur Startstunde leer */
  const punkt = (z, druck, d, h, n) => ({latitude:47.13, longitude:7.0499, elevation:z, hourly:{time:zeit(d||day, h||hh, n||H),
    wind_speed_10m:reihe(10.04,n||H), wind_direction_10m:reihe(262.4,n||H), wind_gusts_10m:reihe(23.66,n||H,true), temperature_2m:reihe(1.26,n||H),
    pressure_msl:reihe(druck ? 996.84 : null,n||H), cloud_cover_low:reihe(99.6,n||H,true), shortwave_radiation:reihe(druck ? 33.4 : null,n||H,true),
    precipitation:reihe(0.26,n||H,true), cape:reihe(140.4,n||H,true)}});
  /* nur Druck abgefragt: Wind und Temperatur kommen gar nicht */
  const druckpunkt = (z, d, h, n) => { const x = punkt(z, true, d, h, n);
    Object.keys(x.hourly).forEach(k=>{ if(k!=="time" && k!=="pressure_msl") delete x.hourly[k]; }); return x; };
  const antwortLage = (m, d, h, n) => LF.lagePunkte(m).map((P, i)=>P.v.length===1 ? druckpunkt(500+i, d, h, n) : punkt([1476,445,412,422][i], m!==AR, d, h, n));
  const arome = antwortLage(AR);
  const v = LF.verdichteLage(arome, day, hh, AR);
  ok("Wetterlage: Kamm mit Höhe der Modellzelle, Wind, Böen und Temperatur gerundet",
    v.cha && v.cha.z===1476 && v.cha.la===47.13 && v.cha.ws[0]===10 && v.cha.wd[0]===262 && v.cha.wg[0]===null && v.cha.wg[1]===23.7
    && v.cha.t[0]===1.3 && v.cha.ws.length===H && !("p" in v.cha) && !("cl" in v.cha) && !("cp" in v.cha));
  ok("Wetterlage AROME: Cressier mit Wolken, Niederschlag und CAPE; ohne Druck und Sonne; Genf und Kloten nur Wind; nur vier Punkte",
    v.crm && v.crm.cl[1]===100 && v.crm.pr[1]===0.3 && (v.crm.cp||[])[1]===140 && !("p" in v.crm) && !("sw" in v.crm)
    && v.gve && v.gve.ws[0]===10 && !("p" in v.gve) && v.klo && Object.keys(v).join()==="cha,crm,gve,klo");
  const icon = antwortLage(D2);
  const w = LF.verdichteLage(icon, day, hh, D2);
  ok("Wetterlage ICON: Druck an Cressier, Genf, Kloten, Besançon, Jura, Lugano, Neuchâtel und Seemitte; die fünf Druckpunkte nur mit Druck",
    ["crm","gve","klo","bes","jur","lug","neu","mit"].every(k=>w[k] && w[k].p[0]===996.8 && w[k].p.length===H)
    && ["bes","jur","lug","neu","mit"].every(k=>Object.keys(w[k]).filter(x=>Array.isArray(w[k][x])).join()==="p")
    && w.gve.ws[0]===10 && w.crm.sw[0]===null && w.crm.sw[1]===33);
  const kurz = JSON.parse(JSON.stringify(icon));
  kurz.forEach(x=>Object.keys(x.hourly).forEach(k=>{ if(k!=="time") for(let i=30; i<H; i++) x.hourly[k][i] = null; }));
  ok("Wetterlage: leere Stunden am Ende fallen weg", LF.verdichteLage(kurz, day, hh, D2).cha.ws.length===30 && LF.verdichteLage(kurz, day, hh, D2).lug.p.length===30);
  const wirft = f => { try{ f(); return false; }catch(e){ return true; } };
  const loch = JSON.parse(JSON.stringify(icon)); for(let i=3; i<10; i++) loch[1].hourly.temperature_2m[i] = null;
  const kammT = JSON.parse(JSON.stringify(icon)); kammT[0].hourly.temperature_2m = reihe(null, H);
  const spaet = JSON.parse(JSON.stringify(icon)); for(let i=30; i<40; i++) spaet[0].hourly.temperature_2m[i] = null;
  ok("Wetterlage: falscher Lauf, fehlender Punkt, Lücke in den ersten 25 h, Kamm ohne Temperatur und Fehlermeldung werden abgewiesen; eine Lücke danach nicht",
    wirft(()=>LF.verdichteLage(icon, day, "06", D2)) && wirft(()=>LF.verdichteLage(icon.slice(0,6), day, hh, D2)) && wirft(()=>LF.verdichteLage(arome, day, hh, D2))
    && wirft(()=>LF.verdichteLage(loch, day, hh, D2)) && wirft(()=>LF.verdichteLage(kammT, day, hh, D2))
    && wirft(()=>LF.verdichteLage({error:true, reason:"x"}, day, hh, D2)) && !wirft(()=>LF.verdichteLage(spaet, day, hh, D2)));
  const qu = u => k => (u.match(new RegExp(`[?&]${k}=([^&]*)`)) || [])[1] || "";
  const q = qu(LF.urlLage(CH2, day, "06")), qa = qu(LF.urlLage(AR, day, "06"));
  ok("Wetterlage: Abfrage ohne Höhenkorrektur an den neun Punkten (Koordinaten von Kamm und Joran-Zeichen wie in der App), ICON-CH2 bis 98 h, CAPE, höchstens 10 Grössen",
    q("elevation")===Array(9).fill("nan").join() && q("run")==="2026-11-19T06:00" && q("forecast_hours")==="99" && !/cell_selection/.test(LF.urlLage(CH2, day, "06"))
    && q("latitude")===[C.CREST.lat, 47.047581, 46.247519, 47.479611, C.BES.lat, C.JURA.lat, 46.004217, C.NEUP.lat, C.SPOTS[2].lat].join()
    && q("longitude")===[C.CREST.lon, 7.059147, 6.127742, 8.535961, C.BES.lon, C.JURA.lon, 8.960322, C.NEUP.lon, C.SPOTS[2].lon].join()
    && q("hourly").split(",").length<=10 && q("hourly").split(",").includes("cape") && q("hourly").split(",").includes("pressure_msl"));
  ok("Wetterlage: AROME ohne Druck und Sonne, nur Kamm, Cressier, Genf und Kloten (4 statt 9 Aufrufe)",
    qa("latitude").split(",").length===4 && qa("elevation")==="nan,nan,nan,nan" && !/pressure_msl|shortwave/.test(qa("hourly")) && qa("forecast_hours")==="43");
  /* Satz See: Antwort wie die Spots, nur länger; Wert i = Stunde i, damit der Schnitt ab Stunde 25 sichtbar wird */
  const seeAntwort = (d, h, n, f) => C.SPOTS.map(()=>({hourly:{time:zeit(d, h, n), wind_speed_10m:Array.from({length:n}, (_, i)=>f ? f(i) : i),
    wind_direction_10m:reihe(250.4, n), wind_gusts_10m:reihe(12.26, n)}}));
  const s = LF.verdichteSee(seeAntwort(day, hh, 99), day, hh);
  const ske = seeAntwort(day, hh, 99, i=>i<60 ? i : null); ske.forEach(x=>{ for(let i=60; i<99; i++) x.hourly.wind_direction_10m[i] = x.hourly.wind_gusts_10m[i] = null; });
  const sk = LF.verdichteSee(ske, day, hh);
  ok("See: Wind an den drei Spots ab Stunde 25 bis zum Ende des Modells, leere Stunden am Ende fallen weg",
    Object.keys(s).join()===C.SPOTS.map(x=>x.id).join() && s[C.SPOTS[0].id].ws[0]===25 && s[C.SPOTS[0].id].ws.length===74
    && s[C.SPOTS[2].id].wd[0]===250 && s[C.SPOTS[2].id].wg[73]===12.3 && sk[C.SPOTS[1].id].ws.length===35 && sk[C.SPOTS[1].id].wd.length===35);
  ok("See: falscher Lauf, fehlender Spot, Lücke in den Stunden 25 bis 32 und Fehlermeldung werden abgewiesen; ICON-CH1 (bis 33 h) nicht",
    wirft(()=>LF.verdichteSee(seeAntwort(day, hh, 99), day, "06")) && wirft(()=>LF.verdichteSee(seeAntwort(day, hh, 99).slice(0,2), day, hh))
    && wirft(()=>LF.verdichteSee(seeAntwort(day, hh, 99, i=>i>=26 && i<=28 ? null : i), day, hh)) && wirft(()=>LF.verdichteSee({error:true, reason:"x"}, day, hh))
    && !wirft(()=>LF.verdichteSee(seeAntwort(day, hh, 34), day, hh)) && LF.verdichteSee(seeAntwort(day, hh, 34), day, hh)[C.SPOTS[0].id].ws.length===9);
  const qs = qu(LF.urlSee(CH2, day, "06"));
  ok("See: dieselbe Abfrage wie die Spots (Zelle über Wasser), aber so weit das Modell rechnet",
    qs("cell_selection")==="sea" && qs("forecast_hours")==="99" && qs("latitude")===C.SPOTS.map(x=>x.lat).join() && qu(LF.urlSee(AR, day, "06"))("forecast_hours")==="43"
    && LF.url(CH2, day, "06")===LF.urlSee(CH2, day, "06").replace("forecast_hours=99", "forecast_hours=25"));
  const s2 = JSON.parse(LF.serialisiere({day, runs:{}, fehlt:{}, lage:{runs:{b:{"09":1}, a:{"03":2, "00":3}}, fehlt:{}},
    see:{ab:25, runs:{b:{"09":1}, a:{"03":2}}, fehlt:{}}}));
  ok("Wetterlage und See: Ausgabe sortiert, See mit Startstunde; ohne die neuen Sätze bleibt die Datei wie bisher",
    Object.keys(s2.lage.runs).join()==="a,b" && Object.keys(s2.lage.runs.a).join()==="00,03" && Object.keys(s2.see).join()==="ab,runs,fehlt"
    && s2.see.ab===25 && Object.keys(s2.see.runs).join()==="a,b" && Object.keys(s2).join()==="day,runs,fehlt,lage,see,updated"
    && Object.keys(JSON.parse(LF.serialisiere({day, runs:{}, fehlt:{}}))).join()==="day,runs,fehlt,updated");

  /* Ablauf mit einer Attrappe für fetch: Spots, dann Wetterlage, dann See; Tageslimit stoppt alle; Bestehendes bleibt */
  spaeter.push((async () => {
    const echt = global.fetch;
    const ist = {lage:u=>/elevation=nan/.test(u), see:u=>!/elevation=nan/.test(u) && !/forecast_hours=25&/.test(u)};
    const antwort = (u, fehler) => { const run = (u.match(/run=([^&]*)/)||[])[1], d = run.slice(0,10), h = run.slice(11,13);
      const m = (u.match(/models=([^&]*)/)||[])[1], n = +(u.match(/forecast_hours=(\d+)/)||[])[1];
      if(fehler) return fehler;
      if(ist.lage(u)) return antwortLage(m, d, h, n);
      return seeAntwort(d, h, n, ()=>8); };
    const attrappe = fehler => { const log = []; global.fetch = async u => { log.push(u); return {status:200, json:async()=>antwort(u, fehler && fehler(u))}; }; return log; };
    const sperre = {error:true, reason:"Daily API request limit exceeded. Please try again tomorrow."};
    const zahl = T => Object.values(T.runs).reduce((n, m)=>n+Object.keys(m).length, 0);
    const alle = {maxSpots:100, maxLage:100, maxSee:100, ende:Date.now()+60e3, log:()=>{}};
    try{
      const jetzt = Date.parse("2026-11-15T20:30:00Z"), alt = {icon_d2:{"00":{vin:{ws:[1]}}}};
      const files = {"2026-11-15":{day:"2026-11-15", runs:alt, fehlt:{}}};
      let log = attrappe();
      const tage = await LF.sammleAlle(files, Object.assign({von:"2026-11-15", jetzt}, alle));
      const f = files["2026-11-15"], nSp = LF.faellig("2026-11-15", jetzt).length, nLa = LF.faellig("2026-11-15", jetzt, 8).length;
      ok("Ablauf: Spots zuerst, dann Wetterlage, dann See; jeder reife Lauf (ab 8 h) einmal; bestehender Spot-Lauf bleibt unberührt",
        tage.join()==="2026-11-15" && zahl(f)===nSp && zahl(f.lage)===nLa && zahl(f.see)===nLa && f.runs.icon_d2["00"].vin.ws[0]===1
        && log.findIndex(ist.lage)===nSp-1 && log.findIndex(ist.see)===nSp-1+nLa && log.length===nSp-1+2*nLa
        && f.lage.runs[CH2]["06"].cha.ws.length===99 && f.lage.runs[CH2]["06"].lug.p.length===99 && !f.lage.runs[AR]["06"].bes
        && f.see.ab===25 && f.see.runs[CH2]["06"][C.SPOTS[0].id].ws.length===74);
      log = attrappe();
      await LF.sammleAlle(files, Object.assign({von:"2026-11-15", jetzt}, alle));
      ok("Ablauf: zweiter Lauf holt nichts doppelt", log.length===0);
      const leer = {}; log = attrappe(u=>!ist.lage(u) && !ist.see(u) ? sperre : null);
      await LF.sammleAlle(leer, Object.assign({von:"2026-11-15", jetzt}, alle));
      ok("Ablauf: Tageslimit bei den Spots stoppt auch Wetterlage und See, nichts zählt als Versuch",
        log.length===1 && !(leer["2026-11-15"] && Object.keys(leer["2026-11-15"].fehlt).length));
      const halb = {}; log = attrappe(u=>ist.lage(u) ? sperre : null);
      await LF.sammleAlle(halb, Object.assign({von:"2026-11-15", jetzt}, alle));
      ok("Ablauf: Tageslimit in der Wetterlage stoppt auch den See; die Spots davor sind gesichert",
        log.filter(ist.lage).length===1 && log.filter(ist.see).length===0 && zahl(halb["2026-11-15"])===nSp);
      let geworfen = false; log = attrappe();
      try{ await LF.sammleAlle({"2026-11-15":{day:"2026-11-15", runs:null, fehlt:{}}}, Object.assign({von:"2026-11-15", jetzt}, alle)); }
      catch(e){ geworfen = true; }
      ok("Ablauf: ein Fehler im Spot-Satz wird nicht verschluckt (die Action schreibt dann nichts)", geworfen && log.length===0);
      const knapp = {}; log = attrappe();
      await LF.sammleAlle(knapp, {von:"2026-11-15", jetzt, maxSpots:2, maxLage:3, maxSee:1, ende:Date.now()+60e3, log:()=>{}});
      ok("Ablauf: Höchstzahl je Satz gilt", log.filter(ist.lage).length===3 && log.filter(ist.see).length===1 && log.length===6);
      const frueh = {}; log = attrappe();
      await LF.sammleAlle(frueh, Object.assign({von:"2026-11-15", jetzt:Date.parse("2026-11-15T07:59:00Z")}, alle));
      const n0 = log.length, l0 = log.filter(u=>ist.lage(u) || ist.see(u)).length; log = attrappe();
      await LF.sammleAlle(frueh, Object.assign({von:"2026-11-15", jetzt:Date.parse("2026-11-15T08:00:00Z")}, alle));
      ok("Ablauf: Wetterlage und See holen einen Lauf erst 8 h nach dem Start, die Spots nach 6 h",
        n0===4 && l0===0 && log.filter(ist.lage).length===4 && log.filter(ist.see).length===4);
      const nv = {}; log = attrappe(u=>ist.lage(u) ? {error:true, reason:"Run not available"} : null);
      await LF.sammleAlle(nv, Object.assign({von:"2026-11-15", jetzt:Date.parse("2026-11-15T08:00:00Z")}, alle));
      const g = nv["2026-11-15"];
      ok("Ablauf: Fehlversuche der Wetterlage stehen in deren eigener Liste, nicht bei den Spots; See läuft weiter",
        Object.keys(g.fehlt).length===0 && Object.keys(g.lage.fehlt).length===4 && Object.values(g.lage.fehlt).every(x=>x.n===1)
        && zahl(g)===4 && zahl(g.see)===4 && zahl(g.lage)===0);
      const kaputt = {"2026-11-15":{day:"2026-11-15", runs:{}, fehlt:{}, lage:{runs:null, fehlt:{}}}}, zeilen = [];
      log = attrappe();
      const ga = process.env.GITHUB_ACTIONS; process.env.GITHUB_ACTIONS = "true";
      let tk;
      try{ tk = await LF.sammleAlle(kaputt, Object.assign({}, alle, {von:"2026-11-15", jetzt:Date.parse("2026-11-15T08:00:00Z"), log:x=>zeilen.push(x)})); }
      finally{ if(ga === undefined) delete process.env.GITHUB_ACTIONS; else process.env.GITHUB_ACTIONS = ga; }
      ok("Ablauf: ein unerwarteter Fehler im Satz Wetterlage kostet nur diesen Satz; Spots und See werden geschrieben",
        tk.join()==="2026-11-15" && zahl(kaputt["2026-11-15"])===4 && zahl(kaputt["2026-11-15"].see)===4 && zeilen.some(x=>/Wetterlage: Fehler, Satz übersprungen/.test(x)));
      ok("Ablauf: in GitHub Actions erscheint der übersprungene Satz als Warnung (::warning::)",
        zeilen.some(x=>/^::warning::Modellläufe Wetterlage: Fehler, Satz übersprungen/.test(x)));
    } finally { global.fetch = echt; }
  })());
}

/* Lernende Kurzfristprognose (core/kurzfrist.js, eval/lernlauf.cjs) */
{
  const St = Object.assign(C.merge(null), {T:12});
  const t = Date.parse("2026-11-20T12:00:00Z");
  const reihe = (v, n) => Array.from({length:n}, (_, i)=>({t:t+i*600e3, v:v[i]}));
  const s1 = C.kfSeeStunde({vin:reihe([12,12.4,13,12,9,9],6), ips:reihe([5,5,5,5,5,5],6)}, t, St);
  const s2 = C.kfSeeStunde({vin:reihe([12,11,13,10,9,9],6), ips:reihe([5,5,5,5,5,5],6)}, t, St);
  const s3 = C.kfSeeStunde({vin:reihe([20,20,20],3), ips:reihe([5,5,5,5,5,5],6)}, t, St);   /* 3 Werte zählen nicht, auch wenn sie hoch sind */
  ok("Kurzfrist: Stunde foilbar ab 4 Zehnminutenmitteln ≥ T, ruhig nur mit Werten an beiden Stationen, sonst unbekannt",
    s1.y===1 && s1.mx===13 && s2.y===0 && s3.y===null && C.kfSeeStunde({vin:reihe([5,5,5],3), ips:reihe([5,5,5,5,5,5],6)}, t, St).y===null);
  ok("Kurzfrist: Modellwert ist das Maximum der Stundenmittel über die Seestationen",
    JSON.stringify(C.kfModellwert([{v0:10, v1:12, wd:200}, {v0:13, v1:13, wd:250}, null]))===JSON.stringify({v:13, wd:250}) && C.kfModellwert([null, {v0:null, v1:3}])===null);
  const mw = [{v:12, wd:240}, {v:10, wd:250}, {v:14, wd:230}, {v:8, wd:245}], m = C.kfMerkmale(mw, 12, 6, 3, St);
  ok("Kurzfrist: Merkmale je Satz in der festen Länge, Sektor West erkannt",
    m.k1.length===C.KF.SAETZE.k1.length && m.einzeln.length===C.KF.SAETZE.einzeln.length && m.anteil===0.5 && m.k1[7]===1 && m.k1[8]===0 && m.einzeln[3]===8/12 && Math.abs(m.k1[4]-0.5)<1e-12);
  /* K3: Schichtung mit Lieferverzug und Höchstalter, Ersatzwert, wenn sie fehlt */
  const ts = Date.parse("2026-11-20T12:00:00Z"), zr = (v, k) => v.map((x, i)=>Object.assign({t:ts-(v.length-1-i)*600e3}, {[k]:x}));
  const stU = zr([9, 10, 11, 12], "temp"), stO = zr([0, 1, 2, 3], "temp").map((r, i)=>Object.assign(r, {mean:[10, 11, 12, 30][i]}));
  const sc = C.kfSchicht({crm:stU, cha:stO}, ts), alt = C.kfSchicht({crm:stU, cha:stO}, ts+2*3600e3);
  const mE = C.kfMerkmale(mw, 12, 6, 3, St), mS = C.kfMerkmale(mw, 12, 6, 3, St, {lapse:8, kamm:24});
  ok("Kurzfrist K3: Schichtung ohne den Wert ab t0 − 10 min (Lieferverzug), zu alte Werte fehlen, Ersatz 6.5 K/km und 0 kn",
    Math.abs(sc.lapse-(11-2)/1.163)<1e-9 && sc.kamm===12 && alt.lapse===null && alt.kamm===null
    && C.kfSchicht(null, ts).lapse===null && C.kfSchicht({crm:stU}, ts).lapse===null
    && mE.k3.length===C.KF.SAETZE.k3.length && JSON.stringify(mE.k3.slice(0,9))===JSON.stringify(mE.k1)
    && Math.abs(mE.k3[9]-0.65)<1e-12 && mE.k3[10]===0 && mE.k3[11]===0 && Math.abs(mS.k3[9]-0.8)<1e-12 && mS.k3[10]===2 && Math.abs(mS.k3[11]-1.6)<1e-12);
  /* Lernen: getrennte Daten → Wahrscheinlichkeit folgt dem Merkmal */
  const X = [], y = []; for(let i=0;i<200;i++){ const a = i/200; X.push([a, Math.sin(i)]); y.push(a>0.5 ? 1 : 0); }
  const par = C.kfFit(X, y, 1);
  ok("Kurzfrist: Fit lernt die Richtung, P zwischen 0 und 1", C.kfP(par, [0.9, 0])>0.9 && C.kfP(par, [0.1, 0])<0.1 && par.w.length===3);
  /* Schalter: nur mit aktiver Variante, passender Version und Länge, und nur für die eingeschaltete Schwelle */
  const w = new Array(C.KF.SAETZE.k1.length+1).fill(0), mu = new Array(C.KF.SAETZE.k1.length).fill(0), sd = mu.map(()=>1);
  const lern = {version:C.KF.VERSION, aktiv:"K1", varianten:{K1:{satz:"k1"}}, T:{"12":{aktiv:true, par:{K1:{w, mu, sd}}}, "14":{aktiv:false, par:{K1:{w, mu, sd}}}}};
  ok("Kurzfrist: App rechnet nur, wenn der Lernlauf die Schwelle eingeschaltet hat",
    !!C.kfAktiv(lern, {T:12}) && !C.kfAktiv(lern, {T:14}) && !C.kfAktiv(lern, {T:13}) && !C.kfAktiv(Object.assign({}, lern, {aktiv:null}), {T:12})
    && !C.kfAktiv(Object.assign({}, lern, {version:C.KF.VERSION+1}), {T:12}) && !C.kfAktiv(null, {T:12})
    && !C.kfAktiv({version:C.KF.VERSION, aktiv:"K1", varianten:{K1:{satz:"einzeln"}}, T:lern.T}, {T:12}));
  /* kfJetzt: volle Stunde, Seemessung mit Verzug, Modelle nach Ortszeit-Beschriftung */
  const now = Date.parse("2026-11-20T12:20:00Z"), t0 = Date.parse("2026-11-20T12:00:00Z");
  const lk = {st:{}}; ["vin","ips"].forEach(id=>{ lk.st[id] = {rows:Array.from({length:30}, (_, i)=>({t:new Date(t0-3*3600e3+i*600e3).toISOString(), mean:13}))}; });
  const lab = ms => C.dayOfDate(new Date(ms))+"T"+String(C.localHour(new Date(ms))).padStart(2,"0")+":00";
  const times = Array.from({length:12}, (_, i)=>lab(t0+(i-2)*3600e3)), idx = Object.fromEntries(times.map((x,i)=>[x,i]));
  const models = Object.fromEntries(Object.keys(C.KF.VERZUG).map(mm=>[mm, ["vin","ips","mit"].map(id=>({id, h:{time:times, ws:times.map(()=>14), wd:times.map(()=>240)}, idx}))]));
  const k = C.kfJetzt(models, lk, Object.assign(C.merge(null), {T:12}), lern, 9, 21, new Date(now));
  ok("Kurzfrist: Prognose je Stunde ab der vollen Stunde, nur im Zeitfenster, höchstens 6 Stunden",
    k && k.t0===t0 && k.stunden.length===6 && k.stunden[0].hour===C.localHour(new Date(t0)) && k.stunden.every(x=>x.p>0 && x.p<1)
    && C.kfJetzt(models, lk, Object.assign(C.merge(null), {T:12}), lern, 9, 15, new Date(now)).stunden.length===2
    && C.kfJetzt(models, lk, Object.assign(C.merge(null), {T:14}), lern, 9, 21, new Date(now))===null
    && C.kfJetzt(models, null, Object.assign(C.merge(null), {T:12}), lern, 9, 21, new Date(now)).fehlt==="Seemessung"
    && C.kfJetzt(Object.fromEntries(Object.keys(models).slice(0,3).map(mm=>[mm, models[mm]])), lk, Object.assign(C.merge(null), {T:12}), lern, 9, 21, new Date(now)).stunden.length===0);
  /* K3 in der App: Stationen gehen in die Merkmale ein, ohne Stationen gilt der Ersatzwert */
  const w3 = new Array(C.KF.SAETZE.k3.length+1).fill(0); w3[11] = 1;   /* nur der Kammwind zählt */
  const lern3 = {version:C.KF.VERSION, aktiv:"K3", varianten:{K3:{satz:"k3"}}, T:{"12":{aktiv:true, par:{K3:{w:w3, mu:new Array(C.KF.SAETZE.k3.length).fill(0), sd:new Array(C.KF.SAETZE.k3.length).fill(1)}}}}};
  const stApp = {crm:{rows:[{t:new Date(t0-20*60000), temp:10, mean:3}]}, cha:{rows:[{t:new Date(t0-20*60000), temp:2, mean:24}]}};
  const k3a = C.kfJetzt(models, lk, Object.assign(C.merge(null), {T:12}), lern3, 9, 21, new Date(now), stApp);
  const k3b = C.kfJetzt(models, lk, Object.assign(C.merge(null), {T:12}), lern3, 9, 21, new Date(now));
  const k3c = C.kfJetzt(models, lk, Object.assign(C.merge(null), {T:12}), lern3, 9, 21, new Date(now+3600e3), stApp);   /* Werte älter als 60 min */
  ok("Kurzfrist K3: App übergibt die Stationen (Kammwind 24 kn hebt P), ohne frische Stationen keine Zahl («Stationen»)",
    k3a && k3a.stunden.length===6 && Math.abs(k3a.stunden[0].p-1/(1+Math.exp(-2)))<1e-9
    && k3b && k3b.stunden.length===0 && k3b.fehlt==="Stationen" && k3c && k3c.fehlt==="Stationen"
    && C.kfJetzt(models, lk, Object.assign(C.merge(null), {T:12}), lern, 9, 21, new Date(now)).stunden.length===6);
  const LL = require("./lernlauf.cjs"), neu = a => ({aktiv:a, grund:"g", T:{"12":{aktiv:!!a}, "14":{aktiv:false}}});
  ok("Lernlauf: Push nur, wenn sich ändert, was aktiv ist",
    LL.meldung({aktiv:null}, neu(null))===null && LL.meldung(null, neu(null))===null && /eingeschaltet/.test(LL.meldung({aktiv:null}, neu("K1")).titel)
    && /ausgeschaltet/.test(LL.meldung({aktiv:"K1"}, neu(null)).titel) && /K1 → K1b/.test(LL.meldung({aktiv:"K1"}, neu("K1b")).titel)
    && /bei 12 kn/.test(LL.meldung({aktiv:null}, neu("K1")).text)
    && /anderen Schwellen/.test(LL.meldung({aktiv:"K1", T:{"12":{aktiv:true}, "14":{aktiv:false}}}, {aktiv:"K1", grund:"g", T:{"12":{aktiv:true}, "14":{aktiv:true}}}).titel)
    && LL.meldung({aktiv:"K1", T:{"12":{aktiv:true}, "14":{aktiv:true}}}, {aktiv:"K1", grund:"g", T:{"12":{aktiv:true}, "14":{aktiv:true}}})===null);
  ok("Lernlauf: Grund ohne Testwoche sagt, warum (noch nicht lernbar oder Start der Variante)",
    /noch keine Testwoche/.test(LL.fehlt({test:0, ab:null, gruppen:{}}, null, "2026-12-10")[0]) && /ab der Woche vom 2026-12-14/.test(LL.fehlt({test:0, ab:"2026-12-14", gruppen:{}}, null, "2026-12-10")[0])
    && /noch keine Testwoche/.test(LL.fehlt({test:0, ab:"2026-12-14", gruppen:{}}, null, "2027-01-31")[0]));
  const gr = (skill, iv, mitte) => ({test:1, gruppen:{"1–3 h":{faelle:500, tage:12, foilbar:50, skill, bestesModell:"AROME", d20:{iv}, mitte,
    regeln:{r1:true, r2:false, r3:!mitte, r4:true}}}});
  ok("Lernlauf: 20 % nur als Punktwert reicht nicht (noch nicht gesichert), Mitte zu vorsichtig wird benannt",
    /25 % besser als AROME, nötig 20 % gesichert, noch nicht gesichert/.test(LL.fehlt(gr(0.25, [-0.01, 0.002], null), {test:1, r5:true})[0])
    && !/noch nicht gesichert/.test(LL.fehlt(gr(0.11, [-0.005, 0.013], null), {test:1, r5:true})[0])
    && /Mitte: Prognose 60 %, beobachtet 95 %/.test(LL.fehlt(gr(0.25, [-0.01, 0.002], {n:30, p:0.6, o:0.95}), {test:1, r5:true})[0]));
}

/* Abruf bei Open-Meteo (v65): ein zweiter Versuch nach Zeitüberschreitung, Netzfehler oder 5xx, keiner nach 4xx.
   Läuft nach den übrigen Prüfungen, weil es fetch und setTimeout kurz ersetzt. */
async function abrufTest(){
  const echt = global.fetch, uhr = global.setTimeout;
  const h = {time:["2026-12-24T12:00"], wind_speed_10m:[10], wind_direction_10m:[250]};
  const gut = {ok:true, status:200, json:async()=>C.SPOTS.map(s=>({latitude:s.lat, longitude:s.lon, utc_offset_seconds:3600, hourly:h}))};
  const http = st => ({ok:false, status:st, json:async()=>({reason:"x"})});
  const lauf = async antworten => { let n = 0; global.fetch = async (u, o) => { const a = antworten[Math.min(n++, antworten.length-1)];
    if(a==="stumm") return new Promise((_, no)=>o.signal.addEventListener("abort", ()=>no(Object.assign(new Error("x"), {name:"AbortError"}))));
    if(a==="netz") throw new TypeError("Failed to fetch"); return a; };
    try{ return {sp:(await C.fetchModel(C.MODELS[0])).length, get rufe(){ return n; }}; }catch(e){ return {err:e.message, rufe:n}; } };
  const warten = [];
  try{
    global.setTimeout = (f, ms) => { warten.push(ms); return uhr(f, ms/1000); };
    const a = await lauf(["stumm", gut]), b = await lauf(["netz", gut]), c = await lauf([http(503), gut]), d = await lauf([http(429), gut]), e = await lauf(["stumm"]);
    ok("Abruf: nach Zeitüberschreitung, Netzfehler oder 503 hilft der zweite Versuch", [a,b,c].every(x=>x.sp===C.SPOTS.length && x.rufe===2), JSON.stringify([a,b,c]));
    ok("Abruf: Abruflimit (429) wird nicht wiederholt", d.rufe===1 && /^HTTP 429/.test(d.err), JSON.stringify(d));
    ok("Abruf: nach zwei Versuchen zu je 8 s ist Schluss", e.rufe===2 && e.err==="Zeitüberschreitung" && warten.every(ms=>ms===8000), JSON.stringify([e, warten]));
  } finally { global.fetch = echt; global.setTimeout = uhr; }
}
Promise.all(spaeter).then(abrufTest).catch(e=>ok("Asynchrone Prüfungen laufen durch", false, e.message)).then(()=>{
  console.log(fail ? `\n${fail} Test(s) fehlgeschlagen` : "\nAlle Tests bestanden");
  process.exitCode = fail ? 1 : 0;
});
