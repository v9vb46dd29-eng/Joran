/* Joran — Oberfläche «windbild». Sektion «Windbild»: Karte der Bieler Bucht mit dem typischen Wind je Lage, Lage von heute vorgewählt, Wind von jetzt an Vingelz und Ipsach daneben, Regler für die nächsten 24 Stunden. Zahlen aus data/windbild.json (über den Rechenkern geladen), Geometrie der Karte hier.
   Klassisches Skript: teilt sich die Namen mit den anderen Dateien unter app/. Reihenfolge in index.html:
   basis, see, live, einstellungen, push, windbild, start. Aufbau und Regeln: ARCHITEKTUR.md */
"use strict";
const WB = (function(){
/* ---------- Geografie (vereinfacht, schematisch) ---------- */
const LAT0 = 47.09, LON0 = 7.15, KX = 75.8, KY = 111.2;
const km = ([lat,lon]) => [(lon-LON0)*KX, (lat-LAT0)*KY];
const VIEWS = {
  region:{name:"Region", lon:[6.53,7.83], lat:[46.71,47.29]},
  see:   {name:"See",   lon:[7.045,7.272], lat:[47.028,47.150]},
  bucht: {name:"Bucht", lon:[7.170,7.258], lat:[47.098,47.141]}
};
const SHORE = [[47.1335,7.2365],[47.1315,7.2270],[47.1290,7.2200],[47.1268,7.2155],[47.1235,7.2100],[47.1200,7.2040],[47.1170,7.1975],[47.1135,7.1900],[47.1080,7.1810],[47.1020,7.1715],[47.0965,7.1610],[47.0935,7.1540],[47.0890,7.1445],[47.0845,7.1355],[47.0790,7.1220],[47.0730,7.1100],[47.0665,7.1000],[47.0610,7.0880],[47.0560,7.0770],[47.0525,7.0700],[47.0490,7.0720],[47.0465,7.0820],[47.0440,7.0930],[47.0405,7.1030],[47.0360,7.1110],[47.0370,7.1250],[47.0410,7.1400],[47.0450,7.1520],[47.0505,7.1680],[47.0555,7.1810],[47.0620,7.1910],[47.0700,7.2000],[47.0790,7.2085],[47.0870,7.2140],[47.0960,7.2180],[47.1040,7.2215],[47.1110,7.2245],[47.1170,7.2270],[47.1215,7.2320],[47.1250,7.2390],[47.1290,7.2410],[47.1320,7.2400]];
const ISLAND = [[47.0445,7.0985],[47.0520,7.1090],[47.0600,7.1200],[47.0680,7.1340],[47.0740,7.1450],[47.0790,7.1540],[47.0835,7.1630],[47.0815,7.1665],[47.0770,7.1600],[47.0720,7.1500],[47.0660,7.1385],[47.0590,7.1250],[47.0510,7.1130],[47.0430,7.1010]];
/* nur im Ausschnitt Region: Neuenburgersee und Murtensee, grob */
const NEUSEE = [[46.778,6.640],[46.800,6.680],[46.830,6.735],[46.865,6.785],[46.900,6.830],[46.935,6.870],[46.965,6.905],[46.990,6.935],[47.005,6.965],[47.015,7.000],[47.012,7.040],
  [46.995,7.055],[46.972,7.030],[46.945,6.990],[46.915,6.950],[46.885,6.905],[46.850,6.855],[46.815,6.790],[46.790,6.725],[46.772,6.665]];
const MURTEN = [[46.958,7.100],[46.948,7.130],[46.930,7.120],[46.905,7.075],[46.900,7.045],[46.915,7.045],[46.935,7.070]];
const RIDGES_REGION = [
  {w:7, p:[[46.835,6.520],[46.880,6.600],[46.930,6.690],[46.985,6.775],[47.035,6.860],[47.080,6.930]]},
  {w:7, p:[[47.205,7.33],[47.225,7.420],[47.250,7.520],[47.270,7.620]]}
];
/* SwissMetNet-Stationen (Koordinaten aus den Metadaten von MeteoSchweiz) */
const STAT = {crm:[47.0476,7.0591], cha:[47.1318,7.0544], neu:[47.0001,6.9533], pay:[46.8116,6.9425], gre:[47.1791,7.4151], wyn:[47.2550,7.7875],
  mub:[46.9733,7.2782], chm:[47.0492,6.9788], cdf:[47.0829,6.7923], fre:[46.8406,6.5764], brl:[46.9838,6.6103], coy:[47.1808,7.0907],
  mah:[46.7370,6.5680]};
/* Seestationen unter den Upwind-Stationen (Erlach, Twann): Ort des Hafens aus dem Rechenkern */
C.LAKE_X.forEach(L=>{ if(UPWIND.some(u=>u.see===L.id)) STAT[L.id] = L.ll; });
/* Nur zur Anzeige im Ausschnitt Region, kein Upwind-Signal: Am Westende des Neuenburgersees (Yverdon, Estavayer) gibt es keine
   öffentliche Station mit Wind; am nächsten liegt Mathod in der Orbe-Ebene, 7 km südwestlich von Yverdon. */
const ANZEIGE = [{abk:"mah", name:"Mathod", voll:"Mathod (Orbe-Ebene bei Yverdon)"}];
/* La Neuveville: Live misst dort nur Windfinder, ohne offene Schnittstelle. Angezeigt wird darum das Modellmittel der vier
   Modelle der App (Seezelle vor dem Hafen), immer als «Modell» gekennzeichnet. Es richtet die Karte nicht aus. */
const NEUV = {ll:[47.063,7.100], name:"La Neuveville", voll:"La Neuveville (Modell, keine öffentliche Messung)"};
let NEUV_D = null;
/* Weitere Wingfoil-Spots (Besitzer, 17.11.2026): keine Messung, Wert geschätzt aus dem Windbild an ihrem Ort, immer mit «~» und
   blass. La Neuveville hat den Modellwert (NEUV), ohne ihn die Schätzung. */
const SPOTS_KARTE = [
  {id:"neuv", name:"La Neuveville", ll:[47.063,7.100]},
  {id:"wing", name:"Wingreis", ll:[47.103,7.174]},
  {id:"stbl", name:"St-Blaise", ll:[47.008,6.985], voll:"St-Blaise (Neuenburgersee)"}
];
function holeNeuv(){
  const e = NEUV_D; if(e && (e.busy || Date.now()-e.at<30*60000)) return;
  NEUV_D = Object.assign(e || {}, {busy:true});
  C.fetchPunkt(NEUV.ll[0], NEUV.ll[1], 2).then(d=>{ NEUV_D = {d, at:Date.now()}; }).catch(err=>{ NEUV_D = {d:e && e.d, err:err.message||"Fehler", at:Date.now()}; })
    .then(()=>{ if(ansicht()!=="bucht" || (ST.h>0 && BILD && nurMessfeld())) drawn = ""; update(); });   /* im Regler ohne Muster trägt La Neuveville das Feld mit (messAnker) */
}
/* La Neuveville gemessen (Seestation, wenn sie wieder Wind liefert): nur für «jetzt», im Regler bleibt das Modell */
function neuvGemessen(vor){
  const m = vor ? null : station("neuv");
  return m ? {id:"neuv", name:NEUV.name, ll:NEUV.ll, w:m, sig:"", voll:"La Neuveville (Seestation, gemessen)", spot:true} : null;
}
/* Modellmittel an La Neuveville für eine Stunde (h Stunden ab jetzt) */
function neuvAm(h){
  const d = NEUV_D && NEUV_D.d; if(!d) return null;
  const i = d.idx[stundeKey(h||0).key]; if(i==null) return null;
  return mittel(Object.values(d.m).filter(x=>x.ws[i]!=null && x.wd[i]!=null).map(x=>({kn:x.ws[i], dir:x.wd[i]})));
}
const EXTRA = {};
function holeExtra(){
  ANZEIGE.forEach(a=>{ const e = EXTRA[a.abk]; if(e && (e.busy || Date.now()-e.at<10*60000)) return;
    EXTRA[a.abk] = Object.assign(e || {}, {busy:true});
    C.fetchStation(a.abk).then(rows=>{ EXTRA[a.abk] = {rows, at:Date.now()}; }).catch(err=>{ EXTRA[a.abk] = {err:err.message||"Fehler", at:Date.now()}; })
      .then(()=>{ if(ansicht()==="region"){ drawn = ""; update(); } }); });
}
const RIDGES = [
  {w:5.5, p:[[47.064,7.075],[47.080,7.105],[47.096,7.132],[47.110,7.158],[47.124,7.185],[47.136,7.208],[47.147,7.235],[47.160,7.270],[47.175,7.315]]},
  {w:7, p:[[47.080,6.930],[47.105,6.990],[47.132,7.054],[47.150,7.110],[47.166,7.170],[47.180,7.225],[47.196,7.290],[47.205,7.33]]},
  {w:2.5, p:[[47.026,7.080],[47.034,7.105],[47.040,7.125]]}
];
const CANALS = [
  [[47.051,7.071],[47.035,7.045],[47.016,7.012]],
  [[47.056,7.184],[47.052,7.215],[47.048,7.250],[47.045,7.285],[47.043,7.32]],
  [[47.127,7.241],[47.135,7.262],[47.146,7.285],[47.158,7.31],[47.17,7.335]]
];
/* Ortsnamen: [Name, lat, lon, ab Ausschnitt (1 See, 2 Bucht), Art]. Dörfer ohne Station erst in der Bucht (v58: See aufgeräumt) */
const LABELS = [
  ["Bielersee",47.074,7.178,1,"lakeB"],["Biel/Bienne",47.142,7.247,1,"town"],["Nidau",47.1225,7.2475,1,"town"],
  ["La Neuveville",47.069,7.086,1,"town"],["Twann",47.0995,7.1515,1,"town"],["Erlach",47.037,7.093,1,"town"],
  ["Sutz",47.1015,7.2285,2,"town"],["Tüscherz",47.1135,7.1785,2,"town"],["Alfermée",47.1215,7.1915,2,"town"],
  ["Ligerz",47.0895,7.1275,2,"town"],["Lüscherz",47.0395,7.157,2,"town"],["Hagneck",47.0515,7.195,2,"town"],
  ["Mörigen",47.0845,7.223,1,"town"],["Magglingen",47.1395,7.2085,2,"town"],["Chasseral",47.1395,7.075,1,"peak"],
  ["St. Petersinsel",47.058,7.112,1,"lake"],
  ["Bielersee",47.085,7.165,0,"lakeR"],["Neuenburgersee",46.905,6.900,0,"lakeR"],["Murtensee",46.928,7.155,0,"lakeR"]
];
const MARK = {vin:[47.127,7.218], ips:[47.119,7.224]};
/* Orte der Stützpunkte in data/windbild.json */
const PT = {
  vin:[47.127,7.218], ips:[47.119,7.224], cha:[47.132,7.054], crm:[47.046,7.040], coy:[47.179,7.071],
  neuv:[47.056,7.090], lig:[47.075,7.125], twa:[47.090,7.175], sutz:[47.100,7.205], mor:[47.080,7.195], bay:[47.122,7.223],
  alf:[47.115,7.200], tus:[47.108,7.185], nid:[47.128,7.245], biel:[47.140,7.250], mag:[47.141,7.205], seel:[47.060,7.230],
  erl:[47.035,7.090], pla:[47.110,7.100], son:[47.196,7.172], val:[47.190,7.130], pery:[47.193,7.240], frin:[47.168,7.258],
  tlx:[47.153,7.266], gre:[47.180,7.330], neu:[47.020,7.000], hag:[47.050,7.270], twb:[47.105,7.140], lus:[47.042,7.150],
  bayN:[47.1265,7.231], split:[47.121,7.213]
};
/* Farbskala in kn */
const STOPS = [[0,[64,82,128]],[4,[56,124,196]],[8,[44,174,186]],[12,[92,196,96]],[16,[230,214,64]],[20,[244,146,44]],[25,[222,60,52]],[30,[186,40,136]],[35,[132,44,168]]];
const KN_MAX = 35;
function col(s){ if(s<=0) return STOPS[0][1];
  for(let i=1;i<STOPS.length;i++){ if(s<=STOPS[i][0]){ const [a,ca] = STOPS[i-1], [b,cb] = STOPS[i], t = (s-a)/(b-a); return ca.map((x,k)=>Math.round(x+(cb[k]-x)*t)); } }
  return STOPS[STOPS.length-1][1]; }
const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;

/* ---------- Lage von heute ---------- */
/* Eine Lage ist in data/windbild.json über den Wind auf dem Chasseral festgelegt (Sektor ab regeln.kammMin kn, je Lage das
   Feld kamm) und über die Schichtung (durchmischt ab regeln.lapseMin K je km). Die Vorwahl braucht dieselbe Festlegung,
   sonst steht bei Nordlage «Bise» und bei Süd «West», weil der Wind am See gedreht ankommt. Nur wenn es auf dem Chasseral
   schwach weht oder die Angabe fehlt, zählt der Sektor am Boden (DIRS im Rechenkern). */
const sec8 = d => ["N","NO","O","SO","S","SW","W","NW"][Math.round(d/45)%8];
const SEKNAME = {N:"Nord", NO:"Nordost", O:"Ost", SO:"Südost", S:"Süd", SW:"Südwest", W:"West", NW:"Nordwest"};
const BODEN = {w:"west", s:"sued", so:"suedost", bise:"bise", n:"nord", joran:"joran"};
/* Reine Funktion, damit sie sich mit künstlichen Daten prüfen lässt.
   x = {nc: Ergebnis von nowcast (nur im Zeitfenster übergeben), kammP: {kn, dir} Chasseral in der Prognose im Zeitfenster,
        kammM: {kn, dir} Chasseral jetzt gemessen, mixP / mixM: Luft durchmischt laut Prognose / Messung (true, false, null),
        s: Ergebnis von summarize für heute, lake: Ergebnis von lakeNow, jc: Ergebnis von joranCheck, monat: 1–12,
        kammFehlt: true, wenn der Chasseral keinen frischen Wert liefert}
   Reihenfolge der Quellen (v35): Upwind-Signal, Messung auf dem Chasseral, Seemessung (nur wenn der Chasseral schwach misst,
   nicht wenn er fehlt), Kamm- und Fensterprognose, danach die Seemessung ohne Chasseral. Die Messung geht der Prognose vor:
   ICON-CH2 sagt auf dem Chasseral im Mittel nur halb so viel Wind voraus, wie gemessen wird, und zeigt bei Süd Südwest.
   Ergebnis: art = "messung" (Lage von jetzt) oder "prognose" (Lage fürs Zeitfenster); unsicher = true, wenn die Lage ohne
   Messung auf dem Chasseral gewählt ist. Dann kann hinter «West» auch Süd stehen und hinter «Bise» die Nordlage: Keine
   andere Station zeigt den Unterschied (im Archiv 16.10.–5.11. trifft ohne Chasseral Süd 2 %, Nordlage 73 %).
   eval/windbild.cjs --pruefen spielt diese Funktion gegen das Archiv ab. */
function vorwahl(x, lagen, regeln){
  lagen = lagen || (DATA && DATA.lagen) || [];
  const R = Object.assign({kammMin:10}, regeln || (DATA && DATA.regeln) || {});
  /* ohne Sektoren in der Datei (ältere Fassung im Zwischenspeicher) zählt nur der Sektor am Boden */
  const stark = k => !!(k && k.dir!=null && k.kn>=R.kammMin) && lagen.some(z=>(z.kamm||[]).length);
  /* ICON-CH2 sagt auf dem Chasseral im Median 0.49 der Messung voraus (eval/windbild-stunde.cjs): Kammprognose mit
     regeln.kammFaktor hochrechnen, bevor sie mit kammMin verglichen wird. Mit Faktor 2 trifft die Prognose je Stunde Nordlage
     80 statt 60 %, Joran 32 statt 11 %, «West oder Süd» 80 statt 77 % (Lauf des Tages, 16.10.–5.11.; Holdout 6.–12.11.
     gesamt 79 statt 39 %). */
  if(x.kammP && x.kammP.kn!=null) x = Object.assign({}, x, {kammP:{kn:x.kammP.kn*(R.kammFaktor||1), dir:x.kammP.dir}});
  const nc = x.nc, joranOk = !!(nc && nc.eOk) || !!(x.jc && x.jc.crestOk && (x.jc.dpOk || x.jc.bnOk));
  const ohne = (quelle, was) => ({lage:null, quelle, was});
  const vonKamm = (k, quelle, mix) => { const sek = sec8(k.dir), l = lagen.find(z=>(z.kamm||[]).includes(sek));
    if(!l) return ohne(quelle, `${SEKNAME[sek]} auf dem Jura`);
    /* Nordwest auf dem Kamm ist Joran-Lage, auch ohne Joran-Zeichen. Ohne Zeichen kommt er am See oft schwach an
       (eval/regel-e.cjs: Regel E feuert an 39 % der Abende mit Nordwest auf dem Chasseral). */
    if(l.id==="joran" && !joranOk) return {lage:l.id, quelle:quelle+", ohne Joran-Zeichen", mix};
    return {lage:l.id, quelle, mix}; };
  const vonBoden = (d, quelle, mix) => !d ? null : !BODEN[d.id] ? ohne(quelle, d.name)
    : BODEN[d.id]==="joran" && !joranOk ? ohne(quelle, "Nordwest am See, ohne Zeichen für Joran") : {lage:BODEN[d.id], quelle, mix};
  let r = null;
  let art = "messung", kamm = false;   /* kamm: Lage aus der Messung auf dem Chasseral oder aus Regel E */
  if(nc && nc.eOk){ r = {lage:"joran", quelle:"Upwind-Signal (Cressier)", mix:x.mixM}; kamm = true; }
  else if(nc && (nc.trusted||[]).length){
    const t = nc.trusted.find(z=>z.u && z.u.sys) || nc.trusted[0], q = `Upwind-Signal (${t.up.name})`;
    if(stark(x.kammM)){ r = vonKamm(x.kammM, `Messung Chasseral, ${q}`, x.mixM); kamm = true; }
    else if(t.u && t.u.sys && BODEN[t.u.sys.id]) r = {lage:BODEN[t.u.sys.id], quelle:q, mix:x.mixM};
  }
  if(!r && stark(x.kammM)){ r = vonKamm(x.kammM, "Messung Chasseral", x.mixM); kamm = true; }
  /* Seemessung vor der Prognose (v35, Besitzer 14.11.: «Messung, dann Regeln, dann Prognose»). Die Lage von jetzt kommt aus
     der Messung, die Prognose fürs Zeitfenster zeigt der Regler. eval/kette.cjs, 16.10.–13.11., Lage der laufenden Stunde
     richtig, wenn nur der See misst: 76 % statt 54 % (Entwicklung 83/60, Holdout 56/44, 11.–13.11. 60/20; 11 Tage).
     Ergibt der See keine Lage (Nordwest ohne Joran-Zeichen), geht es mit der Prognose weiter. Nur wenn der Chasseral misst
     (schwach): Fehlt er, trennt erst die Kammprognose Nordlage von Bise und Süd von West (ohne Chasseral trifft die Seemessung
     Süd 0 %, Nordlage 4 %, eval/windbild.cjs --pruefen). */
  let seeOhne = null;
  if(!r && x.kammM && x.kammM.kn!=null){
    const f = (x.lake||[]).filter(z=>z.fresh && z.last && z.last.dir!=null && z.last.mean>=3).sort((a,b)=>b.last.mean-a.last.mean)[0];
    const b = f ? vonBoden(dirOf(f.last.dir), `Seemessung ${f.L.name}`, x.mixM) : null;
    if(b && b.lage) r = b; else seeOhne = b;
  }
  if(!r && stark(x.kammP)){ r = vonKamm(x.kammP, "Prognose, Wind auf dem Chasseral", x.mixP); art = "prognose"; }
  if(!r && x.s && x.s.top && x.s.top.d!=null && x.s.top.v>=3){ r = vonBoden(dirOf(x.s.top.d), "Prognose im Zeitfenster", x.mixP); art = "prognose"; }
  if(!r && seeOhne){ r = seeOhne; art = "messung"; }
  if(!r && !(x.kammM && x.kammM.kn!=null)){
    const f = (x.lake||[]).filter(z=>z.fresh && z.last && z.last.dir!=null && z.last.mean>=3).sort((a,b)=>b.last.mean-a.last.mean)[0];
    if(f) r = vonBoden(dirOf(f.last.dir), `Seemessung ${f.L.name}`, x.mixM);
  }
  /* Bise am See geht vor (v32, Besitzer 14.11.): Messen Vingelz und Ipsach beide frisch Bise (Sektor «bise» am Boden, je ab
     regeln.seeBiseMin kn), gilt Bise, auch wenn der Chasseral West, Süd oder Nordwest misst. Die Bise liegt dann unter einer
     Inversion, darüber weht ein anderer Wind (14.11., 10–12 Uhr: See 5–8 kn O, Chasseral 12–17 kn S bis W, stabil).
     Nordlage und Südost bleiben: Bei diesen Lagen kommt der Wind am See ohnehin aus Nordost (Muster passt).
     Regel E und ein Upwind-Signal mit anderer Lage (West, Süd, Südost, Joran) gehen weiter vor: Dann kommt Wind, der die
     Bise ablöst. Ein Signal für Bise oder Nordlage (Grenchen, Wynau) blockiert die Regel nicht (Review v32, A1).
     Die Regel greift auch gegen die Kammprognose und die Prognose am Boden, wenn der Chasseral schwach misst oder fehlt. Im Archiv 16.10.–14.11. greift die
     Regel bei der Einführung an 13 von 2255 Zehnminutenwerten, 10 davon am 14.11.; nie foilbar (höchstens 8.5 kn).
     eval/windbild.cjs --pruefen prüft sie auf den Entwicklungstagen. */
  const signal = !!(nc && (nc.eOk || (nc.trusted||[]).some(t=>t.u && t.u.sys && !["bise","n"].includes(t.u.sys.id))));
  if(r && !signal && ["west","sued","joran"].includes(r.lage)){
    const see = ["vin","ips"].map(id=>(x.lake||[]).find(z=>z.L && z.L.id===id));
    const bise = z => !!(z && z.fresh && z.last && z.last.dir!=null && z.last.mean>=(R.seeBiseMin ?? 4) && dirOf(z.last.dir).id==="bise");
    if(see.every(bise)){
      const k = stark(x.kammM) ? x.kammM : null;
      r = {lage:"bise", quelle:"Seemessung Vingelz und Ipsach", mix:false, see:true, ueber:k ? {name:SEKNAME[sec8(k.dir)], kn:Math.round(k.kn)} : null};
      art = "messung"; kamm = false; }   /* Lage vom See: der Regler schreibt sie nicht fort (nur jetzt) */
  }
  if(!r) return {lage:null, vk:null, quelle:"", grund:"Lage von heute noch offen.", art:null, unsicher:false, kamm:false};
  const unsicher = !kamm && !!x.kammFehlt;
  if(!r.lage) return {lage:null, vk:null, quelle:r.quelle, art, unsicher, kamm,
    grund:`${art==="messung" ? "Jetzt" : "Heute"} ${r.was}: Dafür gibt es noch kein Windbild.`};
  const l = lagen.find(z=>z.id===r.lage); let vk = null;
  if(r.lage==="joran") vk = x.jc && x.jc.bnOk ? "front" : x.monat>=5 && x.monat<=8 ? "abend" : "front";
  else if(l && l.vars.length>1){ const v = l.vars.find(z=>z.schicht===(r.mix===false ? "stabil" : "gemischt")); vk = v ? v.key : l.vars[0].key; }
  return {lage:r.lage, vk, quelle:r.quelle, grund:"", art, unsicher, kamm, ueber:r.ueber || null, seeBise:!!r.see};
}
/* Regler: Lage einer kommenden Stunde, in drei Phasen (v35, Besitzer 14.11.: «kurzfristig führt die Messung, dann die
   Kombination, ab 24 h die Modelle»). jetzt: Lage aus der Messung ({lage, vk, kamm}) oder null, p0 / ph: vorwahl() aus der
   Prognose für jetzt und für die Stunde h. West und Süd zählen als eine Lage: Die Prognose trennt sie nicht.
   1. Die Messung führt FUEHRT Stunden, gleich was die Prognose sagt: so lange, wie sie die Prognose nachweislich schlägt.
   2. Danach, bei einer Lage vom Chasseral (kamm), seit v60 (Besitzer 11.12.: «Ist die fortgeschriebene Messung besser als das
      Modell, diese anzeigen, sonst das Modell»): Joran, Nord und Südost gehen an die Prognose (KURZLAGE, sie halten selten
      länger). West, Süd und Bise: Messung, bis die Prognose eine andere Lage nennt; ab dieser Stunde gilt die Prognose für
      alle späteren Stunden (schon = sie hat früher übernommen): ein Wechsel, kein Zurück. Bei einer Lage nur aus der
      Seemessung oder dem Upwind-Signal gilt die Prognose.
   3. Ab +24 h (Startseite «Nächste 4 Tage») nur noch die Modelle.
   eval/kette.cjs, 16.10.–13.11., Soll: Lage aus der Messung zur Zielstunde, Lage richtig nach +1/+2/+3/+6 h:
     Chasseral (312 Std.): Prognose 75/76/76/77 %, Regler 88/85/85/78 % (95 % über Tage für +1 h: +5…+21 Punkte).
     nur See (53 Std., 11 Tage): Prognose 55/58/57/59 %, fortgeschrieben 1 h 62 %, 3 h 48 %, 6 h 54 %; auf Holdout und
     neuen Tagen schon ab +1 h nicht besser. Darum FUEHRT.see = 0: Der See bestimmt nur die Lage von jetzt.
   v60, Lage richtig in % (Soll: Lage auf dem Chasseral, unter kammMin «schwach»; Lauf, den die App um t0 hat), heutige Regel
   → v60 nach +3–4/5–6/7–9/13–18/19–24 h, 425 Startstunden: Entwicklung 16.10.–5.11. 77/71/67/63/66 → 79/78/74/68/68;
   6.–13.11. (148 Startstunden) 94/90/83/74/74 → 99/99/98/87/79. Regler mit mehr als einem Wechsel Messung/Prognose:
   30 % → 0 %. Ohne h (ältere Aufrufe) gilt Phase 2 wie ab +3 h. p0 braucht die Regel seit v60 nicht mehr. */
const FUEHRT = {kamm:2, see:0}, KURZLAGE = new Set(["joran","nord","suedost"]);
const wsGleich = (a, b) => (a==="sued" ? "west" : a)===(b==="sued" ? "west" : b);
/* Übernimmt die Prognose zur Stunde h? Nach FUEHRT.kamm sofort bei Joran, Nord und Südost, sonst sobald sie eine andere Lage nennt */
const nimmtUeber = (jetzt, ph, h) => h>FUEHRT.kamm && (KURZLAGE.has(jetzt.lage) || (!!(ph && ph.lage) && !wsGleich(ph.lage, jetzt.lage)));
function mischLage(jetzt, p0, ph, h, schon){
  const nurSee = !!(jetzt && jetzt.lage && jetzt.kamm===false);
  if(jetzt && jetzt.lage && h!=null && h<=FUEHRT[nurSee ? "see" : "kamm"]) return {lage:jetzt.lage, vk:jetzt.vk, aus:"messung"};
  if(nurSee && h!=null) return ph && ph.lage ? {lage:ph.lage, vk:ph.vk, aus:wsGleich(ph.lage, jetzt.lage) ? "prognose" : "wechsel"} : {lage:null, vk:null, aus:"prognose"};
  const prog = ph && ph.lage ? {lage:ph.lage, vk:ph.vk, aus:"prognose"} : {lage:null, vk:null, aus:"prognose"};
  if(!(jetzt && jetzt.lage)) return prog;
  if(!schon && !nimmtUeber(jetzt, ph, h==null ? FUEHRT.kamm+1 : h)) return {lage:jetzt.lage, vk:jetzt.vk, aus:"messung"};
  /* übernommen: «wechsel», wenn die Prognose eine andere Lage nennt; ueber = Quote der Prognose nach der Übernahme */
  return Object.assign(prog, {aus:prog.lage && !wsGleich(prog.lage, jetzt.lage) ? "wechsel" : "prognose", ueber:true});
}
/* Stärke einer kommenden Stunde: Messung jetzt und Modell gemischt, Gewicht der Messung exp(−h/tau). Nie unter dem Modell:
   Ein verpasster Abend wiegt schwerer als ein Fehlalarm (eval/lage-vorlauf.cjs: so erkennt der Regler an Ipsach ab 12 kn
   bis +6 h mehr Stunden als das Modell, auf Kosten von etwas mehr Fehlalarmen in den ersten Stunden). m, p: {kn, dir} oder null. */
function mischKn(m, p, h, tau){
  if(!p) return h<=1 && m ? {kn:m.kn, dir:m.dir, w:1} : null;
  if(!m) return {kn:p.kn, dir:p.dir, w:0};
  const w = Math.exp(-h/(tau||2.5)), r = mittel([{kn:m.kn*w, dir:m.dir}, {kn:p.kn*(1-w), dir:p.dir}]);
  return {kn:Math.max(w*m.kn+(1-w)*p.kn, p.kn), dir:r && (w*m.kn+(1-w)*p.kn)>0 ? r.dir : p.dir, w};
}
/* Wie oft stimmt die Lage nach h Stunden? v = vorlauf aus data/windbild.json. aus = "messung" (Messung fortgeschrieben),
   "regler" (Prognose, nachdem sie die Messung abgelöst hat) oder sonst (Prognose ohne gemessene Lage). Seit v60 aus v.regler:
   Trefferquote dessen, was der Regler zeigt (m: Messung, p: Prognose nach der Übernahme; eval/lage-vorlauf.cjs, Entwicklungstage,
   seit v61 monoton fallend geglättet); ohne v.regler wie bis v59 (fortgeschrieben: lange Reihe des Chasseral je Lage).
   start = gemessene Lage vom Chasseral, mit der der Regler beginnt (v61, Review): Die Quote ist nie höher als die lange Reihe
   dieser Lage nach h, höchstens FUEHRT.kamm Stunden. In den ersten Stunden zeigt der Regler jede Lage vom Chasseral, die lange
   Reihe passt dort genau (Südost +1 h 71 % statt der gemeinsamen 85 %); danach steigt die Zahl so nie, sie sinkt oder bleibt
   (Besitzer 11.12.: «verwirrend, wenn die Wahrscheinlichkeit sinkt und steigt»). Zwischen den Vorlaufzeiten linear. */
function quote(v, aus, lage, h, start){
  if(!v || !v.leads) return null;
  const L = v.leads, bei = (a, x) => { if(!a) return null; if(x<=L[0]) return a[0];
    for(let i=1;i<L.length;i++) if(x<=L[i]){ const p = a[i-1], q = a[i]; return p==null || q==null ? (q ?? p) : Math.round(p+(q-p)*(x-L[i-1])/(L[i]-L[i-1])); }
    return a[a.length-1]; };
  const R = v.regler, q = bei(aus==="messung" ? (R ? R.m : v.fort && v.fort[lage]) : aus==="regler" ? (R ? R.p : v.prog) : v.prog, h);
  const kappe = R && start && v.fort ? bei(v.fort[start], Math.min(h, FUEHRT.kamm)) : null;
  return q==null || kappe==null ? q : Math.min(q, kappe);
}
/* Stärke als Mittel, Richtung als Vektormittel */
function mittel(rs){
  let u = 0, v = 0, s = 0, n = 0;
  rs.forEach(r=>{ if(r.kn==null || r.dir==null) return; const k = r.dir*Math.PI/180; u -= r.kn*Math.sin(k); v -= r.kn*Math.cos(k); s += r.kn; n++; });
  return n ? {kn:s/n, dir:(Math.atan2(-u,-v)*180/Math.PI+360)%360} : null;
}
function heute(){
  const day = localDay(0), hour = C.localHour(), [h0,h1] = WINS[S.win], now = new Date();
  const x = {monat:+day.slice(5,7), lake:C.lakeNow(LK, S), mixP:null, mixM:null, kammFehlt:true};
  const R = Object.assign({lapseMin:4}, DATA.regeln || {});
  /* Restprognose wie auf der Startseite (restAb in live.js): vergangene Stunden wählen keine Lage mehr */
  try{ if(D && D.models && Object.keys(D.models).length) x.s = summarize(D.models, day, S, D.jura, {ab:restAb(hour)}); }catch(e){}
  try{ if(D && D.stations && hour>=h0-2 && hour<=h1) x.nc = C.nowcast(D.stations, S, undefined, LK); }catch(e){}
  try{ if(D && D.jura){ x.jc = C.joranCheck(D.jura, day, S, 0);
    const rs = []; for(let hr=h0; hr<=h1; hr++){ const j = D.jura[day+"T"+String(hr).padStart(2,"0")+":00"]; if(j) rs.push({kn:j.cv, dir:j.cd}); }
    x.kammP = mittel(rs); } }catch(e){}
  try{ const hd = D && D.hoehe ? C.hoeheDay(D.hoehe, day, S) : null; if(hd) x.mixP = hd.coupled; }catch(e){}
  try{ const c = D && D.stations && D.stations.cha;
    if(c && !c.err && C.fresh(c.rows, now)){
      /* nur Werte der letzten halben Stunde: Bei einer Lücke in der Reihe zählen ältere nicht mit */
      x.kammM = mittel(c.rows.slice(-3).filter(r=>now-r.t<=35*60000).map(r=>({kn:r.mean, dir:r.dir})));
      x.kammFehlt = !x.kammM;
      const lp = C.lapseRate(D.stations, UPWIND.find(u=>u.abk==="cha"), UPWIND.find(u=>u.abk==="crm"), now);
      if(lp!=null) x.mixM = lp>=R.lapseMin; } }catch(e){}
  const r = vorwahl(x); r.nc = x.nc || null;
  /* Abendlage neben der Lage vom See (v36): Kommt die Lage von jetzt aus der Seemessung (Chasseral schwach), steht die Lage
     fürs Zeitfenster aus der Prognose daneben, wenn sie abweicht. Nur Anzeige, der Regler bleibt. eval/kette.cjs, 16.10.–13.11.,
     Soll: Lage aus der Messung je Stunde 16–21: weicht sie ab, trifft die Fensterprognose 71 %, die Lage vom See 15 %
     (140 Paare, 24 Stunden, 6 Tage; Holdout 40 % zu 0 %, 2 Tage). Gemessen 8–21 Uhr: davor und nach dem Fenster nichts. */
  /* nur bei schwachem Chasseral: Misst er stark (Bise am See, «darüber …»), zeigt die Kopfzeile den Wind darüber; fehlt er, ist die Lage unsicher */
  if(r.lage && r.art==="messung" && !r.kamm && /^Seemessung/.test(r.quelle) && x.kammM && !r.ueber && !r.unsicher && hour>=8 && hour<=h1){
    const p = vorwahl({monat:x.monat, s:x.s, kammP:x.kammP, jc:x.jc, mixP:x.mixP});
    if(p.lage && !wsGleich(p.lage, r.lage)){ const l = DATA.lagen.find(z=>z.id===p.lage);
      r.fenster = {lage:p.lage, name:p.lage==="west" || p.lage==="sued" ? "West oder Süd" : p.lage==="joran" ? joranName(p) : l ? l.name : p.lage,
        wort:{abend:"Abend", nami:"Nachmittag", tag:"Später"}[S.win] || "Später"}; }
  }
  return r;
}
/* Lage einer kommenden Stunde aus der Prognose. Die Kammprognose ICON-CH2 zeigt Süd als Südwest: aus der Prognose gewählt
   trifft Süd 0 %, West 71 %, Bise 96 %, Nordlage 80 % (eval/windbild-stunde.cjs, 16.10.–5.11., mit regeln.kammFaktor). Darum
   heissen West und Süd aus der Prognose zusammen «West oder Süd» und zeigen das Muster von West. */
const MOD_SPOTS = ["vin","ips"];
function modellAm(id, key){
  const pts = [];
  MODELS.forEach(m=>{ const sp = D && D.models[m.id] && D.models[m.id].find(z=>z.id===id); const i = sp && sp.idx[key];
    if(i!=null && sp.h.ws[i]!=null && sp.h.wd[i]!=null) pts.push({kn:sp.h.ws[i], dir:sp.h.wd[i]}); });
  return mittel(pts);
}
function stundeKey(h){ const t = new Date(Date.now()+h*3600e3); return {t, day:C.dayOfDate(t), hr:C.localHour(t), key:C.dayOfDate(t)+"T"+String(C.localHour(t)).padStart(2,"0")+":00"}; }
function prognoseLage(h){
  const T = stundeKey(h), R = Object.assign({lapseMin:4}, DATA.regeln || {});
  const x = {monat:+T.day.slice(5,7)};
  const ref = {}; MOD_SPOTS.forEach(id=>{ const m = modellAm(id, T.key); if(m) ref[id] = m; });
  const sm = mittel(Object.values(ref)); if(sm) x.s = {top:{d:sm.dir, v:sm.kn}};
  try{ const j = D && D.jura && D.jura[T.key]; if(j && j.cv!=null) x.kammP = {kn:j.cv, dir:j.cd}; }catch(e){}
  try{ if(D && D.jura) x.jc = C.joranCheck(D.jura, T.day, S, 0); }catch(e){}
  try{ const H = D && D.hoehe, i = H ? H.time.indexOf(T.key) : -1;
    if(i>=0 && H.temperature_2m[i]!=null && H.temperature_850hPa[i]!=null) x.mixP = (H.temperature_2m[i]-H.temperature_850hPa[i])/C.HOEHE.dz>=R.lapseMin; }catch(e){}
  return {r:vorwahl(x), ref, T};
}
/* Hat die Prognose eine gemessene Lage vom Chasseral schon vor der Stunde h abgelöst? (v60: ein Wechsel, kein Zurück) */
function uebernommen(j, h){
  if(!j || !j.lage || !j.kamm) return false;
  for(let x=FUEHRT.kamm+1; x<h; x++) if(nimmtUeber(j, prognoseLage(x).r, x)) return true;
  return false;
}
/* Regler: Lage und Stärke einer kommenden Stunde aus Messung und Prognose (mischLage, mischKn). h0 = Ergebnis von heute() */
function stunde(h, h0){
  const P = prognoseLage(h);
  /* gemessene Lage von jetzt; wie lange sie führt, entscheidet mischLage (Chasseral und Regel E: FUEHRT.kamm, sonst
     FUEHRT.see). Die Quote «fortgeschrieben» gilt nur für Lagen vom Chasseral (lange Reihe). */
  const j = h0 && h0.lage && h0.art==="messung" ? {lage:h0.lage, vk:h0.vk, kamm:!!h0.kamm && !h0.unsicher} : null;
  const m = mischLage(j, null, P.r, h, uebernommen(j, h));   /* p0 (Prognose für jetzt) braucht mischLage seit v60 nicht mehr */
  const r = {lage:m.lage, vk:m.vk, aus:m.aus, T:P.T, ref:{}};
  if(m.aus!=="messung" && (r.lage==="west" || r.lage==="sued")){ r.lage = "west"; r.vk = "mix"; r.westSued = true; }
  const tau = DATA.vorlauf && DATA.vorlauf.tau;
  MOD_SPOTS.forEach(id=>{ const n = jetzt(id), k = mischKn(n && n.mean!=null && n.dir!=null ? {kn:n.mean, dir:n.dir} : null, P.ref[id] || null, h, tau); if(k) r.ref[id] = k; });
  r.quote = r.lage && !(m.aus==="messung" && !j.kamm) ? quote(DATA.vorlauf, m.ueber ? "regler" : m.aus, m.lage, h, j && j.kamm ? j.lage : null) : null;
  return r;
}

/* ---------- Zustand ---------- */
const V_KEY = "joran.windbild.v1";
const ST = {type:"west", vk:{}, view:"bucht", h:0};
try{ const v = localStorage.getItem(V_KEY); if(v && VIEWS[v]) ST.view = v; }catch(e){}
let DATA = null, LOADING = false, FAILED = 0, HEUTE = {lage:null, vk:null, quelle:"", grund:"", art:null, unsicher:false};
/* Was die Karte gerade zeigt: Lage (null = keine erkannt) und die Werte, an denen das Muster ausgerichtet wird */
let BILD = {art:"typisch", lage:null, ref:{}, name:""};
let el = null, mapEl = null, base = null, flow = null, bctx = null, fctx = null, drawn = "", visible = false, raf = 0;
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const isDark = () => { const t = document.documentElement.getAttribute("data-theme"); return t ? t==="dark" : matchMedia("(prefers-color-scheme: dark)").matches; };
const lageOf = () => DATA.lagen.find(l=>l.id===ST.type) || DATA.lagen[0];
const varOf = () => { const l = lageOf(); return l.vars.find(v=>v.key===ST.vk[l.id]) || l.vars[0]; };
/* typischer Wert eines Spots = sein Stützpunkt in dieser Lage */
const typ = id => { const a = varOf().a.find(z=>z[0]===id); return a ? {dir:a[1], kn:a[2], m:!!a[3]} : null; };
const jetzt = id => { const z = C.lakeNow(LK, S).find(q=>q.L.id===id); return z && z.fresh && z.last ? z.last : null; };
/* Station jetzt: Mittel der Werte der letzten halben Stunde, nur wenn frisch */
const SEE_X = new Set(C.LAKE_X.map(L=>L.id));
function station(abk){
  const d = SEE_X.has(abk) ? C.seeStation(LK, abk) : (D && D.stations && D.stations[abk]) || EXTRA[abk], now = new Date();
  if(!d || d.err || !d.rows || !d.rows.length || !C.fresh(d.rows, now)) return null;
  const m = mittel(d.rows.slice(-3).filter(r=>now-r.t<=35*60000).map(r=>({kn:r.mean, dir:r.dir})));
  return m ? Object.assign(m, {gust:d.rows[d.rows.length-1].gust, t:d.rows[d.rows.length-1].t}) : null;
}
/* gemessene Stützpunkte live: Seestationen und die Stationen, die in data/windbild.json gemessen sind */
function liveRef(){
  const ref = {};
  ["vin","ips"].forEach(id=>{ const n = jetzt(id); if(n && n.mean!=null && n.dir!=null) ref[id] = {kn:n.mean, dir:n.dir}; });
  ["cha","crm","gre","coy","neu"].forEach(a=>{ const m = station(a); if(m) ref[a] = {kn:m.kn, dir:m.dir}; });
  /* weitere Seestationen: Die Messung ersetzt den geschätzten Stützpunkt in ihrer Nähe (pt, z. B. Biel Hafen → Nidau) */
  C.LAKE_X.forEach(L=>{ const m = station(L.id); if(m && m.kn!=null && m.dir!=null) ref[L.pt] = {kn:m.kn, dir:m.dir}; });
  return ref;
}
/* weitere Seestationen mit dem Wind von jetzt (Mittel der letzten halben Stunde), ohne die Spots (eigene Liste) */
const seeX = () => C.LAKE_X.filter(L=>!SPOTS_KARTE.some(sp=>sp.id===L.id)).map(L=>({id:L.id, name:L.name, ll:L.ll, w:station(L.id), sig:"", voll:`${L.name} (Seestation, ${L.role})`}))
  .filter(z=>z.w);

/* ---------- Feld: Stützpunkte, Interpolation mit inversen Distanzen (kein Strömungsmodell) ---------- */
let ANCH = [], W = 0, Hh = 0, DPR = 1, GW = 0, GH = 0, GU = null, GV = null, parts = [];
/* Zoom mit zwei Fingern (oder Trackpad, Ctrl + Mausrad): Z hält Massstab (1 bis ZMAX) und Mitte in km. Während der Geste
   verschiebt und vergrössert CSS die gezeichnete Karte (G), beim Loslassen zeichnet fit() sie im neuen Ausschnitt scharf neu. */
const ZMAX = 8;
let ZMIN = 1;
/* Was die Karte gerade zeigt: der gewählte Ausschnitt, herausgezoomt der grössere (See, Region) nach der Detailstufe von fit() */
const ansicht = () => Z && Z.s<1 ? ["region","see","bucht"][T.z] : ST.view;   /* herauszoomen bis die ganze Region im Bild ist (fit setzt den Wert je Ausschnitt) */
let Z = null, G = null;
const T = {cx:0, cy:0, k:1, z:2}, CELL = 3;
/* Muster an Werte von jetzt oder aus dem Modell anpassen: Punkte mit eigenem Wert übernehmen ihn, die übrigen werden mit dem
   Verhältnis jetzt/typisch und der Drehung der nahen Punkte angepasst (gewichtet nach inverser Distanz). Ohne Werte bleibt das Muster typisch. */
const drehung = (a, b) => ((a-b+540)%360)-180;
/* Höhenlage: Punkte auf Jurakamm und Jurahöhen (Bezug Chasseral in eval/windbild.vorlage.json) gehen nur mit dem Chasseral,
   Punkte am See und im Flachland nur mit den Stationen unten. So wird kein geschätzter Punkt stärker als die stärkste Messung
   seiner Höhenlage (dieselbe Regel, die eval/windbild.cjs --pruefen für die Datei verlangt). */
const HOCH = new Set(["cha","mag","pla","val","son","pery","twb","frin","tlx"]);
function ausrichten(a, ref){
  const pts = a.filter(z=>ref[z[0]] && PT[z[0]]).map(z=>{ const r = ref[z[0]], [x,y] = km(PT[z[0]]);
    return {x, y, hoch:HOCH.has(z[0]), kn:r.kn, f:Math.max(0.15, Math.min(4, r.kn/Math.max(z[2], 2))), dd:r.kn>=2 && z[2]>=2 ? drehung(r.dir, z[1]) : null}; });
  if(!pts.length) return a;
  const maxKn = hoch => { const m = pts.filter(q=>q.hoch===hoch).map(q=>q.kn); return m.length ? Math.max(...m) : null; };
  return a.map(z=>{
    const r = ref[z[0]]; if(r) return [z[0], Math.round(r.dir)%360, Math.round(r.kn*10)/10, 1];
    if(!PT[z[0]]) return z;
    const hoch = HOCH.has(z[0]), nah = pts.filter(q=>q.hoch===hoch);
    if(!nah.length) return [z[0], z[1], z[2], 0];
    const [x,y] = km(PT[z[0]]); let sf = 0, sw = 0, su = 0, sc = 0;
    nah.forEach(q=>{ const w = 1/((x-q.x)**2+(y-q.y)**2+0.5); sf += q.f*w; sw += w;
      /* Drehung als Vektor mitteln: Werte nahe ±180° heben sich sonst gegenseitig auf */
      if(q.dd!=null){ su += w*Math.sin(q.dd*Math.PI/180); sc += w*Math.cos(q.dd*Math.PI/180); } });
    const rot = su||sc ? Math.atan2(su, sc)*180/Math.PI : 0;
    const kn = Math.min(z[2]*sf/sw, maxKn(hoch));
    return [z[0], Math.round((z[1]+rot+720)%360)%360, Math.round(kn*10)/10, 0];
  });
}
function setAnchors(){
  if(nurMessfeld()){ ANCH = messAnker(); return; }
  const a = BILD.art==="typisch" ? varOf().a : ausrichten(varOf().a, BILD.ref);
  ANCH = a.filter(z=>PT[z[0]]).map(([p,d,s,m])=>{ const [x,y] = km(PT[p]), r = d*Math.PI/180; return {x, y, u:-s*Math.sin(r), v:-s*Math.cos(r), m:!!m}; });
  /* Ausschnitt Region, Wind von jetzt: alle gemessenen Stationen der Region tragen das Feld mit, damit es weit weg vom See
     auf Messungen beruht und nicht nur das Muster der Bucht fortschreibt. Dazwischen bleibt es geschätzt. */
  const da = new Set(a.map(z=>z[0]));
  Object.entries(regionRef()).forEach(([abk, w])=>{ if(da.has(abk)) return;
    const [x,y] = km(STAT[abk]), r = w.dir*Math.PI/180; ANCH.push({x, y, u:-w.kn*Math.sin(r), v:-w.kn*Math.cos(r), m:true}); });
}
/* Feld ohne Muster (v61, Besitzer 12.12.: «Die Karte soll den Wind immer anzeigen. Für jetzt sind die Live-Daten der
   Messstationen die Grundlage»): Gibt es kein geprüftes Muster (keine Lage erkannt, oder Nordwest ohne Regel E, ohneBild),
   tragen die Werte allein das Feld: jetzt alle frisch messenden Stationen (Vingelz, Ipsach, weitere Seestationen, Stationen
   der Region), im Regler die Werte an Vingelz und Ipsach (Messung und Modell gemischt) und das Modellmittel vor La Neuveville.
   Die Stationen auf dem Jura (JURA_ST: Kamm und Hochtäler) tragen das Feld nicht mit, ihre Punkte bleiben: Gerade ohne
   Muster weht auf dem Kamm oft ein anderer Wind als am See (Nordwest auf dem Chasseral, am See West oder kein Wind, v50);
   mit dem Chasseral im Feld stand vor La Neuveville sonst der Kammwind. Dazwischen inverse Distanzen (fieldAt), also
   schematisch; Spots ohne Messung bekommen daraus keinen Wert (spotsGeschaetzt). Bis v60 zeigte die Karte dann nur die
   Messpunkte, kein Feld. */
const nurMessfeld = () => !BILD.lage || ohneBild();
const JURA_ST = new Set(["cha","chm","cdf","fre","brl","coy"]);
function messAnker(){
  const A = [], add = (ll, w) => { if(!ll || !w || w.kn==null || w.dir==null) return;
    const [x,y] = km(ll), r = w.dir*Math.PI/180; A.push({x, y, u:-w.kn*Math.sin(r), v:-w.kn*Math.cos(r), m:true}); };
  if(ST.h>0){
    Object.entries(BILD.ref || {}).forEach(([id, w])=>add(PT[id], w));
    add(NEUV.ll, neuvAm(ST.h));
  } else if(BILD.art==="live"){
    ["vin","ips"].forEach(id=>{ const n = jetzt(id); if(n && n.mean!=null && n.dir!=null) add(PT[id], {kn:n.mean, dir:n.dir}); });
    C.LAKE_X.forEach(L=>add(L.ll, station(L.id)));
    Object.entries(regionRef()).forEach(([abk, w])=>{ if(!SEE_X.has(abk) && !JURA_ST.has(abk)) add(STAT[abk], w); });
  }
  return A;
}
/* gemessene Stationen der Region: im Ausschnitt Region mit Muster, ohne Muster in jedem Ausschnitt (messAnker) */
function regionRef(){
  if(BILD.art!=="live" || (ansicht()!=="region" && !nurMessfeld())) return {};
  const ref = {}; Object.keys(STAT).forEach(abk=>{ const m = station(abk); if(m && m.kn!=null && m.dir!=null) ref[abk] = m; });
  return ref;
}
function fieldAt(x, y){
  let su = 0, sv = 0, sw = 0;
  for(const a of ANCH){ const dx = x-a.x, dy = y-a.y, w = 1/(dx*dx+dy*dy+0.06), w2 = w*w; su += a.u*w2; sv += a.v*w2; sw += w2; }
  return sw ? [su/sw, sv/sw] : [0,0];
}
const toPx = ([x,y]) => [W/2+(x-T.cx)*T.k, Hh/2-(y-T.cy)*T.k];
const toKm = (px,py) => [T.cx+(px-W/2)/T.k, T.cy-(py-Hh/2)/T.k];
const P = ll => toPx(km(ll));
function fit(){
  const r = mapEl.getBoundingClientRect(); W = r.width; Hh = r.height; DPR = Math.min(2, window.devicePixelRatio||1);
  [base, flow].forEach(c=>{ c.width = Math.round(W*DPR); c.height = Math.round(Hh*DPR); });
  bctx.setTransform(DPR,0,0,DPR,0,0); fctx.setTransform(DPR,0,0,DPR,0,0);
  const box = v => { const V = VIEWS[v], [x0,y0] = km([V.lat[0],V.lon[0]]), [x1,y1] = km([V.lat[1],V.lon[1]]);
    return {x0, y0, x1, y1, k:Math.min(W/(x1-x0), Hh/(y1-y0))}; };
  const B = box(ST.view), R = box("region"), S2 = box("see");
  T.cx = (B.x0+B.x1)/2; T.cy = (B.y0+B.y1)/2; T.k = B.k;
  T.z = ST.view==="region" ? 0 : ST.view==="see" ? 1 : 2;
  if(Z){
    /* gezoomt: Mitte so begrenzen, dass der Ausschnitt im Rahmen bleibt; herausgezoomt (unter 1) ist der Rahmen die Region */
    const cl = (v, lo, hi) => lo>hi ? (lo+hi)/2 : Math.max(lo, Math.min(hi, v)), F = Z.s<1 ? R : B;
    T.k *= Z.s; const hw = W/2/T.k, hh = Hh/2/T.k;
    T.cx = Z.cx = cl(Z.cx, F.x0+hw, F.x1-hw); T.cy = Z.cy = cl(Z.cy, F.y0+hh, F.y1-hh);
    /* herausgezoomt zeichnet die Karte wie der grössere Ausschnitt (Neuenburgersee, Namen der Region) */
    /* Wechsel erst, wenn das Bild etwa so gross ist wie der See-Ausschnitt bzw. doppelt so gross */
    if(Z.s<1) T.z = Math.min(T.z, T.k > S2.k*1.25 ? 2 : T.k > S2.k*0.5 ? 1 : 0);
  }
  ZMIN = R.k/B.k;
}
function poly(ctx, pts){ ctx.moveTo(...P(pts[0])); for(let i=1;i<pts.length;i++) ctx.lineTo(...P(pts[i])); ctx.closePath(); }
function line(ctx, pts){ ctx.beginPath(); ctx.moveTo(...P(pts[0])); for(let i=1;i<pts.length;i++) ctx.lineTo(...P(pts[i])); }
function sample(px, py){
  const gx = px/CELL, gy = py/CELL, i = Math.max(0, Math.min(GW-2, Math.floor(gx))), j = Math.max(0, Math.min(GH-2, Math.floor(gy))), fx = gx-i, fy = gy-j;
  const o = j*GW+i, b = A => A[o]*(1-fx)*(1-fy)+A[o+1]*fx*(1-fy)+A[o+GW]*(1-fx)*fy+A[o+GW+1]*fx*fy;
  return [b(GU), b(GV)];
}
function drawBase(){
  const dark = isDark(), z = T.z, feld = ANCH.length>0;
  const K = dark ? {land:"#1b2229", lake:"#1c3345", shore:"#5a7a92", ridge:"rgba(120,138,155,.05)", crest:"rgba(190,205,218,.22)", canal:"rgba(120,165,195,.6)", ink:"rgba(228,235,240,.9)", inkL:"rgba(200,225,240,.85)", halo:"rgba(10,14,18,.75)"}
                 : {land:"#e6e9ec", lake:"#cfe3ef", shore:"#5f8199", ridge:"rgba(70,90,110,.055)", crest:"rgba(60,80,100,.25)", canal:"rgba(70,125,165,.7)", ink:"rgba(20,28,36,.88)", inkL:"rgba(20,60,90,.85)", halo:"rgba(255,255,255,.8)"};
  GW = Math.ceil(W/CELL)+1; GH = Math.ceil(Hh/CELL)+1; GU = new Float32Array(GW*GH); GV = new Float32Array(GW*GH);
  const off = document.createElement("canvas"); off.width = GW; off.height = GH;
  const octx = off.getContext("2d"), img = octx.createImageData(GW, GH);
  for(let j=0;j<GH;j++) for(let i=0;i<GW;i++){
    const [x,y] = toKm(i*CELL, j*CELL), [u,v] = fieldAt(x,y), c = col(Math.hypot(u,v)), o = j*GW+i;
    GU[o] = u; GV[o] = v; img.data[o*4] = c[0]; img.data[o*4+1] = c[1]; img.data[o*4+2] = c[2]; img.data[o*4+3] = 255;
  }
  octx.putImageData(img, 0, 0);
  const ctx = bctx; ctx.clearRect(0,0,W,Hh);
  ctx.fillStyle = K.land; ctx.fillRect(0,0,W,Hh);
  const ridges = z===0 ? RIDGES.concat(RIDGES_REGION) : RIDGES;
  /* breite Reliefschatten nur in der Region; in See und Bucht bleibt die Kammlinie (v58: weniger Schlieren) */
  if(z===0) ridges.forEach(r=>{ for(let k=6;k>=1;k--){ ctx.strokeStyle = K.ridge; ctx.lineWidth = r.w*k*T.k*0.12; ctx.lineCap = "round"; ctx.lineJoin = "round"; line(ctx, r.p); ctx.stroke(); } });
  ctx.imageSmoothingEnabled = true;
  /* Farbfeld über Land nur in See und Bucht; im Ausschnitt Region nur auf dem Bielersee (weiter weg trägt das Muster nicht) */
  /* Region: Neuenburger- und Murtensee zuerst, das Farbfeld liegt über der ganzen Karte (auch über Land und Jura) */
  if(z===0){ ctx.fillStyle = K.lake; [NEUSEE, MURTEN].forEach(L=>{ ctx.beginPath(); poly(ctx, L); ctx.fill(); }); }
  if(feld){ ctx.globalAlpha = dark ? 0.36 : 0.42; ctx.drawImage(off, 0, 0, GW*CELL, GH*CELL); ctx.globalAlpha = 1; }
  if(z===0){ ctx.strokeStyle = K.shore; ctx.lineWidth = 1; [NEUSEE, MURTEN].forEach(L=>{ ctx.beginPath(); poly(ctx, L); ctx.stroke(); }); }
  ctx.save(); ctx.beginPath(); poly(ctx, SHORE); poly(ctx, ISLAND); ctx.clip("evenodd");
  ctx.fillStyle = K.lake; ctx.fillRect(0,0,W,Hh); if(feld){ ctx.globalAlpha = 0.88; ctx.drawImage(off, 0, 0, GW*CELL, GH*CELL); } ctx.restore();
  ctx.strokeStyle = K.shore; ctx.lineWidth = 1.2; ctx.beginPath(); poly(ctx, SHORE); poly(ctx, ISLAND); ctx.stroke();
  ctx.strokeStyle = K.canal; ctx.lineWidth = 1.6; CANALS.forEach(c=>{ line(ctx, c); ctx.stroke(); });
  ctx.strokeStyle = K.crest; ctx.lineWidth = 1; ridges.forEach(r=>{ line(ctx, r.p); ctx.stroke(); });
  ctx.textBaseline = "middle"; ctx.textAlign = "center";
  const F = "-apple-system, BlinkMacSystemFont, system-ui, sans-serif";
  /* Namen nur, wo sie ganz ins Bild passen und weder einen Messpunkt, seine Beschriftung noch einen anderen Namen überdecken.
     Trägt eine Station den Namen schon (Twann, Erlach, Biel Hafen, Chasseral …), fällt der Ortsname weg (v58). */
  const sp = statPos(), tok = t => { const w = t.split(/[ \/]/)[0]; return w.length>3 ? w : t; };
  const used = sp.flatMap(b=>[[b.x-16, b.y-16, 32, 32]].concat(b.lx!=null ? [[b.lx, b.ly, b.lw, b.lh]] : []));   /* Abstand zu den Punkten */
  const benannt = new Set(sp.filter(b=>b.lx!=null).map(b=>tok(b.name)));
  LABELS.forEach(([n,lat,lon,zz,kind])=>{
    if(z<zz || (z===2 && kind==="peak") || (z>0 && kind==="lakeR") || benannt.has(tok(n))) return;
    const [x,y] = P([lat,lon]);
    ctx.font = kind==="lakeR" ? `italic 500 11px ${F}` : kind==="lakeB" ? `italic 600 14px ${F}` : kind==="lake" ? `italic 500 11.5px ${F}` : kind==="peak" ? `600 12px ${F}` : `500 11.5px ${F}`;
    const tw = ctx.measureText(n).width, box = [x-tw/2-3, y-9, tw+6, 18];
    if(box[0]<4 || box[0]+box[2]>W-4 || box[1]<4 || box[1]+box[3]>Hh-26) return;
    if(used.some(u=>box[0]<u[0]+u[2] && u[0]<box[0]+box[2] && box[1]<u[1]+u[3] && u[1]<box[1]+box[3])) return;
    used.push(box);
    ctx.lineWidth = 3; ctx.strokeStyle = K.halo; ctx.fillStyle = kind==="lakeB" || kind==="lake" || kind==="lakeR" ? K.inkL : K.ink;
    ctx.strokeText(n, x, y); ctx.fillText(n, x, y);
  });
  if(reduce() && feld) drawArrows(dark);
}
/* Ohne Bewegung: Pfeile im Raster statt Strömungslinien */
function drawArrows(dark){
  const ctx = bctx, st = Math.max(34, Math.min(W,Hh)/11), c = dark ? "rgba(255,255,255,.85)" : "rgba(15,25,35,.75)";
  ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 1.4;
  for(let py=st/2; py<Hh; py+=st) for(let px=st/2; px<W; px+=st){
    const [u,v] = sample(px,py), s = Math.hypot(u,v); if(s<1) continue;
    const L = Math.min(st*0.8, 6+s*1.1), ux = u/s, uy = -v/s, x0 = px-ux*L/2, y0 = py-uy*L/2, x1 = px+ux*L/2, y1 = py+uy*L/2;
    ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x1-ux*6-uy*3.5, y1-uy*6+ux*3.5); ctx.lineTo(x1-ux*6+uy*3.5, y1-uy*6-ux*3.5); ctx.closePath(); ctx.fill();
  }
}
/* Strömungslinien: laufen nur, solange die Karte im Bild ist, die Seite sichtbar ist und Bewegung erwünscht ist */
const newPart = () => ({x:Math.random()*W, y:Math.random()*Hh, age:Math.floor(Math.random()*80)});
function seed(){ parts = Array.from({length:Math.round(W*Hh/430)}, newPart); fctx.clearRect(0,0,W,Hh); }
function tick(){
  raf = 0;
  if(!visible || document.hidden || reduce() || !GU || !ANCH.length) return;
  fctx.globalCompositeOperation = "destination-in"; fctx.fillStyle = "rgba(0,0,0,0.89)"; fctx.fillRect(0,0,W,Hh);
  fctx.globalCompositeOperation = "source-over"; fctx.strokeStyle = isDark() ? "rgba(255,255,255,.78)" : "rgba(15,25,35,.45)"; fctx.lineWidth = 1.1; fctx.beginPath();
  for(const p of parts){
    const [u,v] = sample(p.x,p.y), s = Math.hypot(u,v), nx = p.x+u*0.075, ny = p.y-v*0.075;
    if(s>0.6){ fctx.moveTo(p.x,p.y); fctx.lineTo(nx,ny); }
    p.x = nx; p.y = ny; p.age++;
    if(p.age>90 || p.x<0 || p.y<0 || p.x>W || p.y>Hh || (s<0.6 && Math.random()<0.05)){ Object.assign(p, newPart()); p.age = 0; }
  }
  fctx.stroke();
  raf = requestAnimationFrame(tick);
}
function play(){ if(!raf && visible && !document.hidden && !reduce() && GU && ANCH.length) raf = requestAnimationFrame(tick); }

/* ---------- Anzeige ---------- */
const zeit = T => T ? `${T.day===localDay(0) ? "Heute" : T.day===localDay(1) ? "Morgen" : T.day} ${T.hr} Uhr` : "";
function inSee(px, py){ bctx.save(); bctx.setTransform(1,0,0,1,0,0); bctx.beginPath(); poly(bctx, SHORE); const r = bctx.isPointInPath(px, py); bctx.restore(); return r; }
function dot(dir, kn){ return `<svg viewBox="-10 -10 20 20" aria-hidden="true"><circle r="9.5" fill="${rgb(col(kn))}"/><g transform="rotate(${(dir+180)%360})"><path d="M0-6.5 L4.2 3 L0 .8 L-4.2 3Z" fill="#0b0f13"/></g></svg>`; }
/* Messpunkte (v58, Besitzer 11.12.: «Die Karte ist noch zu unübersichtlich»): ein System für alle Punkte. Jeder Punkt steht an
   seinem Ort, die Beschriftung daneben, nie über einem anderen Punkt. Vingelz und Ipsach zuerst und grösser, immer beschriftet
   (ohne Messung «–»), alle anderen nur mit Wert und nur mit Namen; passt der Name nicht, bleibt der Punkt ohne Beschriftung
   (Tippen zeigt den Wert). Kein Wert, kein Punkt.
   Ausschnitt Bucht: Vingelz, Ipsach, die weiteren Seestationen im Bild (Biel Hafen …), die Spots (herausgezoomt auch
   La Neuveville und St-Blaise). Ausschnitt See: dazu der Chasseral. Ausschnitt Region: die Upwind-Stationen, Mathod und
   St-Blaise; die Seestationen und Spots am Bielersee stehen in See und Bucht (in der Region liegen sie aufeinander), Erlach
   und Twann als Upwind-Stationen nur mit Signal. Ein Wert mit «~», dessen Punkt auf einem gemessenen liegt, fällt weg: Die
   Messung daneben sagt mehr (St-Blaise neben Neuchâtel).
   Nur gemessene Werte, keine typischen. Ausnahmen mit «~» und blassem Punkt: La Neuveville (Modellmittel) und die Spots ohne
   Messung (geschätzt aus dem Feld); ohne geprüftes Muster (nurMessfeld, v61) kommt das Feld aus den Messwerten selbst,
   die Spots ohne Messung bleiben dann ohne Wert.
   Im Regler: Vingelz und Ipsach aus Messung und Modell, La Neuveville aus dem Modell, Spots geschätzt, alle mit «~».
   Ein Signal ist orange hervorgehoben. */
const KURZ = {fre:"Bullet", cdf:"Chaux-de-Fonds", brl:"La Brévine", vin:"Vingelz", ips:"Ipsach"};
/* Spots ohne Messung: Wind aus dem Feld an ihrem Ort (Richtung, aus der er kommt), ohne erkannte Lage kein Wert */
function spotsGeschaetzt(ids){
  return SPOTS_KARTE.filter(sp=>ids.includes(sp.id)).map(sp=>{
    /* misst dort eine Seestation (gleiche id in LAKE_X) und ist der Wert frisch: Messung statt Schätzung */
    const m = SEE_X.has(sp.id) && !(ST.h>0) ? station(sp.id) : null;
    if(m) return {id:sp.id, name:sp.name, ll:sp.ll, w:m, sig:"", voll:`${sp.voll||sp.name}: Seestation, gemessen`, spot:true};
    let w = null; if(ANCH.length && !nurMessfeld()){ const [u,v] = fieldAt(...km(sp.ll)), kn = Math.hypot(u,v); w = {kn, dir:(Math.atan2(-u,-v)*180/Math.PI+360)%360}; }
    return {id:sp.id, name:sp.name, ll:sp.ll, w, sig:"", voll:`${sp.voll||sp.name}: Spot ohne Messung, geschätzt aus dem Windbild`, modell:true, est:true, spot:true};
  });
}
/* Vingelz und Ipsach: jetzt gemessen, im Regler Messung und Modell gemischt (BILD.ref) */
function hauptSpots(){
  return C.LAKE.map(L=>{
    if(ST.h>0){ const m = BILD.ref[L.id];
      return {id:L.id, name:L.name, ll:MARK[L.id], w:m ? {kn:m.kn, dir:m.dir} : null, sig:"", modell:true, haupt:true,
        voll:`${L.name} (${m && m.w>=0.1 ? "Messung und Modell" : "Modell"})`}; }
    const n = jetzt(L.id), ok = !!(n && n.mean!=null && n.dir!=null);
    return {id:L.id, name:L.name, ll:MARK[L.id], w:ok ? {kn:n.mean, dir:n.dir} : null, t:ok && n.t ? new Date(n.t) : null, sig:"", haupt:true,
      voll:ok && n.t ? `${L.name} (gemessen ${C.hhmm(new Date(n.t))})` : `${L.name} (keine Messung)`};
  });
}
function statPos(){
  if(!W) return [];
  const nc = HEUTE.nc, sig = abk => nc && (nc.eOk && abk==="crm" || nc.trusted.some(x=>x.up.abk===abk)) ? "on" : nc && nc.sig.some(x=>x.up.abk===abk) ? "near" : "";
  const vor = ST.h>0, sicht = ansicht();
  holeNeuv();
  /* La Neuveville: gemessen, sonst Modellmittel (im Regler für die gewählte Stunde), ohne Modellwert die Schätzung */
  const nv = neuvGemessen(vor) || (!vor && ohneBild() ? null : {id:"neuv", name:NEUV.name, ll:NEUV.ll, w:neuvAm(vor ? ST.h : 0), sig:"", voll:NEUV.voll, modell:true, spot:true});
  const neuv = nv && nv.w ? [nv] : spotsGeschaetzt(["neuv"]);
  let L;
  if(sicht==="bucht") L = hauptSpots().concat(neuv, spotsGeschaetzt(["wing","stbl"]), vor ? [] : seeX());
  else if(sicht==="see") L = hauptSpots().concat(vor ? [] : [{id:"cha", name:"Chasseral", ll:STAT.cha, w:station("cha"), sig:sig("cha"), voll:"Chasseral, Jurakamm 1594 m"}],
    neuv, vor ? [] : seeX().map(z=>Object.assign(z, {sig:sig(z.id)})), spotsGeschaetzt(["wing","stbl"]));
  else {
    if(!vor) holeExtra();
    L = vor ? [{id:"ips", name:"Ipsach", ll:MARK.ips, w:BILD.ref.ips ? {kn:BILD.ref.ips.kn, dir:BILD.ref.ips.dir} : null, sig:"", voll:"Ipsach (Messung und Modell)", modell:true}]
      : UPWIND.filter(u=>STAT[u.abk] && (!u.see || sig(u.abk))).map(u=>({id:u.abk, name:KURZ[u.abk]||u.name, ll:STAT[u.abk], w:station(u.abk), sig:sig(u.abk), voll:u.name}))
        .concat(ANZEIGE.map(a=>({id:a.abk, name:a.name, ll:STAT[a.abk], w:station(a.abk), sig:"", voll:a.voll})));
    L = L.concat(spotsGeschaetzt(["stbl"]));
  }
  return platziere(L.filter(s=>s.haupt || s.w));
}
/* Breite einer Beschriftung in px, gemessen in der Schrift der Beschriftung (CSS .wbstl, .wbstl.main) */
const SCHRIFT = "-apple-system, BlinkMacSystemFont, system-ui, sans-serif";
function breite(txt, haupt){ bctx.font = `600 ${haupt ? 13 : 12}px ${SCHRIFT}`; return Math.ceil(bctx.measureText(txt).width)+(haupt ? 16 : 10); }
function platziere(L){
  const im = L.map(s=>{ const [x,y] = P(s.ll); return Object.assign({x, y}, s); }).filter(s=>s.x>=0 && s.y>=0 && s.x<=W && s.y<=Hh);
  const out = im.filter(s=>!s.modell || s.haupt || !im.some(q=>!q.modell && Math.hypot(q.x-s.x, q.y-s.y)<20));
  /* Beschriftungen meiden alle Punkte, die Ecke mit dem Chasseral und unten die Zeile mit dem Stand */
  const used = out.map(s=>[s.x-11, s.y-11, 22, 22]).concat(eckeText() ? [[4, 4, breite(eckeText(), false)+8, 28]] : []);
  const unten = seeAlt() ? 40 : 26;   /* Zeile unten links, mit dem Hinweis auf die Seestationen oft zweizeilig */
  const fits = b => b[0]>=2 && b[0]+b[2]<=W-2 && b[1]>=2 && b[1]+b[3]<=Hh-unten && !used.some(u=>b[0]<u[0]+u[2] && u[0]<b[0]+b[2] && b[1]<u[1]+u[3] && u[1]<b[1]+b[3]);
  /* Reihenfolge: Vingelz und Ipsach, Signale, Spots, dann wie in der Stationsliste (Cressier, Chasseral, Neuchâtel, …) */
  const rang = s => s.haupt ? 0 : s.sig ? 1 : s.spot ? 2 : 3;
  out.slice().sort((a,b)=>rang(a)-rang(b)).forEach(s=>{
    const kn = s.w ? (s.modell ? "~" : "") + r0(s.w.kn) : "–";
    const txt = s.haupt && s.w ? `${s.name} ${kn} kn` : `${s.name} ${kn}`;
    const tw = breite(txt, s.haupt), th = s.haupt ? 22 : 18;
    const at = [[s.x+13, s.y-th/2], [s.x-13-tw, s.y-th/2], [s.x-tw/2, s.y+13], [s.x-tw/2, s.y-13-th],
      [s.x+13, s.y+th/2], [s.x-13-tw, s.y+th/2], [s.x+13, s.y-th*1.5], [s.x-13-tw, s.y-th*1.5]].map(o=>[o[0], o[1], tw, th]);
    let b = at.find(fits);
    /* Vingelz und Ipsach immer beschriften: passt nichts, dann rechts oder links neben dem Punkt, ganz im Bild */
    if(!b && s.haupt){ const r = at[0][0]+tw<=W-2 ? at[0] : at[1]; b = [Math.max(2, Math.min(W-2-tw, r[0])), Math.max(2, Math.min(Hh-unten-th, r[1])), tw, th]; }
    if(b){ used.push(b); Object.assign(s, {lx:b[0], ly:b[1], lw:tw, lh:th, txt}); }
  });
  return out.map(s=>Object.assign({lx:null, ly:null, txt:""}, s, {w:s.w}));
}
/* Der Chasseral liegt ausserhalb des Bildes (Bucht, oder gezoomt): sein Wind von jetzt steht dann in der Ecke, nur mit Messung */
function chaEcke(){
  if(ansicht()==="region") return false;
  const [x,y] = P(STAT.cha); return ansicht()==="bucht" || x<0 || y<0 || x>W || y>Hh;
}
function eckeText(){
  if(ST.h>0 || !chaEcke()) return "";
  const c = station("cha"); return c ? `Chasseral ${r0(c.kn)} kn ${card(c.dir)}` : "";
}
/* Weitere Seestationen (Biel Hafen, Mörigen, Twann, Erlach …) ohne frischen Wert: Abgerufen werden sie nur tagsüber
   (Worker proxy/wrangler.toml alle 10 Minuten von 4 bis 20 Uhr UTC: bis etwa 21:50, im Sommer 22:50), danach fallen ihre Punkte weg. Hat keine von ihnen einen Wert der letzten halben Stunde, nennt die Zeile unten
   die letzte Messung («weitere Seestationen bis 21:50»), damit die Punkte nicht stumm verschwinden (v59, Besitzer 11.12.). Fällt nur
   eine aus (Wingreis), bleibt es still: Dann liefern die anderen. Ergebnis: Uhrzeit der letzten Messung oder "" */
function seeAlt(){
  if(ST.h>0 || ansicht()==="region") return "";
  const x = C.LAKE_X.map(L=>C.seeStation(LK, L.id)).filter(d=>d && d.rows && d.rows.length);
  if(!x.length || C.LAKE_X.some(L=>station(L.id))) return "";
  const t = new Date(Math.max(...x.map(d=>+new Date(d.rows[d.rows.length-1].t))));
  return (C.dayOfDate(t)===localDay(0) ? "" : "gestern ") + C.hhmm(t);
}
/* Zeile unten links: Stand der Messung, was die Karte zeigt, Zeichen «~» (v58 statt «Schematisch · Tippen …» und der orangen Ecke) */
function stand(sp){
  if(ST.h>0) return nurMessfeld() && ANCH.length ? "Prognose · Feld aus den Werten an den Spots" : "Prognose";
  const t = hauptSpots().filter(s=>s.t).map(s=>+s.t), teile = [];   /* auch gezoomt und in der Region, wo sie nicht im Bild sind */
  if(t.length) teile.push(`Stand ${C.hhmm(new Date(Math.max(...t)))}`);
  if(nurMessfeld()) teile.push(ANCH.length ? "Feld aus Messungen" : "keine Messung");
  else if(BILD.lage && varOf().status==="s") teile.push("Muster geschätzt");
  if(sp.some(s=>s.modell && s.lx!=null)) teile.push("~ nicht gemessen");
  const alt = seeAlt(); if(alt) teile.push(`weitere Seestationen bis ${alt}`);
  return teile.join(" · ");
}
function badges(){
  const box = el.querySelector(".wbbadges"); let h = "";
  const grau = `<svg viewBox="-10 -10 20 20" aria-hidden="true"><circle r="9.5" fill="#8a8a8e"/></svg>`;
  const sp = statPos();
  /* Vingelz und Ipsach zuletzt: Ihre Punkte liegen oben, wenn sich Punkte berühren */
  sp.filter(s=>!s.haupt).concat(sp.filter(s=>s.haupt)).forEach(s=>{
    const k = (s.haupt ? " main" : "") + (s.sig ? " "+s.sig : "") + (s.est ? " est" : s.modell && !s.haupt ? " mod" : "");
    h += `<div class="wbst${k}" style="left:${s.x}px;top:${s.y}px" title="${esc(s.voll||s.name)}">${s.w ? dot(s.w.dir, s.w.kn) : grau}</div>`;
    if(s.lx!=null) h += `<div class="wbstl${k}" style="left:${s.lx}px;top:${s.ly}px">${esc(s.txt)}</div>`;
  });
  const ecke = eckeText(); if(ecke) h += `<div class="wbcorner">${esc(ecke)}</div>`;
  box.innerHTML = h;
  const nt = el.querySelector(".wbnote"); if(nt){ nt.textContent = stand(sp); nt.hidden = !nt.textContent; }
}
/* Ohne Lage: Liegt die angezeigte Stärke (Messung und Modell gemischt, nie unter dem Modell) an jedem Spot mit Wert unter
   3 kn, heisst das «kaum Wind», nicht «keine Lage erkennbar» */
const kaum = () => { const v = ["vin","ips"].map(id=>BILD.ref[id]).filter(Boolean); return v.length>0 && v.every(z=>z.kn<3); };
/* Name der Lage joran (v51, v54, Besitzer 11.12.): «Joran» nur mit Regel E (h.nc.eOk), wie überall in der App seit v53. Sonst
   nach der Quelle: vom Chasseral (Messung oder Prognose) «Nordwest auf dem Kamm», sonst «Nordwest». Die Lage bleibt joran;
   seit v55 zeigt die Karte ohne «Joran» kein Muster (ohneBild), seit v61 ein Feld aus den Messwerten. Am 11.12. stand
   Chasseral-Nordwest ab 01 Uhr, am See kam
   Südwest (eval/ITERATIONEN.md, v50). */
const regelE = h => !!(h && h.nc && h.nc.eOk);
const joranName = h => regelE(h) ? "Joran" : (h && h.quelle || "").includes("Chasseral") ? "Nordwest auf dem Kamm" : "Nordwest";
const lageName = h => h.lage==="joran" ? joranName(h) : (DATA.lagen.find(l=>l.id===h.lage)||{}).name || "";
/* Bild der Lage joran nur mit Regel E (v55, Besitzer 11.12.): Feld und Varianten sind nicht gegen den See geprüft (Abend-Joran
   0 Messtage, Front-Joran 1), und auf Nordwest am Chasseral ohne Regel E folgte am See meist West oder kein Wind (v50).
   Heisst die Lage nicht «Joran», zeichnet die Karte darum kein Muster, sondern seit v61 ein Feld nur aus den Messwerten
   (im Regler aus den Werten an den Spots, messAnker); Spots ohne Messung bleiben ohne Wert. Die Wahl der Lage im Hintergrund bleibt joran (Regler, Quote, Zeitfenster). */
const ohneBild = () => BILD.lage==="joran" && BILD.name!=="Joran";
function head(){
  const h = HEUTE, hl0 = h.lage ? DATA.lagen.find(l=>l.id===h.lage) : null, hl = hl0 && {id:hl0.id, name:lageName(h)};
  /* «Jetzt» bei einer Messung, «Heute» bei der Prognose fürs Zeitfenster: Am Vormittag kann die Lage bis zum Abend drehen */
  const wann = h.art==="messung" ? "Jetzt" : "Heute";
  /* kurz: Lage und woher das Bild kommt */
  const wie = BILD.art==="live" ? "live" : BILD.art==="modell" ? "Prognose" : "typisch";
  /* Bise am See, darüber anderer Wind (vorwahl, seeBise): «Jetzt: Bise am See · darüber Südwest (Chasseral 16 kn)» */
  const lname = (!hl ? "" : h.seeBise ? `<span><b>${esc(hl.name)}</b> am See</span>` : `<b>${esc(hl.name)}</b>`)
    /* Lage vom See, Prognose fürs Fenster anders (heute, v36): «Jetzt: Bise · Abend: West oder Süd (Prognose)» */
    + (hl && h.fenster ? ` · ${h.fenster.wort}: <b>${esc(h.fenster.name)}</b> <span class="dim">(Prognose)</span>` : "");
  const ueber = h.ueber ? ` · darüber ${esc(h.ueber.name)} (Chasseral ${h.ueber.kn} kn)` : "";
  el.querySelector(".wbtoday").innerHTML = ST.h>0
    ? `${esc(zeit(BILD.T))}: ${BILD.lage ? `<b>${esc(BILD.name)}</b>` : kaum() ? "kaum Wind" : "keine Lage erkennbar"} <span class="dim">· ${BILD.aus==="messung" ? "Messung fortgeschrieben" : BILD.aus==="wechsel" ? "Prognose sagt Wechsel" : "Prognose"}${BILD.lage && BILD.quote!=null ? `, stimmt ~${BILD.quote} %` : ""}${ohneBild() ? ", kein geprüftes Muster" : ""}</span>`
    : hl ? `${wann}: ${lname} <span class="dim">${ueber ? ueber.slice(3)+" · " : "· "}${wie}${h.unsicher ? ", Chasseral fehlt" : ""}${ohneBild() ? ", kein geprüftes Muster" : ""}</span>`
    : `<span class="dim">${esc(h.grund)}${h.unsicher ? " Chasseral misst nicht." : ""}</span>`;
  const rg = el.querySelector(".wbtime input"); if(rg){ if(+rg.value!==ST.h) rg.value = ST.h; rg.setAttribute("aria-valuetext", ST.h>0 ? zeit(BILD.T)+", Prognose" : "jetzt"); }
  el.querySelector(".wbtoday").dataset.quelle = h.quelle || "";
  const l = lageOf(), V = varOf();
  el.querySelectorAll(".wbviews button").forEach(b3=>b3.setAttribute("aria-pressed", b3.dataset.v===ST.view));
  /* head() läuft vor setAnchors(): ob das Feld ohne Muster Werte hat, direkt aus messAnker() */
  const ausWerten = nurMessfeld() && !messAnker().length ? "keine Werte, kein Feld"
    : (ST.h>0 ? "Feld aus den Werten an den Spots (Vingelz und Ipsach aus Messung und Modell, La Neuveville aus dem Modell)" : "Feld aus den Messungen der Stationen am See und im Mittelland") + ", dazwischen geschätzt";
  mapEl.setAttribute("aria-label", !BILD.lage ? `Karte ${VIEWS[ST.view].name}: keine Lage erkannt, ${ausWerten}.`
    : ohneBild() ? `Karte ${VIEWS[ST.view].name}: ${BILD.name}, kein geprüftes Muster, ${ausWerten}. Auf Nordwest ohne die Joran-Regel in Cressier kam am See bisher meist West oder kein Wind.` : `Karte ${VIEWS[ST.view].name}: ${BILD.art==="typisch" ? "typischer" : BILD.art==="modell" ? "vorhergesagter" : "an der Messung ausgerichteter"} Wind bei ${BILD.name||l.name}${l.vars.length>1 && !ST.h ? ", "+V.label : ""}${V.status==="s" ? ", geschätzt" : ""}. ${["ips","vin"].map(id=>{ const n = BILD.ref[id], t = typ(id), nm = id==="ips" ? "Ipsach " : "Vingelz ";
    if(BILD.art!=="typisch") return nm+(n ? (BILD.art==="modell" ? "Modell " : "gemessen ")+r0(n.kn)+" kn "+card(n.dir) : "ohne Wert");
    return nm+(t ? (t.m ? "" : "geschätzt ")+r0(t.kn)+" kn "+card(t.dir) : "ohne Wert"); }).join(", ")}.`);
  el.querySelector(".wbthr").style.left = `calc(${Math.min(S.T, KN_MAX)/KN_MAX*100}% - 1px)`;
  el.querySelector(".wbthrt").textContent = `Strich: ${S.T} kn`;
}
function build(){
  const g = []; for(let s=0;s<=KN_MAX;s++) g.push(`${rgb(col(s))} ${s/KN_MAX*100}%`);
  el.innerHTML = `<div class="wbtoday"></div>
    <div class="wbbar"><div class="wbseg wbviews" role="group" aria-label="Ausschnitt">${Object.keys(VIEWS).map(k=>`<button data-v="${k}">${VIEWS[k].name}</button>`).join("")}</div></div>
    <div class="wbmap" role="img"><div class="wbpan"><canvas></canvas><canvas></canvas><div class="wbbadges"></div></div><div class="wbtip"></div>
      <div class="wbnote" hidden></div>
      <button class="wbreset" type="button" hidden>Ganze Karte</button></div>
    <div class="wbtime"><input type="range" min="0" max="24" step="1" value="${ST.h}" aria-label="Vorspulen: Stunden ab jetzt">
      <div class="wbtl"><span>jetzt</span><span>+6 h</span><span>+12 h</span><span>+18 h</span><span>+24 h</span></div></div>
    <div class="wbleg"><span>kn</span><div class="wbscale"><div class="wbramp" style="background:linear-gradient(90deg,${g.join(",")})"></div>
      <div class="wbticks">${[0,5,10,15,20,25,30,35].map(s=>`<span style="left:${s/KN_MAX*100}%">${s}</span>`).join("")}</div><div class="wbthr"></div></div><span class="wbthrt"></span></div>`;
  mapEl = el.querySelector(".wbmap"); [base, flow] = mapEl.querySelectorAll("canvas"); bctx = base.getContext("2d"); fctx = flow.getContext("2d");
  el.querySelectorAll(".wbviews button").forEach(b=>b.addEventListener("click", ()=>{ Z = null; ST.view = b.dataset.v; try{ localStorage.setItem(V_KEY, ST.view); }catch(e){} update(); }));
  el.querySelector(".wbtime input").addEventListener("input", e=>{ ST.h = +e.target.value; update(); });
  const tip = el.querySelector(".wbtip"); let tt;
  zoomen();
  el.querySelector(".wbreset").addEventListener("click", e=>{ e.stopPropagation(); Z = null; update(); });
  mapEl.addEventListener("click", e=>{
    if(Date.now()-gesteEnde < 400) return;
    const r = mapEl.getBoundingClientRect(), px = e.clientX-r.left, py = e.clientY-r.top, [u,v] = fieldAt(...toKm(px,py)), s = Math.hypot(u,v);
    const st = statPos().map(q=>Object.assign({d:Math.hypot(q.x-px, q.y-py)}, q)).sort((a,b)=>a.d-b.d)[0];
    tip.textContent = st && st.d<26 ? `${st.voll}: ${st.w ? r0(st.w.kn)+" kn "+card(st.w.dir) : "keine Messung"}${st.sig==="on" ? " · Signal" : st.sig==="near" ? " · ungeprüftes Signal" : ""}`
      : !ANCH.length ? "keine Werte" : s<1 ? "unter 1 kn" : `≈ ${Math.round(s)} kn aus ${card((Math.atan2(-u,-v)*180/Math.PI+360)%360)}${nurMessfeld() ? " · zwischen den Werten geschätzt" : ansicht()==="region" && !inSee(px, py) ? " · geschätzt" : ""}`;
    tip.style.left = Math.max(60, Math.min(W-60, px))+"px"; tip.style.top = Math.max(34, py)+"px"; tip.style.display = "block";
    clearTimeout(tt); tt = setTimeout(()=>{ tip.style.display = "none"; }, 2600);
  });
  if("IntersectionObserver" in window) new IntersectionObserver(en=>{ visible = en[0].isIntersecting; play(); }, {rootMargin:"80px"}).observe(mapEl); else visible = true;
  document.addEventListener("visibilitychange", play);
  let rt; window.addEventListener("resize", ()=>{ clearTimeout(rt); rt = setTimeout(()=>{ drawn = ""; update(); }, 150); });
  const redraw = () => { drawn = ""; update(); };
  new MutationObserver(redraw).observe(document.documentElement, {attributes:true, attributeFilter:["data-theme"]});
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", redraw);
}
/* ---------- Zoom und Verschieben ---------- */
let gesteEnde = 0;
const pan = () => mapEl.querySelector(".wbpan");
function zeige(){ pan().style.transform = G ? `translate(${G.tx}px,${G.ty}px) scale(${G.f})` : ""; }
/* um den Punkt (qx, qy) um den Faktor df vergrössern, Massstab bleibt zwischen ZMIN (ganze Region) und ZMAX */
function zoomUm(qx, qy, df){
  const s0 = Z ? Z.s : 1, f = Math.max(ZMIN/s0, Math.min(ZMAX/s0, G.f*df)); df = f/G.f;
  G.tx = df*(G.tx-qx)+qx; G.ty = df*(G.ty-qy)+qy; G.f = f;
}
/* Geste übernehmen: der Punkt in der Mitte des Bildes wird die neue Mitte, der Massstab wächst um G.f */
function uebernehme(){
  if(!G) return;
  const moved = Math.abs(G.f-1)>0.01 || Math.hypot(G.tx, G.ty)>3, s = (Z ? Z.s : 1)*G.f;
  if(moved){
    const [cx, cy] = toKm((W/2-G.tx)/G.f, (Hh/2-G.ty)/G.f);
    Z = Math.abs(s-1)>0.02 ? {s, cx, cy} : null; gesteEnde = Date.now();
  }
  G = null;
  if(moved){ drawn = ""; update(); } else zeige();
}
function zoomen(){
  const P2 = new Map(); let start = null, wt = 0;
  const lokal = e => { const r = mapEl.getBoundingClientRect(); return [e.clientX-r.left, e.clientY-r.top]; };
  const beginne = () => {
    const p = [...P2.values()];
    if(p.length>=2) start = {mx:(p[0][0]+p[1][0])/2, my:(p[0][1]+p[1][1])/2, d:Math.hypot(p[0][0]-p[1][0], p[0][1]-p[1][1])||1, tx:G.tx, ty:G.ty, f:G.f};
    else if(p.length===1 && Z) start = {mx:p[0][0], my:p[0][1], d:0, tx:G.tx, ty:G.ty, f:G.f};
    else start = null;
  };
  mapEl.addEventListener("pointerdown", e=>{
    if(e.pointerType==="mouse" && e.button!==0) return;
    P2.set(e.pointerId, lokal(e));
    if(P2.size===1 && !Z && e.pointerType!=="touch") return;    /* Maus ohne Zoom: nur Tippen */
    if(!G) G = {f:1, tx:0, ty:0};
    try{ mapEl.setPointerCapture(e.pointerId); }catch(x){}
    beginne();
  });
  mapEl.addEventListener("pointermove", e=>{
    if(!P2.has(e.pointerId)) return;
    P2.set(e.pointerId, lokal(e));
    if(!G || !start) return;
    const p = [...P2.values()];
    if(p.length>=2 && start.d){
      const mx = (p[0][0]+p[1][0])/2, my = (p[0][1]+p[1][1])/2, d = Math.hypot(p[0][0]-p[1][0], p[0][1]-p[1][1]);
      G.f = start.f; G.tx = start.tx + mx-start.mx; G.ty = start.ty + my-start.my;
      zoomUm(mx, my, d/start.d);
    } else if(p.length===1 && !start.d){ G.tx = start.tx + p[0][0]-start.mx; G.ty = start.ty + p[0][1]-start.my; }
    else return;
    mapEl.classList.add("zooming"); zeige();
  });
  const los = e => {
    if(!P2.delete(e.pointerId)) return;
    if(!G) return;
    if(P2.size) beginne();                       /* ein Finger bleibt: weiter verschieben */
    else { mapEl.classList.remove("zooming"); start = null; uebernehme(); }
  };
  mapEl.addEventListener("pointerup", los); mapEl.addEventListener("pointercancel", los);
  /* Trackpad-Pinch und Ctrl + Mausrad am Computer */
  mapEl.addEventListener("wheel", e=>{
    if(!e.ctrlKey) return;
    e.preventDefault();
    if(!G) G = {f:1, tx:0, ty:0};
    const [qx, qy] = lokal(e); zoomUm(qx, qy, Math.exp(-Math.max(-40, Math.min(40, e.deltaY))*0.01)); zeige();
    clearTimeout(wt); wt = setTimeout(uebernehme, 160);
  }, {passive:false});
  /* Safari: kein Zoom der ganzen Seite, solange die Finger auf der Karte liegen */
  ["gesturestart","gesturechange"].forEach(t=>mapEl.addEventListener(t, e=>e.preventDefault(), {passive:false}));
}
/* Die Datei muss vollständig sein, sonst zeigt die Sektion lieber eine Meldung als eine halbe Karte */
function pruefe(j){
  const ok = j && typeof j.stand==="string" && Array.isArray(j.lagen) && j.lagen.length && j.lagen.every(l=>l.id && l.name && Array.isArray(l.vars) && l.vars.length
    && l.vars.every(v=>v.key && Array.isArray(v.a) && ["ips","vin"].every(id=>v.a.some(a=>a[0]===id))));
  if(!ok) throw new Error("Datei unvollständig");
}
/* Wird nach jedem Rendern der Hauptansicht und der Seekarten aufgerufen. Zeichnet die Karte nur neu, wenn sich Lage, Variante,
   Ausschnitt, Darstellung oder Grösse ändern. */
function update(){
  el = el || $("#wb"); if(!el) return;
  if(!DATA){
    /* nach einem Fehler frühestens nach einer Minute erneut versuchen (beim nächsten Auffrischen) */
    if(!LOADING && Date.now()-FAILED > 60000){ LOADING = true;
      /* DATA erst behalten, wenn build() durchläuft: Sonst bliebe DATA gesetzt, build() liefe nie wieder, und die Karte
         wäre bis zum Neuladen tot (Code-Review 17.12.2026, Nr. 2). Wirft erst update() nach dem Bauen, bleibt die Karte stehen. */
      setTimeout(()=>C.fetchWindbild().then(j=>{ pruefe(j); DATA = j; try{ build(); }catch(e){ DATA = null; throw e; } update(); })
        .catch(e=>{ FAILED = Date.now();
          if(DATA) wbFehler(e);
          else el.innerHTML = `<div class="note">Das Windbild ist gerade nicht abrufbar (${esc(e.message||"Fehler")}).</div>`; })
        .then(()=>{ LOADING = false; }), 0); }
    return;
  }
  HEUTE = heute();
  const bekannt = id => id && DATA.lagen.some(l=>l.id===id);
  if(ST.h===0){
    if(bekannt(HEUTE.lage)){ ST.type = HEUTE.lage; if(HEUTE.vk) ST.vk[HEUTE.lage] = HEUTE.vk; }
    const ref = liveRef(); BILD = {art:Object.keys(ref).length ? "live" : "typisch", lage:bekannt(HEUTE.lage) ? HEUTE.lage : null, ref, name:HEUTE.lage==="joran" ? joranName(HEUTE) : lageOf().name};
  } else {
    const r = stunde(ST.h, HEUTE);
    if(bekannt(r.lage)){ ST.type = r.lage; if(r.vk) ST.vk[r.lage] = r.vk; }
    BILD = {art:"modell", lage:bekannt(r.lage) ? r.lage : null, ref:r.ref, T:r.T, name:r.westSued ? "West oder Süd" : r.lage==="joran" ? (r.aus==="messung" && HEUTE.lage==="joran" ? joranName(HEUTE) : "Nordwest") : lageOf().name, aus:r.aus, quote:r.quote};
  }
  head();
  const refKey = Object.entries(Object.assign({}, regionRef(), BILD.ref)).map(([k,v])=>k+Math.round(v.kn)+"/"+Math.round(v.dir/5)).join(",");
  const key = [BILD.art, BILD.lage, BILD.name, ST.type, varOf().key, ST.view, ST.h, refKey, isDark(), reduce(), Math.round(mapEl.getBoundingClientRect().width)].join("|");   /* name: kippt Regel E, wechselt Muster ↔ Feld aus Werten */
  const zk = Z ? [Z.s.toFixed(3), Z.cx.toFixed(3), Z.cy.toFixed(3)].join("/") : "";
  const rs = el.querySelector(".wbreset"); if(rs) rs.hidden = !Z;
  mapEl.classList.toggle("zoomed", !!Z);
  if(key+"|"+zk!==drawn){ drawn = key+"|"+zk; requestAnimationFrame(()=>{ try{ fit(); setAnchors(); drawBase(); seed(); badges(); if(!G) zeige(); play(); }catch(e){ drawn = ""; } }); }
  else badges();
}
return {update, vorwahl, mischLage, mischKn, quote, ausrichten, feld:()=>ANCH.length, feldKn:ll=>ANCH.length ? Math.hypot(...fieldAt(...km(ll))) : null};
})();
/* Fehler beim Auffrischen: Ist die Karte gebaut, nur die Kopfzeile mit der Meldung füllen und die Karte stehen lassen.
   Bis v63 ersetzte jeder Fehler den ganzen Inhalt von #wb; build() lief danach nie wieder, und jedes weitere update()
   warf erneut. Die Karte blieb bis zum Neuladen tot (Code-Review 17.12.2026, Nr. 2). */
function wbFehler(e){
  console.error("Windbild", e);
  const t = document.querySelector("#wb .wbtoday");
  if(t) t.innerHTML = `<span class="dim">Windbild: ${esc(e && e.message || "Fehler")}</span>`;
  else { const b = $("#wb"); if(b) b.innerHTML = `<div class="note">Windbild: ${esc(e && e.message || "Fehler")}</div>`; }
}
function wbUpdate(){ try{ WB.update(); }catch(e){ wbFehler(e); } }
