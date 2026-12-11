/* Joran — Silo «konstanten». Feste Angaben: Spots, Seestationen (Spots und weitere), Modelle, Windsysteme, Zeitfenster,
   Upwind-Stationen, Grenzwerte der Regeln, Standard-Einstellungen. Neue Station oder neues Windsystem: hier
   eintragen.
   Hängt ab von: nichts. Aufbau und Regeln: ARCHITEKTUR.md */
(function(root, make){
  const dep = n => typeof module!=="undefined" && module.exports ? require("./"+n+".js") : root.Joran[n];
  const api = make(dep);
  if(typeof module!=="undefined" && module.exports) module.exports = api; else (root.Joran = root.Joran || {}).konstanten = api;
})(typeof self!=="undefined" ? self : this, function(dep){
"use strict";
const SPOTS = [
  {id:"vin", name:"Vingelz",  lat:47.127, lon:7.218},
  {id:"ips", name:"Ipsach",   lat:47.119, lon:7.224},
  {id:"mit", name:"Seemitte", lat:47.088, lon:7.180}
];
const JURA = {lat:47.083, lon:6.792};            /* Jura-Hochfläche bei La Chaux-de-Fonds */
const CREST = {lat:47.132, lon:7.054};           /* Chasseral, Kammhöhe */
/* Druckunterschied über den Jura wie bei MeteoSchweiz: Besançon − Neuchâtel. Positiv = Kaltluft staut sich westlich (Front-Joran) */
const BES = {lat:47.24, lon:6.02}, NEUP = {lat:47.00, lon:6.95};
/* Messstationen direkt am See (meteoBase). Kein CORS: Die GitHub Action liest sie und legt sie im Branch «live» ab. */
const LAKE = [
  {id:"vin", name:"Vingelz", url:"https://vingelz.meteobase.ch/"},
  {id:"ips", name:"Ipsach",  url:"https://wsa-ipsach.meteobase.ch/"}
];
/* Weitere meteoBase-Stationen am Bielersee (Simon, 29.11.2026). Sie zählen nicht als Wahrheit (lakeDay), nicht für «Am See
   erreicht» und nicht für die Sturmsperre: Dafür bleiben Vingelz und Ipsach massgebend, bis die Messung etwas anderes zeigt.
   Die Action holt sie mit und legt sie im Archiv ab. ll = Ort, aus der Karte geschätzt; pt = Stützpunkt im Windbild, den die
   Messung ersetzt (data/windbild.json). Reihenfolge von der Bucht nach Westen.
   Stand 29.11.2026 ohne Wind: Nidau Strandbad (Wind fehlt seit über 24 h), Wingreis und La Neuveville (Seite leer). Sie stehen
   trotzdem hier: Kommen wieder Werte, sammelt die Action sie von selbst, und die App zeigt sie (vorher erscheinen sie nicht).
   Wingreis und La Neuveville sind zugleich Spots der Karte (SPOTS_KARTE in app/windbild.js, gleiche id): gemessen statt geschätzt. */
const LAKE_X = [
  {id:"bhf",  name:"Biel Hafen",     url:"https://biel-hafen.meteobase.ch/",      ll:[47.133,7.238], pt:"bayN", role:"Nordende der Bucht, 2 km NO von Vingelz"},
  {id:"nids", name:"Nidau Strandbad", url:"https://nidau-strandbad.meteobase.ch/", ll:[47.128,7.240], pt:"nid",  role:"Ostende der Bucht, 2 km O von Vingelz"},
  {id:"wing", name:"Wingreis",       url:"https://wingreis.meteobase.ch/",        ll:[47.103,7.174], pt:"tus",  role:"Nordufer, 4 km SW von Vingelz"},
  {id:"mor",  name:"Mörigen",        url:"https://moerigen-hafen.meteobase.ch/",  ll:[47.084,7.212], pt:"mor",  role:"Südufer, 4 km S von Ipsach"},
  {id:"twa",  name:"Twann",          url:"https://twann.meteobase.ch/",           ll:[47.095,7.157], pt:"twa",  role:"Nordufer unter dem Jurahang, 6 km WSW"},
  {id:"neuv", name:"La Neuveville",  url:"https://laneuveville.meteobase.ch/",    ll:[47.063,7.100], pt:"neuv", role:"Nordufer am Westende, 11 km SW"},
  {id:"erl",  name:"Erlach",         url:"https://erlach.meteobase.ch/",          ll:[47.043,7.097], pt:"erl",  role:"Westende des Sees, 13 km SW"}
];
const LAKE_ALL = LAKE.concat(LAKE_X);
const LAKE_KEEP_H = 18;
const KN = 1/1.852;

const MODELS = [
  {id:"meteoswiss_icon_ch1", name:"ICON-CH1", note:"MeteoSchweiz 1 km"},
  {id:"meteoswiss_icon_ch2", name:"ICON-CH2", note:"MeteoSchweiz 2 km"},
  {id:"icon_d2",             name:"ICON-D2",  note:"DWD 2 km"},
  {id:"meteofrance_arome_france_hd", name:"AROME", note:"Météo-France 1.3 km"}
];

const DIRS = [
  {id:"n",     name:"Nord",     a:340, b:20},
  {id:"bise",  name:"Bise",     a:20,  b:110},
  {id:"so",    name:"Südost",   a:110, b:160},
  {id:"s",     name:"Süd",      a:160, b:215},
  {id:"w",     name:"West/SW",  a:215, b:280},
  {id:"joran", name:"Joran/NW", a:280, b:340}
];
const WINS = {abend:[16,21,"Abend 16–21"], nami:[12,21,"Nachmittag 12–21"], tag:[9,21,"Tag 9–21"]};
const LEVELS = ["unwahrscheinlich","knapp","möglich","wahrscheinlich","sehr wahrscheinlich"];

/* Upwind-Stationen: welche Windsysteme sie früh anzeigen. f = Startwert Stationsschwelle / Seeschwelle,
   bis die Kalibrierung einen eigenen Wert liefert. Landstationen messen weniger als der See. */
const UPWIND = [
  {abk:"crm", name:"Cressier",  sys:["joran","w"],  f:0.85, role:"Jurasüdfuss, 10 km westlich", alt:431},
  {abk:"cha", name:"Chasseral", sys:["joran","n"],  f:1.15, role:"Jurakamm 1594 m, Höhenwind", alt:1594},
  /* Joran zählt in Neuchâtel erst, wenn eine Kalibrierung die Station als verlässlich ausweist (extraSys) */
  {abk:"neu", name:"Neuchâtel", sys:["w","s","joran"], f:0.85, role:"Neuenburgersee, 25 km SW", extraSys:["joran"]},
  {abk:"pay", name:"Payerne",   sys:["w","s","so"], f:0.8,  role:"Broyetal, 35 km SW"},
  {abk:"gre", name:"Grenchen",  sys:["bise","n"],   f:0.8,  role:"Jurasüdfuss, 15 km NO"},
  {abk:"wyn", name:"Wynau",     sys:["bise"],       f:0.75, role:"Aaretal, 40 km NO"},
  {abk:"mub", name:"Mühleberg", sys:["s","so"],     f:0.75, role:"Mittelland, 25 km S"},
  /* Erweiterung für Joran. extra = zählt erst, wenn eine Kalibrierung sie als verlässlich ausweist (Modell v2, inaktiv). */
  {abk:"chm", name:"Chaumont",  sys:["joran","w"],  f:1.0,  role:"erster Jurakamm 1136 m, 25 km SW", extra:true},
  {abk:"cdf", name:"La Chaux-de-Fonds", sys:["joran","w"], f:0.7, role:"Jurahochfläche 1018 m, 30 km WNW", extra:true},
  /* Weiter westlich: Ein Front-Joran (dynamique) zieht mit der Kaltfront von West nach Ost und erreicht sie früher. Startwerte geschätzt. */
  {abk:"fre", name:"Bullet/La Frétaz", sys:["joran","w"], f:1.0, role:"Jurakamm 1205 m über Grandson, 55 km WSW", extra:true},
  {abk:"brl", name:"La Brévine", sys:["joran","w"], f:0.7, role:"Jurahochtal 1042 m, 50 km W", extra:true},
  /* Taubenlöchler: abends fliesst Luft talabwärts durchs Vallon de St-Imier und die Taubenlochschlucht und kommt in der
     Bielerbucht aus Nord/Nordost an. In Courtelary weht sie entlang der Talachse aus WSW (eigener Stationssektor sec).
     Kalibriert nur an Tagen, die in eval/truth.json als «Taubenlöchler» markiert sind. */
  {abk:"coy", name:"Courtelary", sys:["n","bise"], f:0.6, role:"Vallon de St-Imier 695 m, Talwind Richtung Taubenloch",
   extra:true, tl:true, sec:[220,280], hrs:[15,22]},
  /* Seestationen als Upwind (meteoBase, Werte aus der Seemessreihe, see = id in LAKE_X): West zieht der Seeachse entlang
     von Erlach über Twann zur Bucht, der Front-Joran fällt am Nordufer westlich zuerst ein. Startwerte geschätzt; zählen erst,
     wenn die Messung sie als verlässlich ausweist (eval/measure.cjs liest sie aus dem Archiv). extraSys joran: Ihr Signal
     löst auch den Hinweis «Joran-Lage» (lageHint) erst nach der Prüfung aus, sonst stünde er bei West (Review PR #44). */
  {abk:"erl", name:"Erlach", see:"erl", sys:["w","joran"], f:0.9, role:"Westende Bielersee (Hafen), 13 km SW", alt:434, extra:true, extraSys:["joran"]},
  {abk:"twa", name:"Twann",  see:"twa", sys:["joran","w"], f:0.9, role:"Nordufer Bielersee (Hafen) unter dem Jurahang, 6 km WSW", alt:433, extra:true, extraSys:["joran"]}
];
/* Taubenlöchler-Signal sperren, solange auf dem Chasseral grossräumiger West/Südwest weht (dann bläst es im Tal ohnehin talabwärts).
   Erfahrungswert, nicht kalibriert. */
const TL = {chaSec:[200,290], chaMax:15};
const LAKE_LEVEL = ["crm","neu","gre","pay"];     /* für die Sturm-/Böenfront-Prüfung */
/* Böenfront braucht alle drei Merkmale gleichzeitig (Kaltluftausfluss eines Gewitters):
   Temperatursturz, sprunghaft zunehmender Mittelwind und kräftige Böen. Böenfaktor allein ist an Landstationen alltäglich. */
const FRONT = {dT:3, jump:8, gust:30};
const REGEL_E = {sector:[270,350], min:10, foil:12};
/* Anzeichen für Joran aus dem Modell: Hinweis, noch nicht geprüft (siehe Methode) */
const JORAN_X = {crestSector:[270,360], crest:12, dpRise:0.5, cape:500, bn:2};
/* Joran-Typ eines Tages aus Messwerten (Erfahrungswerte, nicht kalibriert; siehe joranType) */
const JTYP = {dp:1.5, dT:3, sw:8, swSec:[215,280], months:[5,8]};

/* Fest für alle (Simon, 14.11.2026): Ein Tag zählt ab «wahrscheinlich» (Anzeige und Push); Sturm ab 35 kn Mittel
   oder 45 kn Böen. merge() und sanitizeCfg() überschreiben ältere Werte aus users/*.json und dem Zwischenspeicher. */
const FEST = {cut:3, maxMean:35, maxGust:45};
/* «Noch kein Wind» steht erst, wenn die Modelle mindestens diese Stufe zeigen (2 = «möglich»). Nur Anzeige. */
const NKW_AB = 2;
/* Nach dem Wind (nachWind, v51): So viele Minuten nach dem Ende des letzten foilbaren Zeitraums von heute (windHeute) heisst
   ein Signal, das schon vor diesem Ende stand, nicht mehr «Wind kommt». 30 min wie die Upwind-Regel (drei Werte); auf den
   Tagen 16.10.–11.12. geprüft (eval/nach-wind.cjs), dort nicht unabhängig gemessen. Nur Anzeige. */
const NACH_WIND_MIN = 30;
const DEF = {T:14, maxMean:FEST.maxMean, maxGust:FEST.maxGust, win:"abend", minH:1, dirs:{n:1,bise:1,so:1,s:1,w:1,joran:1}, spots:{vin:1,ips:1,mit:1},
  k:1, kDir:{}, cut:FEST.cut, st:{}, push:false, pushForecast:true, pushLive:true};

return {SPOTS, JURA, CREST, BES, NEUP, LAKE, LAKE_X, LAKE_ALL, LAKE_KEEP_H, KN, MODELS, DIRS, WINS, LEVELS, UPWIND, TL,
  LAKE_LEVEL, FRONT, REGEL_E, JORAN_X, JTYP, FEST, NKW_AB, NACH_WIND_MIN, DEF};
});
