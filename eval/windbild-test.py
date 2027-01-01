#!/usr/bin/env python3
"""Joran — Sektion «Windbild» im Browser prüfen. Kein Teil der Pflichtprüfungen (braucht Python-Playwright und Chrome).
Lädt die Seite von einem lokalen Server in 390×844, hell und dunkel. Modelle und Seemessung sind künstlich, alle anderen
Abrufe ins Netz werden abgebrochen. Prüft: Vorwahl der Lage je Quelle (nach dem Wind auf dem Chasseral, wie die Daten), Wind von jetzt, fehlende Messung, Südost,
Regler (Messung führt, dann Kombination, dann Prognose; Stärke mischen, Quote), Chasseral in See und Bucht, Mathod in der Region,
Messpunkte aufgeräumt (v58: kein Punkt unter einer Beschriftung, keine Zahl ohne Namen, kein Strich ausser Vingelz und Ipsach),
Karte nur auf der Startseite (seit v49 ohne Musterkarte), reduzierte Bewegung, Animation nur im Bild, Konsolenfehler.
Uhr: Szenario P (Regel E) läuft mit fester Uhr um 17 Uhr, sonst rechnet die App das Upwind-Signal nicht (nur 2 h vor bis zum Ende
des Zeitfensters, beim Abend 14:00–21:59). Browser-Uhr und künstliche Daten gehen dann gemeinsam (stelle_uhr). Mit UHR=HH:MM laufen alle
anderen Szenarien zu dieser Uhrzeit (heute, Europe/Zurich): So lässt sich prüfen, ob ein Szenario an der Tageszeit hängt.
Aufruf: python3 eval/windbild-test.py [Ordner für Screenshots]   Chrome: Umgebungsvariable CHROME, sonst /usr/bin/google-chrome"""
import json, sys, time, datetime, re, threading, http.server, functools, os, tempfile
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT=sys.argv[1] if len(sys.argv)>1 else tempfile.mkdtemp(prefix="windbild-"); os.makedirs(OUT, exist_ok=True)
CHROME=os.environ.get("CHROME","/usr/bin/google-chrome")
h=functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
class Q(h.func):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",8765), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
fails=[]
# Uhr des laufenden Szenarios (UTC ohne Zone) oder None = echte Zeit. Alle künstlichen Daten rechnen von hier aus.
NOW=None; UHR=os.environ.get("UHR")
def now_utc(): return NOW or datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
def stelle_uhr(pg, uhr=None):
    """Szenario zu einer Uhrzeit «HH:MM» (heute, Europe/Zurich), sonst zu UHR, sonst zur echten Zeit. Vor goto aufrufen: stellt die
    Uhr des Browsers und die Zeit der künstlichen Daten gleich."""
    global NOW
    u=uhr or UHR; NOW=None
    if not u: return
    h,m=map(int,u.split(":")); t=datetime.datetime.now(ZoneInfo("Europe/Zurich")).replace(hour=h,minute=m,second=0,microsecond=0)
    NOW=t.astimezone(datetime.timezone.utc).replace(tzinfo=None); pg.clock.install(time=t)
# Lage von heute: Name in der Kopfzeile des Windbilds (seit v49 gibt es keine Lagen-Knöpfe mehr)
LAGE={l["name"]:l["id"] for l in json.load(open(os.path.join(ROOT,"data","windbild.json"),encoding="utf8"))["lagen"]}
LAGE["Nordwest auf dem Kamm"]="joran"; LAGE["Nordwest"]="joran"   # v51, v54: Lage joran heisst ohne Regel E nach ihrer Quelle (v55: dann ohne Bild)
VL=json.load(open(os.path.join(ROOT,"data","windbild.json"),encoding="utf8"))["vorlauf"]
def quote_py(zweig, h, start=None):
    # wie quote() in app/windbild.js, für v.regler (m oder p): zwischen den Vorlaufzeiten linear (Rundung wie Math.round);
    # seit v61 nie höher als die lange Reihe der Startlage nach h, höchstens 2 Stunden (FUEHRT.kamm)
    L=VL["leads"]
    def bei(a, x):
        if x<=L[0]: return a[0]
        for i in range(1,len(L)):
            if x<=L[i]:
                p_,q_=a[i-1],a[i]
                return (q_ if q_ is not None else p_) if p_ is None or q_ is None else int(p_+(q_-p_)*(x-L[i-1])/(L[i]-L[i-1])+0.5)
        return a[-1]
    q=bei(VL["regler"]["m" if zweig=="messung" else "p"], h)
    if start and q is not None: q=min(q, bei(VL["fort"][start], min(h, 2)))
    return q
def quoten(pg):
    # Quote «stimmt ~N %» je Stunde über den ganzen Regler (1–24 h), Stunden ohne Quote fallen weg
    q=[]
    for h in range(1,25):
        pg.evaluate(f"()=>{{const r=document.querySelector('.wbtime input'); r.value={h}; r.dispatchEvent(new Event('input'));}}"); pg.wait_for_timeout(150)
        m=re.search(r"stimmt ~(\d+) %", pg.evaluate("()=>document.querySelector('.wbtoday').innerText"))
        if m: q.append(int(m.group(1)))
    return q
def ok(name, cond, info=""):
    print(("ok   " if cond else "FEHL ")+name+("" if cond else " — "+str(info)))
    if not cond: fails.append(name)
# v58: Ordnung der Messpunkte im aktuellen Ausschnitt. Liefert Liste der Verstösse (leer = in Ordnung).
ORDNUNG="""()=>{ const m=document.querySelector('.wbmap').getBoundingClientRect(), f=[];
  const dots=[...document.querySelectorAll('.wbst')].map(d=>{const r=d.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2, t:d.title};});
  const labs=[...document.querySelectorAll('.wbstl')].map(l=>({r:l.getBoundingClientRect(), t:l.textContent}));
  labs.forEach(l=>{ dots.forEach(d=>{ if(d.x>l.r.left+2 && d.x<l.r.right-2 && d.y>l.r.top+2 && d.y<l.r.bottom-2) f.push('Punkt '+d.t+' unter '+l.t); });
    if(!/[A-Za-zÄÖÜäöüé]/.test(l.t)) f.push('Zahl ohne Namen: '+l.t);
    if(/–$/.test(l.t) && !l.t.startsWith('Vingelz') && !l.t.startsWith('Ipsach')) f.push('Strich: '+l.t);
    if(l.r.left<m.left-1 || l.r.right>m.right+1 || l.r.top<m.top-1 || l.r.bottom>m.bottom+1) f.push('ausserhalb: '+l.t); });
  for(let i=0;i<labs.length;i++) for(let k=i+1;k<labs.length;k++){ const a=labs[i].r, b=labs[k].r;
    if(a.left<b.right-1 && b.left<a.right-1 && a.top<b.bottom-1 && b.top<a.bottom-1) f.push('überlappt: '+labs[i].t+' / '+labs[k].t); }
  return f; }"""
def model_json(wd, ws):
    base=now_utc().replace(hour=0,minute=0,second=0,microsecond=0)-datetime.timedelta(days=1)
    times=[(base+datetime.timedelta(hours=i)).strftime("%Y-%m-%dT%H:00") for i in range(24*6)]
    n=len(times)
    return [{"latitude":47.1,"longitude":7.2,"hourly":{"time":times,"wind_speed_10m":[ws]*n,"wind_direction_10m":[wd]*n,"wind_gusts_10m":[ws*1.4]*n,"cape":[0]*n}} for _ in range(3)]
def punkt_json(wd, ws):
    # fetchPunkt (La Neuveville): ein Punkt, alle Modelle mit Suffix
    base=now_utc().replace(hour=0,minute=0,second=0,microsecond=0)-datetime.timedelta(days=1)
    times=[(base+datetime.timedelta(hours=i)).strftime("%Y-%m-%dT%H:00") for i in range(24*3)]; n=len(times); h={"time":times}
    for k,m in enumerate(["meteoswiss_icon_ch1","meteoswiss_icon_ch2","icon_d2","meteofrance_arome_france_hd"]):
        h["wind_speed_10m_"+m]=[ws-2+k]*n; h["wind_direction_10m_"+m]=[wd]*n
    return {"latitude":47.063,"longitude":7.1,"utc_offset_seconds":0,"hourly":h}
def jura_json(kamm, anders=None):
    # anders = (von, bis, Richtung, kn): Kammprognose in den Stunden jetzt+von bis jetzt+bis (Ortszeit, wie stundeKey) anders (v60)
    base=now_utc().replace(hour=0,minute=0,second=0,microsecond=0)-datetime.timedelta(days=1)
    times=[(base+datetime.timedelta(hours=i)).strftime("%Y-%m-%dT%H:00") for i in range(24*6)]; n=len(times)
    loc=now_utc().replace(tzinfo=datetime.timezone.utc).astimezone(ZoneInfo("Europe/Zurich"))
    weg=set((loc+datetime.timedelta(hours=h)).strftime("%Y-%m-%dT%H:00") for h in range(anders[0], anders[1]+1)) if anders else set()
    ws=[anders[3] if t in weg else kamm[1] for t in times]; wd=[anders[2] if t in weg else kamm[0] for t in times]
    return [{"hourly":{"time":times,"pressure_msl":[1015]*n,"wind_speed_10m":ws,"wind_direction_10m":wd}} for _ in range(5)]
def lake_json(vals):
    # vals: id → (kn, Richtung) oder (kn, Richtung, Alter in Minuten); Vingelz und Ipsach immer (ohne Wert leer), weitere Seestationen nach Bedarf
    now=now_utc(); st={}
    for k in dict.fromkeys(("vin","ips")+tuple(vals)):
        v=vals.get(k); a=v[2] if v and len(v)>2 else 0
        st[k]={"rows":[{"t":(now-datetime.timedelta(minutes=m+a)).strftime("%Y-%m-%dT%H:%M:00.000Z"),"mean":v[0],"dir":v[1],"gust":v[0]*1.3} for m in (25,15,5)] if v else []}
    return {"updated":now.isoformat()+"Z","st":st}
def smn_csv(kn, d, temp):
    # SwissMetNet 10 min (data.geo.admin.ch): drei Werte der letzten halben Stunde, Wind in km/h, Zeit UTC
    now=now_utc(); t0=now.replace(minute=now.minute//10*10, second=0, microsecond=0)
    rows=[(t0-datetime.timedelta(minutes=10*k)).strftime("%d.%m.%Y %H:%M")+f";{d};{kn*1.852:.2f};{kn*1.3*1.852:.2f};{temp}" for k in (2,1,0)]
    return "station_abbr;reference_timestamp;dkl010z0;fu3010z0;fu3010z1;tre200s0\n"+"\n".join("CHA;"+r for r in rows)
def run(p, name, scheme, wd, ws, lake, reduced=False, shots=True, kamm=None, vh=844, smn=None, uhr=None, kamm_anders=None):
    b=p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":390,"height":vh}, device_scale_factor=2, color_scheme=scheme, reduced_motion="reduce" if reduced else "no-preference", locale="de-CH", timezone_id="Europe/Zurich")
    pg=ctx.new_page(); errs=[]; stelle_uhr(pg, uhr)
    pg.on("console", lambda m: errs.append(m.text) if m.type=="error" and "Failed to load resource" not in m.text else None)
    pg.on("pageerror", lambda e: errs.append("pageerror: "+str(e)))
    def route(r):
        u=r.request.url
        if u.startswith("http://127.0.0.1"): return r.continue_()
        if "api.open-meteo.com/v1/forecast" in u and "latitude=47.063&" in u:
            return r.fulfill(status=200, content_type="application/json", body=json.dumps(punkt_json(wd,ws)))
        if "api.open-meteo.com/v1/forecast" in u and "models=" in u and "850hPa" not in u and "pressure_msl" not in u:
            return r.fulfill(status=200, content_type="application/json", body=json.dumps(model_json(wd,ws)))
        if kamm and "api.open-meteo.com/v1/forecast" in u and "pressure_msl" in u:
            return r.fulfill(status=200, content_type="application/json", body=json.dumps(jura_json(kamm, kamm_anders)))
        if smn and "ogd-smn_" in u and "_t_now" in u:
            ab=u.split("ogd-smn_")[1].split("_")[0]
            if ab in smn: return r.fulfill(status=200, content_type="text/csv", body=smn_csv(*smn[ab]).encode("cp1252"))
        if "raw.githubusercontent.com" in u and "lake.json" in u:
            return r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin":"*"}, body=json.dumps(lake_json(lake)))
        return r.abort()
    pg.route("**/*", route)
    t0=time.time(); pg.goto("http://127.0.0.1:8765/index.html"); pg.wait_for_selector("#now .verdict", timeout=30000); tmain=time.time()-t0
    pg.wait_for_selector("#wb .wbbadges .wbst.main", state="attached", timeout=10000); pg.wait_for_timeout(1200)
    info=pg.evaluate("""()=>({today:document.querySelector('.wbtoday').innerText+' | '+document.querySelector('.wbtoday').dataset.quelle, lage:(document.querySelector('.wbtoday > b, .wbtoday > span > b')||{}).textContent||'',
      badges:document.querySelector('.wbbadges').innerText, note:document.querySelector('.wbnote').hidden?'':document.querySelector('.wbnote').innerText, thr:document.querySelector('.wbthrt').innerText, ver:document.querySelector('.large .sub').innerText,
      small:[...document.querySelectorAll('#wb button')].filter(b=>b.offsetParent && (b.getBoundingClientRect().height<40||b.getBoundingClientRect().width<40)).map(b=>b.innerText+' '+Math.round(b.getBoundingClientRect().width)+'x'+Math.round(b.getBoundingClientRect().height)),
      over:document.documentElement.scrollWidth>document.documentElement.clientWidth,
      px:(()=>{const c=document.querySelector('.wbmap canvas'); const d=c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data; return [...d];})()})""")
    info["pressed"]=[LAGE[info["lage"]]] if info["lage"] in LAGE else []
    if shots:
        pg.locator("#wb").scroll_into_view_if_needed(); pg.evaluate("window.scrollBy(0,-70)"); pg.wait_for_timeout(900)
        pg.screenshot(path=f"{OUT}/{name}-1.png")
        pg.evaluate("document.querySelector('.wbmap').scrollIntoView({block:'start'}); window.scrollBy(0,-60)"); pg.wait_for_timeout(600)
        pg.screenshot(path=f"{OUT}/{name}-2.png")
    return b, pg, info, errs, tmain

with sync_playwright() as p:
    # A: West, hell
    b,pg,i,errs,tm=run(p,"west-hell","light",240,16,{"ips":(17,235),"vin":(8,240)}, kamm=(250,20))
    print(i["today"].replace("\n"," | ")); print(i["badges"].replace("\n"," | "))
    want="v"+re.search(r"app/windbild\.js\?v=(\d+)", open(os.path.join(ROOT,"index.html"),encoding="utf8").read()).group(1)
    ok("A Kopfzeile zeigt die Version der Dateien ("+want+")", want in i["ver"], i["ver"])
    ok("A Vorwahl West aus der Prognose (Chasseral)", i["pressed"]==["west"] and "Prognose, Wind auf dem Chasseral" in i["today"], i)
    ok("A Karte zeigt nur Gemessenes: Wind von jetzt, Stand unten, kein typischer Wert", "Vingelz 8 kn" in i["badges"] and "Ipsach 17 kn" in i["badges"] and re.search(r"^Stand \d\d:\d\d", i["note"]) is not None and "typisch" not in i["badges"], [i["badges"], i["note"]])
    ok("A Bucht: Chasseral ohne Messung, keine Ecke", pg.evaluate("()=>!document.querySelector('.wbcorner')"))
    ok("A ohne Daten der weiteren Seestationen kein Hinweis auf sie", "Seestationen" not in i["note"], i["note"])
    ok("A Bucht: Messpunkte in Ordnung", not pg.evaluate(ORDNUNG), pg.evaluate(ORDNUNG))
    pg.click(".wbviews button[data-v=see]"); pg.wait_for_timeout(500)
    # See: gemessen nur Vingelz und Ipsach (der Chasseral misst in A nicht: kein Punkt, kein Strich); La Neuveville (Modell) und die
    # geschätzten Spots mit «~» und blassem Punkt (seit v48; v58 ohne das Wort «Modell», Zeichen «~» unten erklärt)
    j=pg.evaluate("()=>({m:[...document.querySelectorAll('.wbst:not(.est):not(.mod)')].map(x=>x.title), l:[...document.querySelectorAll('.wbstl')].map(x=>x.textContent)})")
    ok("A See: gemessen nur Vingelz und Ipsach, Chasseral ohne Messung nicht auf der Karte", len(j["m"])==2 and all(t.startswith(("Vingelz (gemessen","Ipsach (gemessen")) for t in j["m"]) and not any(t.startswith("Chasseral") for t in j["l"]), j)
    j=pg.evaluate("()=>({l:[...document.querySelectorAll('.wbstl.mod')].map(x=>x.textContent), t:[...document.querySelectorAll('.wbst.mod')].map(x=>x.title), n:document.querySelector('.wbnote').innerText})")
    ok("A See: La Neuveville mit Modellwert, «~» und blassem Punkt, «~» unten erklärt", len(j["t"])==1 and "Modell" in j["t"][0] and any(t.startswith("La Neuveville ~") for t in j["l"]) and "~ nicht gemessen" in j["n"], j)
    ok("A See: Messpunkte in Ordnung", not pg.evaluate(ORDNUNG), pg.evaluate(ORDNUNG))
    pg.click(".wbviews button[data-v=bucht]"); pg.wait_for_timeout(300)
    # Regler: Messung fortschreiben, ausser die Prognose sagt einen Wechsel; Stärke gemischt, nie unter dem Modell
    res=pg.evaluate("""()=>{ const P=(lage)=>({lage, vk:lage==='west'?'mix':null}), J={lage:'bise', vk:'mix', kamm:true}, S={lage:'bise', vk:'stabil', kamm:false};
      const v={leads:[1,2,3], fort:{bise:[90,80,70], sued:[60,52,47]}, prog:[60,62,64]}, v2=Object.assign({regler:{m:[85,85,85], p:[null,null,51]}}, v), v3=Object.assign({}, v2, {regler:{m:[85,85,85], p:[null,null,60]}});
      const T=[
       ['Messung, Prognose ohne Wechsel → Messung', WB.mischLage(J, P('bise'), P('bise')), 'bise', 'messung'],
       ['Messung, Prognose ohne Lage → Messung', WB.mischLage(J, P('bise'), P(null)), 'bise', 'messung'],
       ['Messung, Prognose sagt Wechsel → Prognose', WB.mischLage(J, P('bise'), P('west')), 'west', 'wechsel'],
       ['Messung Süd, Prognose West jetzt und später → Süd bleibt', WB.mischLage({lage:'sued'}, P('west'), P('west')), 'sued', 'messung'],
       ['ohne Messung → Prognose', WB.mischLage(null, P('bise'), P('nord')), 'nord', 'prognose'],
       ['Prognose jetzt ohne Lage, später wie die Messung → kein Wechsel', WB.mischLage(J, P(null), P('bise')), 'bise', 'messung'],
       // v35: drei Phasen. Messung vom Chasseral führt 2 h, dann Kombination; Lage nur vom See gilt nur jetzt (eval/kette.cjs)
       ['Chasseral +2 h, Prognose sagt Wechsel → Messung führt', WB.mischLage(J, P('bise'), P('west'), 2), 'bise', 'messung'],
       ['Chasseral +3 h, Prognose sagt Wechsel → Prognose', WB.mischLage(J, P('bise'), P('west'), 3), 'west', 'wechsel'],
       ['Chasseral +12 h, Prognose ohne Lage → Messung', WB.mischLage(J, P('bise'), P(null), 12), 'bise', 'messung'],
       ['nur See +1 h, Prognose ohne Lage → keine Lage', WB.mischLage(S, P(null), P(null), 1), null, 'prognose'],
       ['nur See +1 h, Prognose West → Prognose', WB.mischLage(S, P('bise'), P('west'), 1), 'west', 'wechsel'],
       ['nur See +1 h, Prognose Bise → Prognose', WB.mischLage(S, P('bise'), P('bise'), 1), 'bise', 'prognose'],
       // v60 (Besitzer 11.12.): Joran, Nord, Südost nach FUEHRT an die Prognose; sonst ab der ersten anderen Lage Prognose, kein Zurück
       ['Chasseral Joran +2 h → Messung führt', WB.mischLage({lage:'joran', kamm:true}, P(null), P(null), 2), 'joran', 'messung'],
       ['Chasseral Joran +3 h, Prognose ohne Lage → Prognose', WB.mischLage({lage:'joran', kamm:true}, P(null), P(null), 3), null, 'prognose'],
       ['Chasseral Nord +3 h, Prognose Nord → Prognose', WB.mischLage({lage:'nord', kamm:true}, P('nord'), P('nord'), 3), 'nord', 'prognose'],
       ['Chasseral Bise +6 h, Prognose nennt jetzt und später West → Prognose', WB.mischLage(J, P('west'), P('west'), 6), 'west', 'wechsel'],
       ['Chasseral Bise +6 h, Prognose hat vorher abgelöst, jetzt wieder Bise → Prognose, kein Zurück', WB.mischLage(J, P('west'), P('bise'), 6, true), 'bise', 'prognose'],
       ['Chasseral Bise +6 h, vorher abgelöst, Prognose ohne Lage → keine Lage', WB.mischLage(J, P('west'), P(null), 6, true), null, 'prognose'] ];
      const k1=WB.mischKn({kn:20,dir:240},{kn:10,dir:240},1,3.75), k2=WB.mischKn({kn:4,dir:240},{kn:12,dir:240},2,3.75), k3=WB.mischKn(null,{kn:9,dir:60},2,3.75);
      return T.map(([n,r,l,a])=>[n, r.lage===l && r.aus===a, JSON.stringify(r)]).concat([
       ['Stärke +1 h: Messung zählt mehr', k1.kn>17 && k1.kn<20, JSON.stringify(k1)],
       ['Stärke nie unter dem Modell', k2.kn===12, JSON.stringify(k2)],
       ['Stärke ohne Messung = Modell', k3.kn===9 && k3.w===0, JSON.stringify(k3)],
       ['Quote fortgeschrieben, zwischen den Stützstellen linear', WB.quote(v,'messung','bise',2.5)===75, String(WB.quote(v,'messung','bise',2.5))],
       ['Quote Prognose', WB.quote(v,'prognose','bise',2)===62, String(WB.quote(v,'prognose','bise',2))],
       ['Quote v60: Messung aus dem Regler, ohne Startlage', WB.quote(v2,'messung','bise',2)===85, String(WB.quote(v2,'messung','bise',2))],
       ['Quote v61: +1 h nie über der langen Reihe der Startlage (85 vs 90 → 85)', WB.quote(v2,'messung','bise',1,'bise')===85, String(WB.quote(v2,'messung','bise',1,'bise'))],
       ['Quote v61: +2 h lange Reihe der Startlage, wenn tiefer (80)', WB.quote(v2,'messung','bise',2,'bise')===80, String(WB.quote(v2,'messung','bise',2,'bise'))],
       ['Quote v61: +3 h nie höher als bei +2 h (80, nicht 85)', WB.quote(v2,'messung','bise',3,'bise')===80, String(WB.quote(v2,'messung','bise',3,'bise'))],
       ['Quote v60: Prognose nach der Übernahme', WB.quote(v2,'regler','west',3,'bise')===51, String(WB.quote(v2,'regler','west',3,'bise'))],
       ['Quote v61: Prognose nach der Übernahme nie über der Startlage (Süd 52, nicht 60)', WB.quote(v3,'regler','west',3,'sued')===52, String(WB.quote(v3,'regler','west',3,'sued'))],
       ['Quote v60: Prognose ohne gemessene Lage wie bisher', WB.quote(v2,'prognose','bise',2)===62, String(WB.quote(v2,'prognose','bise',2))],
       ['Übernahme ab Stunde 3 bei Joran, nicht vorher', WB.mischLage({lage:'joran',kamm:true}, P('joran'), P('joran'), 3).ueber===true && !WB.mischLage({lage:'joran',kamm:true}, P('joran'), P('joran'), 2).ueber, ''] ]); }""")
    for n,c,r in res: ok("Regler: "+n, c, r)
    # v61 (Review): Quote mit den echten Zahlen aus data/windbild.json für jede Startlage und jede Stunde der Übernahme
    #    (3 bis 24, oder nie): über 1–24 h nie steigend. Ebenso ohne gemessene Lage (nur Prognose).
    res=pg.evaluate("""async ()=>{ const v=(await (await fetch('data/windbild.json')).json()).vorlauf, bad=[];
      const nie=a=>a.every((x,i)=>i===0 || x==null || a[i-1]==null || x<=a[i-1]);
      Object.keys(v.fort).forEach(st=>{ for(let s=3;s<=25;s++){ const q=[]; for(let h=1;h<=24;h++) q.push(h<s ? WB.quote(v,'messung',st,h,st) : WB.quote(v,'regler','west',h,st)); if(!nie(q)) bad.push(st+' ab '+s+': '+q.join('/')); } });
      const qp=[]; for(let h=1;h<=24;h++) qp.push(WB.quote(v,'prognose','west',h)); if(!nie(qp)) bad.push('nur Prognose: '+qp.join('/'));
      return bad; }""")
    ok("Regler: Quote mit echten Zahlen steigt nie (jede Startlage, jede Übernahme)", not res, res[:3])
    ok("A Legende: Strich bei der eingestellten Schwelle (14 kn)", i["thr"]=="Strich: 14 kn", i["thr"])
    ok("A Karte gezeichnet", i["px"][3]==255, i["px"])
    ok("A Ziele ab 40 px, kein Querscrollen", not i["small"] and not i["over"], i["small"])
    ok("A keine Konsolenfehler", not errs, errs)
    # Vorwahl mit künstlichen Daten, je Lage und Quelle
    res=pg.evaluate("""()=>{ const lk=(d,kn)=>[{fresh:true,L:{name:'Ipsach'},last:{dir:d,mean:kn}}]; const sig=(id,n)=>({eOk:false,trusted:[{up:{name:n},u:{sys:id?{id}:null}}]});
      const K=(dir,kn)=>({dir,kn}), jo={crestOk:true,dpOk:true};
      const lk2=(dv,kv,di,ki,alt)=>[{fresh:!alt,L:{id:'vin',name:'Vingelz'},last:{dir:dv,mean:kv}},{fresh:true,L:{id:'ips',name:'Ipsach'},last:{dir:di,mean:ki}}];
      const T=[
       // Lage nach dem Wind auf dem Chasseral, auch wenn der Wind am See gedreht ankommt
       ['Prognose: Chasseral N, am See NO → Nordlage', {kammP:K(5,24), s:{top:{d:50,v:13}}}, 'nord',null,'Chasseral'],
       ['Prognose: Chasseral S, am See SW → Süd', {kammP:K(185,33), s:{top:{d:240,v:16}}}, 'sued',null,'Chasseral'],
       ['Prognose: Chasseral SW durchmischt → West', {kammP:K(230,20), mixP:true}, 'west','mix','Chasseral'],
       ['Prognose: Chasseral W stabil → West Inversion', {kammP:K(265,15), mixP:false}, 'west','stab','Chasseral'],
       ['Prognose: Chasseral O → Bise', {kammP:K(80,22)}, 'bise',null,'Chasseral'],
       ['Prognose: Chasseral NO → Bise', {kammP:K(50,16)}, 'bise',null,'Chasseral'],
       ['Prognose: Chasseral SO → Südost', {kammP:K(135,18), s:{top:{d:60,v:9}}}, 'suedost','mix','Chasseral'],
       ['Prognose: Chasseral NW ohne Joran-Zeichen → Joran-Lage, Front im November', {kammP:K(315,17), monat:11}, 'joran','front','ohne Joran-Zeichen'],
       ['Prognose: Kammprognose 6 kn zählt mal 2 → West', {kammP:K(240,6), s:{top:{d:60,v:9}}, mixP:true}, 'west','mix','Chasseral'],
       ['Prognose: Chasseral NW mit Joran-Zeichen, Juli → Abend-Joran', {kammP:K(315,17), monat:7, jc:jo}, 'joran','abend','Chasseral'],
       ['Prognose: Chasseral NW, Front → Front-Joran', {kammP:K(300,30), monat:7, jc:{crestOk:true,bnOk:true}}, 'joran','front','Chasseral'],
       // Chasseral schwach oder ohne Angabe: Sektor am Boden
       ['Prognose: Chasseral schwach, am See West', {kammP:K(240,4), s:{top:{d:240,v:9}}, mixP:true}, 'west','mix','Prognose im Zeitfenster'],
       ['Prognose: ohne Chasseral, am See Bise', {s:{top:{d:60,v:9}}}, 'bise',null,'Prognose im Zeitfenster'],
       ['Prognose: ohne Chasseral, am See Südost', {s:{top:{d:135,v:9}}}, 'suedost','mix','Prognose im Zeitfenster'],
       ['Prognose unter 3 kn zählt nicht', {s:{top:{d:240,v:2}}}, null,null,''],
       // Signal geht vor
       ['Signal Regel E → Joran', {nc:{eOk:true,trusted:[]}, monat:7, kammP:K(240,20)}, 'joran','abend','Cressier'],
       ['Signal Grenchen, Chasseral gemessen N → Nordlage', {nc:sig('bise','Grenchen'), kammM:K(10,25), kammP:K(80,20)}, 'nord',null,'Grenchen'],
       ['Signal Neuchâtel, Chasseral gemessen SW stabil → Inversion', {nc:sig('w','Neuchâtel'), kammM:K(230,18), mixM:false}, 'west','stab','Neuchâtel'],
       ['Signal Grenchen ohne Chasseral → Bise', {nc:sig('bise','Grenchen')}, 'bise',null,'Grenchen'],
       ['Signal ohne bekanntes System → weiter zur Prognose', {nc:sig(null,'Courtelary'), kammP:K(5,24)}, 'nord',null,'Prognose'],
       ['Signal mit System tl → weiter zur Prognose', {nc:sig('tl','Courtelary'), kammP:K(5,24)}, 'nord',null,'Prognose'],
       // Messung auf dem Chasseral geht der Prognose vor (22.10.: gemessen Süd, Modell schwach aus Südwest)
       ['Messung Chasseral S vor Prognose SW → Süd', {kammM:K(195,13), kammP:K(223,4.8), s:{top:{d:231,v:9.8}}}, 'sued',null,'Messung Chasseral'],
       ['Messung Chasseral N vor Kammprognose O → Nordlage', {kammM:K(5,18), kammP:K(80,14)}, 'nord',null,'Messung Chasseral'],
       ['Chasseral gemessen schwach → Prognose entscheidet', {kammM:K(195,6), kammP:K(250,14), mixP:true}, 'west','mix','Prognose, Wind auf dem Chasseral'],
       ['Nordwest am See ohne Joran-Zeichen → kein Windbild', {s:{top:{d:310,v:9}}, monat:11}, null,null,'Prognose im Zeitfenster'],
       ['Nordwest am See mit Joran-Zeichen → Joran', {s:{top:{d:310,v:9}}, monat:11, jc:jo}, 'joran','front','Prognose im Zeitfenster'],
       // Seemessung zuletzt
       ['Messung Chasseral N, am See NO → Nordlage', {kammM:K(0,22), lake:lk(45,13)}, 'nord',null,'Messung Chasseral'],
       ['Ältere Datei ohne Sektoren: Sektor am Boden', {kammM:K(0,22), s:{top:{d:60,v:9}}, _alt:true}, 'bise',null,'Prognose im Zeitfenster'],
       ['Seemessung West, Chasseral schwach', {kammM:K(250,5), lake:lk(250,9)}, 'west','mix','Seemessung Ipsach'],
       ['Seemessung zu schwach', {lake:lk(250,2)}, null,null,''],
       // v35: Seemessung vor der Prognose, wenn der Chasseral schwach misst; fehlt er, bleibt die Prognose vorne
       ['Chasseral schwach: See West vor starker Kammprognose N', {kammM:K(200,6), kammP:K(5,24), s:{top:{d:50,v:13}}, lake:lk(250,9)}, 'west','mix','Seemessung Ipsach'],
       ['Chasseral fehlt: Kammprognose N vor See West', {kammP:K(5,24), s:{top:{d:50,v:13}}, lake:lk(250,9)}, 'nord',null,'Prognose, Wind auf dem Chasseral'],
       ['Chasseral schwach, See NW ohne Joran-Zeichen → Prognose', {kammM:K(200,6), s:{top:{d:240,v:9}}, monat:11, lake:lk(315,8)}, 'west','mix','Prognose im Zeitfenster'],
       // Bise am See geht vor (v32): beide Seestationen Bise ab 4 kn, Chasseral West, Süd oder Nordwest
       ['See Bise, Chasseral SW gemessen (14.11.) → Bise', {kammM:K(225,16), mixM:false, lake:lk2(80,6,75,5)}, 'bise',null,'Seemessung Vingelz und Ipsach'],
       ['See Bise, Chasseral S gemessen → Bise', {kammM:K(190,13), lake:lk2(70,7,85,8)}, 'bise',null,'Seemessung Vingelz und Ipsach'],
       ['See Bise, Kammprognose W → Bise', {kammP:K(260,12), lake:lk2(70,5,60,6)}, 'bise',null,'Seemessung Vingelz und Ipsach'],
       ['See Bise, Chasseral NW ohne Zeichen → Bise', {kammM:K(315,14), monat:11, lake:lk2(70,5,60,6)}, 'bise',null,'Seemessung Vingelz und Ipsach'],
       ['See Bise nur an Ipsach → West bleibt', {kammM:K(225,16), mixM:false, lake:lk2(200,5,75,6)}, 'west','stab','Messung Chasseral'],
       ['See Bise unter 4 kn → West bleibt', {kammM:K(225,16), mixM:false, lake:lk2(80,6,75,3)}, 'west','stab','Messung Chasseral'],
       ['See Bise, Vingelz nicht frisch → West bleibt', {kammM:K(225,16), mixM:false, lake:lk2(80,6,75,6,true)}, 'west','stab','Messung Chasseral'],
       ['See Bise, Chasseral N → Nordlage bleibt', {kammM:K(5,22), lake:lk2(60,6,40,9)}, 'nord',null,'Messung Chasseral'],
       ['See Bise, Chasseral SO → Südost bleibt', {kammM:K(120,20), lake:lk2(60,6,50,6)}, 'suedost','mix','Messung Chasseral'],
       ['See Bise, Signal Neuchâtel West → West bleibt', {nc:sig('w','Neuchâtel'), kammM:K(230,18), mixM:false, lake:lk2(80,6,75,6)}, 'west','stab','Neuchâtel'],
       ['See Bise, Signal Grenchen Bise → Bise vom See', {nc:sig('bise','Grenchen'), kammM:K(225,16), lake:lk2(45,12,40,13)}, 'bise',null,'Seemessung Vingelz und Ipsach'],
       ['See Bise, Regel E → Joran bleibt', {nc:{eOk:true,trusted:[]}, monat:11, lake:lk2(80,6,75,6)}, 'joran','front','Cressier'],
       ['nichts', {}, null,null,''] ];
      const alt=[{id:'west',vars:[{key:'mix'}]},{id:'bise',vars:[{key:'mix'}]}];
      return T.map(([n,x,l,v,q])=>{ const r=x._alt ? WB.vorwahl(x, alt, {}) : WB.vorwahl(x); return [n, r.lage===l && r.vk===v && r.quelle.includes(q), JSON.stringify(r)]; }); }""")
    for n,c,r in res: ok("Vorwahl: "+n, c, r)
    # Messung heisst «jetzt», Prognose «heute»; ohne Chasseral ist die Wahl als unsicher gekennzeichnet
    res=pg.evaluate("""()=>{ const K=(dir,kn)=>({dir,kn}), lk=(d,kn)=>[{fresh:true,L:{name:'Ipsach'},last:{dir:d,mean:kn}}];
      const sig=(id,n)=>({eOk:false,trusted:[{up:{name:n},u:{sys:{id}}}]});
      const T=[
       ['Messung Chasseral → jetzt, sicher', {kammM:K(195,13), kammFehlt:false}, 'messung', false],
       ['Prognose bei schwachem Chasseral → heute, sicher', {kammM:K(195,6), kammP:K(250,14), kammFehlt:false}, 'prognose', false],
       ['Prognose ohne Chasseral → heute, unsicher', {kammP:K(223,14), kammFehlt:true}, 'prognose', true],
       ['Seeprognose ohne Chasseral → heute, unsicher', {s:{top:{d:231,v:9.8}}, kammFehlt:true}, 'prognose', true],
       ['Seemessung ohne Chasseral → jetzt, unsicher', {lake:lk(250,9), kammFehlt:true}, 'messung', true],
       ['Signal Grenchen ohne Chasseral → jetzt, unsicher', {nc:sig('bise','Grenchen'), kammFehlt:true}, 'messung', true],
       ['Signal Grenchen mit Chasseral → jetzt, sicher, Quelle nennt die Messung', {nc:sig('bise','Grenchen'), kammM:K(10,25), kammFehlt:false}, 'messung', false],
       ['Regel E ohne Chasseral → jetzt, sicher', {nc:{eOk:true,trusted:[]}, monat:7, kammFehlt:true}, 'messung', false],
       ['Kein Windbild ohne Chasseral → unsicher', {s:{top:{d:135,v:9}}, kammFehlt:true}, 'prognose', true],
       ['See Bise bei Kammprognose West → jetzt, sicher', {kammP:K(260,12), kammFehlt:false, lake:[{fresh:true,L:{id:'vin'},last:{dir:70,mean:5}},{fresh:true,L:{id:'ips'},last:{dir:60,mean:6}}]}, 'messung', false] ];
      return T.map(([n,x,a,u])=>{ const r=WB.vorwahl(x); return [n, r.art===a && r.unsicher===u && (!n.includes('Quelle nennt') || r.quelle.startsWith('Messung Chasseral')), JSON.stringify(r)]; }); }""")
    for n,c,r in res: ok("Vorwahl: "+n, c, r)
    # Muster an der Messung ausrichten: Punkte mit Wert übernehmen ihn, die übrigen folgen dem Verhältnis der nahen Punkte
    r=pg.evaluate("""()=>WB.ausrichten([["vin",240,9,1],["ips",244,18,1],["twa",240,17],["mag",250,5]], {vin:{kn:18,dir:250}, ips:{kn:36,dir:254}})""")
    ok("Ausrichten: Messpunkte übernommen, Seepunkte skaliert und gedreht, Jurahöhe ohne Chasseral typisch", r[0][2]==18 and r[1][2]==36 and 30<=r[2][2]<=36 and r[2][1]==250 and r[3][2]==5, r)
    # Review PR #30, B1: Drehung um rund 180° (Westmuster, am See Bise) darf sich nicht aufheben
    r=pg.evaluate("""()=>WB.ausrichten([["vin",249,9,1],["ips",244,18,1],["bay",240,14],["sutz",235,17],["twa",235,17]], {vin:{kn:8,dir:60}, ips:{kn:9,dir:65}})""")
    ok("Ausrichten B1: Drehung nahe 180° als Vektor gemittelt (Fläche zeigt NO wie die Messung)", all(30<=z[1]<=90 for z in r[2:]), r)
    # B2: geschätzte Punkte nie stärker als die stärkste Messung ihrer Höhenlage; Höhenpunkte ohne Chasseral bleiben typisch
    r=pg.evaluate("""()=>WB.ausrichten([["cha",234,15.3,1],["vin",191,1.9,1],["ips",198,2.3,1],["pla",230,6],["twa",200,3]], {vin:{kn:10,dir:200}, ips:{kn:12,dir:200}})""")
    ok("Ausrichten B2: Seepunkte höchstens wie die stärkste Messung unten, Jurahöhen ohne Chasseral typisch", r[0][2]==15.3 and r[3][2]==6 and r[4][2]<=12, r)
    ok("Ausrichten ohne Werte: Muster bleibt typisch", pg.evaluate("""()=>JSON.stringify(WB.ausrichten([["vin",240,9,1]], {}))""")=='[["vin",240,9,1]]')
    # Regler: kommende Stunde aus der Prognose, West heisst «West oder Süd»
    pg.evaluate("()=>{const r=document.querySelector('.wbtime input'); r.value=6; r.dispatchEvent(new Event('input'));}"); pg.wait_for_timeout(700)
    j=pg.evaluate("()=>({t:document.querySelector('.wbtoday').innerText, b:document.querySelector('.wbbadges').innerText, est:document.querySelector('.wbnote').innerText, m:[...document.querySelectorAll('.wbst.main')].map(x=>x.title)})")
    ok("Regler +6 h: Prognose mit Uhrzeit, «West oder Süd», Modellwerte an den Spots", "Uhr" in j["t"] and "West oder Süd" in j["t"] and "Prognose" in j["t"] and "Vingelz ~" in j["b"] and "Ipsach ~" in j["b"] and all("Modell" in x for x in j["m"]) and j["est"]=="Prognose", j)
    pg.click(".wbviews button[data-v=region]"); pg.wait_for_timeout(700)
    j=pg.evaluate("()=>({n:document.querySelectorAll('.wbst').length, b:document.querySelector('.wbbadges').innerText})")
    nm=[x.split(" ~")[0] for x in j["b"].split("\n") if x]
    ok("Regler in der Region: keine Upwind-Stationen, nur Ipsach und St-Blaise mit «~» (Spots am Bielersee in See und Bucht)", set(nm)<={"Ipsach","St-Blaise"} and all(" ~" in x for x in j["b"].split("\n") if x) and "Ipsach ~" in j["b"], j)
    pg.evaluate("()=>{const r=document.querySelector('.wbtime input'); r.value=0; r.dispatchEvent(new Event('input'));}"); pg.wait_for_timeout(700)
    j=pg.evaluate("()=>({n:document.querySelectorAll('.wbst:not(.est)').length, t:document.querySelector('.wbtoday').innerText, b:document.querySelector('.wbbadges').innerText})")
    ok("Region jetzt: Stationen ohne Messung ohne Punkt und ohne Strich", j["n"]==0 and "–" not in j["b"] and "Uhr" not in j["t"], j)
    if True: pg.screenshot(path=f"{OUT}/region-hell.png")
    pg.click(".wbviews button[data-v=bucht]"); pg.wait_for_timeout(400)
    ok("Regler und Region ohne Konsolenfehler", not errs, errs)
    # Startseite: nur die Karte mit Regler und Ausschnitt; Musterkarte, Lagen-Filter und Tabelle gibt es seit v49 nicht mehr
    ok("Startseite: Karte ohne Lagen-Filter, Varianten und Tabelle", pg.evaluate("()=>!document.querySelector('.wblagen,.wbvars,.wbpanel,.wbback,#wbHome,.wbfull') && !!document.querySelector('#wb .wbtime input') && !document.querySelector('#wb').closest('dialog')"))
    pg.click("#infoBtn"); pg.wait_for_timeout(700)
    ok("Erklärungen: Blatt offen, die Karte bleibt auf der Startseite", pg.evaluate("()=>document.querySelector('#info').open && !document.querySelector('#info #wb') && !!document.querySelector('#wb .wbmap')"))
    pg.click("#info .done"); pg.wait_for_timeout(400)
    ok("Erklärungen ohne Konsolenfehler", not errs, errs)
    pg.evaluate("localStorage.clear()"); b.close()
    # B: Bise, dunkel, Vingelz ohne Messung
    b,pg,i,errs,tm=run(p,"bise-dunkel","dark",60,10,{"ips":(7,50)})
    ok("B Vorwahl Bise (Sektor am Boden, Chasseral ohne Angabe)", i["pressed"]==["bise"] and "Prognose im Zeitfenster" in i["today"], i["today"])
    ok("B fehlende Messung an Vingelz als Strich", "Vingelz –" in i["badges"] and "Ipsach 7 kn" in i["badges"], i["badges"])
    ok("B keine Konsolenfehler", not errs, errs); b.close()
    # C: Südost am Boden, Chasseral ohne Angabe
    b,pg,i,errs,tm=run(p,"so","light",135,9,{}, shots=False)
    ok("C Südost wird als eigene Lage vorgewählt", "Südost" in i["today"] and i["pressed"]==["suedost"], i["today"])
    pg.evaluate("()=>{const r=document.querySelector('.wbtime input'); r.value=3; r.dispatchEvent(new Event('input'));}"); pg.wait_for_timeout(600)
    j=pg.evaluate("()=>({t:document.querySelector('.wbtoday').innerText, b:document.querySelector('.wbbadges').innerText})")
    ok("C Regler bei Südost: Lage aus der Prognose mit Quote, Modell an den Spots", "Südost" in j["t"] and "Prognose" in j["t"] and "stimmt ~" in j["t"] and "Ipsach ~" in j["b"], j); b.close()
    # F: Nordlage: Chasseral Nord, am See Nordost (Bodenwind allein ergäbe Bise)
    b,pg,i,errs,tm=run(p,"nord-hell","light",50,13,{"ips":(13,40),"vin":(6,65)}, kamm=(5,24))
    ok("F Nordlage trotz Nordost am See", i["pressed"]==["nord"] and "Nordlage" in i["today"], i["today"])
    ok("F keine Konsolenfehler", not errs, errs); b.close()
    # I: Bise am See unter Südwest auf dem Kamm (v32, Fall 14.11.): Bise vorgewählt, Kopfzeile «am See», höchstens 2 Zeilen,
    #    Regler ab +1 h aus der Prognose (Lage nur vom See gilt nur jetzt, eval/kette.cjs)
    b,pg,i,errs,tm=run(p,"see-bise","light",225,7,{"vin":(6,80),"ips":(5,75)}, kamm=(225,8))
    ok("I See Bise geht vor Kamm Südwest", i["pressed"]==["bise"] and "Jetzt: Bise am See" in " ".join(i["today"].split()) and "Seemessung Vingelz und Ipsach" in i["today"], i["today"])
    j=pg.evaluate("()=>{const t=document.querySelector('.wbtoday'); return {h:t.getBoundingClientRect().height, lh:parseFloat(getComputedStyle(t).lineHeight)||20};}")
    ok("I Kopfzeile höchstens 2 Zeilen", j["h"] < 3*j["lh"], j)  # 2 Zeilen = 2 × Zeilenhöhe + 4 px Abstand (flex gap)
    pg.evaluate("()=>{const r=document.querySelector('.wbtime input'); r.value=2; r.dispatchEvent(new Event('input'));}"); pg.wait_for_timeout(600)
    j=pg.evaluate("()=>document.querySelector('.wbtoday').innerText")
    ok("I Regler +2 h: Lage aus der Prognose, Bise nicht fortgeschrieben", "West oder Süd" in j and "fortgeschrieben" not in j, j)
    ok("I keine Konsolenfehler", not errs, errs); b.close()
    # J: Fall 14.11. 12:03 mit gemessenem Chasseral 16 kn SW (stabil: Cressier 6 °C, Chasseral 4 °C): «darüber Südwest»
    b,pg,i,errs,tm=run(p,"see-bise-kamm","light",225,7,{"vin":(6,80),"ips":(5,75)}, kamm=(225,8), smn={"cha":(16,225,4),"crm":(2,200,6)})
    t=" ".join(i["today"].split())
    ok("J Kopfzeile: Bise am See, darüber Südwest (Chasseral 16 kn)", i["pressed"]==["bise"] and "Jetzt: Bise am See" in t and "darüber Südwest (Chasseral 16 kn)" in t and "fehlt" not in t, t)
    j=pg.evaluate("()=>{const t=document.querySelector('.wbtoday'); return {h:t.getBoundingClientRect().height, lh:parseFloat(getComputedStyle(t).lineHeight)||20};}")
    ok("J Kopfzeile höchstens 2 Zeilen", j["h"] < 3*j["lh"], j)  # 2 Zeilen = 2 × Zeilenhöhe + 4 px Abstand (flex gap)
    ok("J keine Konsolenfehler", not errs, errs); b.close()
    # K: Fall 14.11. 16:34 (v35): Chasseral 8 kn S (unter kammMin), Vingelz 5 kn ONO, Ipsach 3 kn O, Modell kaum Wind.
    #    Jetzt Bise aus der Seemessung; ab +1 h Prognose: «kaum Wind» statt «keine Lage erkennbar», ohne Quote
    b,pg,i,errs,tm=run(p,"see-schwach","dark",60,1,{"vin":(5,67),"ips":(3,90)}, kamm=(200,3), smn={"cha":(8,202,4)}, shots=False)
    ok("K Jetzt: Bise aus der Seemessung", i["pressed"]==["bise"] and "Bise" in i["today"] and "Seemessung" in i["today"], i["today"])
    ok("N Gegentest K: Prognose ohne Lage → keine Abendlage", "Abend:" not in i["today"], i["today"])
    # +1 h: Stärke noch zu zwei Dritteln aus der Messung (Vingelz ~4 kn), also nicht «kaum Wind»; +3 h: Modell führt
    for hh,want in ((1,"keine Lage erkennbar"),(3,"kaum Wind")):
        pg.evaluate(f"()=>{{const r=document.querySelector('.wbtime input'); r.value={hh}; r.dispatchEvent(new Event('input'));}}"); pg.wait_for_timeout(500)
        j=pg.evaluate("()=>document.querySelector('.wbtoday').innerText")
        ok(f"K Regler +{hh} h: {want}, nicht fortgeschrieben, keine Quote", want in j and "fortgeschrieben" not in j and "stimmt" not in j, j)
    ok("K keine Konsolenfehler", not errs, errs); b.close()
    # L: Seemessung geht der Prognose fürs Zeitfenster vor (v35): Chasseral schwach, See 6 kn Bise, Modelle West 12 kn
    #    Feste Uhr 17 Uhr: Die Abendlage (N) steht nur von 8 bis zum Ende des Fensters; bis 11.12.2026 hing N an der Tageszeit
    b,pg,i,errs,tm=run(p,"see-vor-prognose","light",240,12,{"vin":(6,70),"ips":(5,80)}, kamm=(200,3), smn={"cha":(6,200,4)}, shots=False, uhr="17:00")
    ok("L Jetzt: Bise aus der Seemessung, nicht West aus der Prognose", i["pressed"]==["bise"] and "Jetzt" in i["today"] and "Seemessung" in i["today"], i["today"])
    # N (v36): Lage vom See, Fensterprognose West → «Abend: West oder Süd (Prognose)» daneben, solange das Fenster nicht vorbei ist
    t=" ".join(i["today"].split())
    ok("N Uhr 17 Uhr", pg.evaluate("()=>C.localHour()")==17, pg.evaluate("()=>C.localHour()"))
    ok("N Kopfzeile: Abend: West oder Süd (Prognose) neben der Lage vom See", "Abend: West oder Süd (Prognose)" in t, t)
    j=pg.evaluate("()=>{const t=document.querySelector('.wbtoday'); return {h:t.getBoundingClientRect().height, lh:parseFloat(getComputedStyle(t).lineHeight)||20};}")
    ok("N Kopfzeile höchstens 2 Zeilen", j["h"] < 3*j["lh"], j)
    pg.locator(".wbtoday").screenshot(path=f"{OUT}/see-abend-kopf.png")
    pg.evaluate("()=>{const r=document.querySelector('.wbtime input'); r.value=2; r.dispatchEvent(new Event('input'));}"); pg.wait_for_timeout(500)
    j=pg.evaluate("()=>document.querySelector('.wbtoday').innerText")
    ok("L Regler +2 h: Prognose sagt Wechsel auf West oder Süd", "West oder Süd" in j and "Wechsel" in j, j)
    ok("L keine Konsolenfehler", not errs, errs); b.close()
    # N nach dem Fenster (22:30): dieselben Daten, keine Abendlage mehr
    b,pg,i,errs,tm=run(p,"see-nach-fenster","light",240,12,{"vin":(6,70),"ips":(5,80)}, kamm=(200,3), smn={"cha":(6,200,4)}, shots=False, uhr="22:30")
    t=" ".join(i["today"].split())
    ok("N nach dem Fenster (22:30) keine Abendlage", pg.evaluate("()=>C.localHour()")==22 and "Abend:" not in t, t)
    ok("N nach dem Fenster ohne Konsolenfehler", not errs, errs); b.close()
    # Q (v59): weitere Seestationen ohne frischen Wert (nur tagsüber abgerufen, bis etwa 21:50): Punkte weg, Hinweis unten mit der letzten Messung
    b,pg,i,errs,tm=run(p,"see-alt","dark",240,16,{"vin":(8,240),"ips":(17,235),"bhf":(12,240,50),"twa":(13,245,50),"erl":(16,240,50)}, kamm=(250,20), shots=False)
    letzte=pg.evaluate("()=>C.hhmm(new Date(Math.max(...['bhf','twa','erl'].map(id=>+new Date(C.seeStation(LK,id).rows.slice(-1)[0].t)))))")
    ok("Q Bucht: Hinweis «weitere Seestationen bis …» mit der letzten Messung", re.search(r"weitere Seestationen bis (gestern )?"+letzte, i["note"]) is not None, [i["note"], letzte])
    pg.click(".wbviews button[data-v=see]"); pg.wait_for_timeout(500)
    j=pg.evaluate("()=>({b:document.querySelector('.wbbadges').innerText, n:document.querySelector('.wbnote').innerText})")
    ok("Q See: keine Punkte der alten Seestationen, Hinweis steht", not any(x in j["b"] for x in ("Biel Hafen","Twann","Erlach")) and "weitere Seestationen bis" in j["n"] and not pg.evaluate(ORDNUNG), [j, pg.evaluate(ORDNUNG)])
    pg.click(".wbviews button[data-v=region]"); pg.wait_for_timeout(500)
    ok("Q Region: kein Hinweis (dort stehen die Seestationen nicht)", "Seestationen" not in pg.inner_text(".wbnote"), pg.inner_text(".wbnote"))
    pg.click(".wbviews button[data-v=see]"); pg.wait_for_timeout(300)
    pg.evaluate("()=>{const r=document.querySelector('.wbtime input'); r.value=2; r.dispatchEvent(new Event('input'));}"); pg.wait_for_timeout(500)
    ok("Q Regler: kein Hinweis", pg.inner_text(".wbnote")=="Prognose", pg.inner_text(".wbnote"))
    ok("Q keine Konsolenfehler", not errs, errs); b.close()
    # Q2: eine Seestation frisch, die anderen alt → kein Hinweis (eine einzelne ausgefallene Station bleibt still)
    b,pg,i,errs,tm=run(p,"see-frisch","dark",240,16,{"vin":(8,240),"ips":(17,235),"bhf":(12,240),"twa":(13,245,50)}, kamm=(250,20), shots=False)
    ok("Q2 eine Seestation frisch: Biel Hafen da, kein Hinweis", "Biel Hafen 12" in i["badges"] and "Seestationen" not in i["note"], [i["badges"], i["note"]])
    ok("Q2 keine Konsolenfehler", not errs, errs); b.close()
    # R (v60, Besitzer 11.12.): Chasseral misst West; die Kammprognose sagt in +4 bis +5 h Bise, danach wieder West. Der Regler
    #    zeigt bis +3 h die Messung, ab +4 h die Prognose und bleibt bei ihr (ein Wechsel, kein Zurück zur Messung)
    b,pg,i,errs,tm=run(p,"regler-ein-wechsel","light",240,12,{"vin":(12,240),"ips":(14,245)}, kamm=(250,20), smn={"cha":(20,250,4)}, shots=False, uhr="12:00", kamm_anders=(4,5,60,15))
    ok("R Jetzt: West vom Chasseral", i["pressed"]==["west"], i["today"])
    R={}
    for h in (3, 4, 7, 12):
        pg.evaluate(f"()=>{{const r=document.querySelector('.wbtime input'); r.value={h}; r.dispatchEvent(new Event('input'));}}"); pg.wait_for_timeout(500)
        R[h]=" ".join(pg.evaluate("()=>document.querySelector('.wbtoday').innerText").split())
    ok("R +3 h: Messung fortgeschrieben (West)", "Messung fortgeschrieben" in R[3] and "West" in R[3] and f"stimmt ~{quote_py('messung',3,'west')} %" in R[3], R[3])
    ok("R +4 h: Prognose sagt Wechsel auf Bise", "Prognose sagt Wechsel" in R[4] and "Bise" in R[4], R[4])
    ok("R +7 h und +12 h: Prognose bleibt (West oder Süd), kein Zurück zur Messung", all("fortgeschrieben" not in R[h] and "Prognose" in R[h] and "West oder Süd" in R[h] for h in (7,12)) and f"stimmt ~{quote_py('regler',7,'west')} %" in R[7], [R[7], R[12]])
    # v61 (Review): die angezeigte Quote steigt über den Regler nie, sie sinkt oder bleibt (Besitzer 11.12.)
    Q=quoten(pg)
    ok("R Quote über 1–24 h sinkt oder bleibt, steigt nie", len(Q)>=20 and all(b_<=a_ for a_,b_ in zip(Q,Q[1:])), Q)
    ok("R keine Konsolenfehler", not errs, errs); b.close()
    # M: Gegentest: Modell 6 kn Nordwest ohne Joran-Zeichen, keine Lage, aber Wind ab 3 kn → «keine Lage erkennbar», nicht «kaum Wind»
    b,pg,i,errs,tm=run(p,"nw-ohne","light",310,6,{}, kamm=(200,3), shots=False)
    # v61: jetzt ganz ohne Messung (kein See, keine Station): kein Feld, ehrlich «keine Messung»
    j=pg.evaluate("()=>({f:WB.feld(), n:document.querySelector('.wbnote').innerText, a:document.querySelector('.wbmap').getAttribute('aria-label')})")
    ok("M Jetzt ohne Messung: kein Feld, «keine Messung», Beschriftung «kein Feld»", j["f"]==0 and "keine Messung" in j["n"] and "kein Feld" in j["a"], j)
    pg.evaluate("()=>{const r=document.querySelector('.wbtime input'); r.value=3; r.dispatchEvent(new Event('input'));}"); pg.wait_for_timeout(500)
    j=pg.evaluate("()=>document.querySelector('.wbtoday').innerText")
    ok("M Regler +3 h: keine Lage erkennbar bei Modell ab 3 kn", "keine Lage erkennbar" in j and "kaum Wind" not in j, j)
    # v61: auch ohne Lage zeichnet die Karte ein Feld, im Regler aus den Modellwerten an den Spots
    j=pg.evaluate("()=>({f:WB.feld(), n:document.querySelector('.wbnote').innerText})")
    ok("M Regler +3 h ohne Lage: Feld aus den Werten an den Spots", j["f"]>0 and "Feld aus den Werten an den Spots" in j["n"], j)
    ok("M keine Konsolenfehler", not errs, errs); b.close()
    # S (v61, Besitzer 12.12.): jetzt keine Lage (Chasseral schwach, See unter 3 kn, Prognose ohne Lage), aber Messungen →
    #    Feld aus den Messungen (Vingelz, Ipsach, Neuchâtel), Chasseral nicht im Feld
    b,pg,i,errs,tm=run(p,"ohne-lage-live","light",310,6,{"vin":(2,200),"ips":(2,220)}, kamm=(200,3), smn={"cha":(5,200,3),"neu":(4,230,8)}, shots=False)
    j=pg.evaluate("()=>({f:WB.feld(), n:document.querySelector('.wbnote').innerText, a:document.querySelector('.wbmap').getAttribute('aria-label'), t:document.querySelector('.wbtoday').innerText})")
    ok("S Jetzt ohne Lage mit Messungen: Feld aus Messungen (3 Stationen, ohne Chasseral)", j["f"]==3 and "Feld aus Messungen" in j["n"] and "keine Lage erkannt" in j["a"] and "Messungen der Stationen" in j["a"], j)
    ok("S keine Konsolenfehler", not errs, errs); b.close()
    # O (v55, v61): Chasseral misst Nordwest, Regel E greift nicht → «Nordwest auf dem Kamm», kein geprüftes Muster;
    #    seit v61 ein Feld nur aus den Messungen, geschätzte Spots ohne Wert; im Regler das Feld aus den Modellwerten
    b,pg,i,errs,tm=run(p,"nordwest-kamm","light",315,8,{"vin":(4,230),"ips":(5,240)}, kamm=(315,17), smn={"cha":(30,315,-2)})
    t=" ".join(i["today"].split())
    ok("O Kopfzeile: Nordwest auf dem Kamm, kein geprüftes Muster", i["pressed"]==["joran"] and "Nordwest auf dem Kamm" in t and "kein geprüftes Muster" in t and "Joran" not in t.split("|")[0], t)
    j=pg.evaluate("()=>({est:document.querySelector('.wbnote').innerText, a:document.querySelector('.wbmap').getAttribute('aria-label'), f:WB.feld()})")
    ok("O Zeile unten «Feld aus Messungen», Beschriftung ohne Variante", "Feld aus Messungen" in j["est"] and "nur Messwerte" not in j["est"] and "kein geprüftes Muster" in j["a"] and "Messungen der Stationen" in j["a"] and "Joran," not in j["a"] and "Front-Joran" not in j["a"] and "Abend-Joran" not in j["a"], j)
    ok("O Jetzt: Feld aus den Messungen gezeichnet (Vingelz, Ipsach), ohne Chasseral", j["f"]==2, j["f"])
    kn=pg.evaluate("()=>WB.feldKn([47.063,7.100])")
    ok("O Jetzt: vor La Neuveville kein Kammwind im Feld (Chasseral 30 kn, See 4–5 kn)", kn is not None and kn<6, kn)
    ok("O Vingelz und Ipsach mit Messwert", "Vingelz 4 kn" in i["badges"] and "Ipsach 5 kn" in i["badges"], i["badges"])
    ok("O Bucht: Chasseral gemessen in der Ecke", pg.evaluate("()=>(document.querySelector('.wbcorner')||{}).textContent||''")=="Chasseral 30 kn NW", pg.evaluate("()=>(document.querySelector('.wbcorner')||{}).textContent||''"))
    pg.click(".wbviews button[data-v=see]"); pg.wait_for_timeout(500)
    j=pg.evaluate("()=>({est:document.querySelectorAll('.wbst.est,.wbst.mod').length, b:document.querySelector('.wbbadges').innerText})")
    ok("O See: keine geschätzten Spots, kein Modell an La Neuveville", j["est"]==0 and "La Neuveville" not in j["b"] and "Wingreis" not in j["b"] and "Chasseral 30" in j["b"], j)
    ok("O See: Feld gezeichnet", pg.evaluate("()=>WB.feld()")>=2, pg.evaluate("()=>WB.feld()"))
    ok("O See: Messpunkte in Ordnung", not pg.evaluate(ORDNUNG), pg.evaluate(ORDNUNG))
    pg.click(".wbviews button[data-v=region]"); pg.wait_for_timeout(500)
    ok("O Region: Chasseral gemessen, Messpunkte in Ordnung", "Chasseral 30" in pg.inner_text(".wbbadges") and not pg.evaluate(ORDNUNG), [pg.inner_text(".wbbadges"), pg.evaluate(ORDNUNG)])
    pg.click(".wbviews button[data-v=see]"); pg.wait_for_timeout(400)
    pg.evaluate("()=>{const r=document.querySelector('.wbtime input'); r.value=2; r.dispatchEvent(new Event('input'));}"); pg.wait_for_timeout(600)
    j=pg.evaluate("()=>({t:document.querySelector('.wbtoday').innerText, a:document.querySelector('.wbmap').getAttribute('aria-label'), f:WB.feld(), n:document.querySelector('.wbnote').innerText})")
    ok("O Regler +2 h: Nordwest fortgeschrieben, kein geprüftes Muster, Feld aus den Werten an den Spots", "Nordwest" in j["t"] and "kein geprüftes Muster" in j["t"] and "Werten an den Spots" in j["a"] and j["f"]>0 and "Feld aus den Werten an den Spots" in j["n"], j)
    # v60: Nordwest auf dem Kamm hält selten länger → ab +3 h die Prognose (hier ebenfalls Nordwest), Quote der Prognose nach der Übernahme
    for h in (3, 12):
        pg.evaluate(f"()=>{{const r=document.querySelector('.wbtime input'); r.value={h}; r.dispatchEvent(new Event('input'));}}"); pg.wait_for_timeout(500)
        t=pg.evaluate("()=>document.querySelector('.wbtoday').innerText")
        ok(f"O Regler +{h} h: Prognose statt fortgeschriebener Messung, mit Quote {quote_py('regler',h,'joran')} %", "Prognose" in t and "fortgeschrieben" not in t and f"stimmt ~{quote_py('regler',h,'joran')} %" in t, t)
    Q=quoten(pg)
    ok("O Quote über 1–24 h sinkt oder bleibt, steigt nie", len(Q)>=20 and all(b_<=a_ for a_,b_ in zip(Q,Q[1:])), Q)
    ok("O keine Konsolenfehler", not errs, errs); b.close()
    # P (v55): dazu Regel E in Cressier (13 kn aus 310°) → «Joran» mit Bild. Feste Uhr 17 Uhr: Die App rechnet das Signal nur
    #    von 14:00 bis 21:59 (Zeitfenster Abend); bis 11.12.2026 schlug P den Rest des Tages fehl
    b,pg,i,errs,tm=run(p,"joran-regel-e","light",315,8,{"vin":(4,230),"ips":(9,300)}, kamm=(315,17), smn={"cha":(30,315,-2),"crm":(13,310,5)}, uhr="17:00")
    ok("P Uhr des Browsers und der Daten 17 Uhr", pg.evaluate("()=>C.localHour()")==17 and re.search(r"Stand 1[67]:\d\d", pg.inner_text(".wbnote")) is not None, [pg.evaluate("()=>C.localHour()"), pg.inner_text(".wbnote")])
    t=" ".join(i["today"].split())
    j=pg.evaluate("()=>({est:document.querySelector('.wbnote').innerText, a:document.querySelector('.wbmap').getAttribute('aria-label')})")
    ok("P Kopfzeile: Joran, Bild an der Messung ausgerichtet", i["pressed"]==["joran"] and "Joran" in t and "kein geprüftes Muster" not in t and "Wind bei Joran" in j["a"] and "Feld aus Messungen" not in j["est"], [t, j])
    pg.click(".wbviews button[data-v=see]"); pg.wait_for_timeout(500)
    j=pg.evaluate("()=>[...document.querySelectorAll('.wbstl.est')].map(x=>x.textContent)")
    ok("P See: Spots mit geschätztem Wert aus dem Feld", len(j)>0 and any("~" in x for x in j), j)
    ok("P keine Konsolenfehler", not errs, errs); b.close()
    # G: Datei fehlt oder ist unvollständig: Hauptansicht steht, Meldung in der Sektion
    for nm,body in (("fehlt",None),("unvollständig",'{"stand":"2026-11-12","lagen":[{"id":"west","name":"West","vars":[]}]}')):
        bb=p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"]); pg=bb.new_page(viewport={"width":390,"height":844}); er=[]; stelle_uhr(pg)
        pg.on("pageerror", lambda e: er.append(str(e)))
        def rt(r, _req=None, body=body):
            u=r.request.url
            if "data/windbild.json" in u: return r.fulfill(status=404, body="") if body is None else r.fulfill(status=200, content_type="application/json", body=body)
            if u.startswith("http://127.0.0.1"): return r.continue_()
            if "api.open-meteo.com/v1/forecast" in u and "models=" in u and "850hPa" not in u and "pressure_msl" not in u: return r.fulfill(status=200, content_type="application/json", body=json.dumps(model_json(240,16)))
            return r.abort()
        pg.route("**/*", rt); pg.goto("http://127.0.0.1:8765/index.html"); pg.wait_for_selector("#now .verdict", timeout=30000); pg.wait_for_timeout(800)
        ok("G Datei "+nm+": Meldung statt Karte, kein Fehler", "nicht abrufbar" in pg.inner_text("#wb") and not er, (pg.inner_text("#wb"), er)); bb.close()
    # H: Stufenwörter (v31). Grenze fest ab «wahrscheinlich»; «Noch kein Wind» schon ab «möglich». Ein Upwind-Signal ändert das Wort nicht,
    #    es steht als eigene Zeile darunter (v52: «Wind kommt» hiesse Wind in 30–90 min, das Signal trifft das selten)
    b,pg,i,errs,tm=run(p,"stufen","dark",60,16,{"ips":(5,90),"vin":(6,90)}, shots=False)
    r=pg.evaluate("""()=>{ const days=D?Object.keys(D.models).length:0; const cur={k:0, s:Object.assign({}, C.summarize(D.models, C.localDay(0), S), {level:2})};
      const ruhig={front:[], eOk:false, trusted:[], sig:[], lake:[{fresh:true, ok:false, L:{name:'Vingelz'}, last:{mean:6, dir:90}}]};
      const w=(nc,h)=>{ const d=document.createElement('div'); d.innerHTML=nowHTML(cur, h, nc); return d.querySelector('.word').textContent; };
      const hr=cur.s.win?cur.s.win.from:16;
      const sig=Object.assign({}, ruhig, {trusted:[{up:{name:'Grenchen', abk:'gre'}, u:{mean30:12, trust:5}}], sig:[{}]});
      const sturm=Object.assign({}, ruhig, {front:[{up:{name:'Cressier'}, f:['Böen 45 kn (Sturmgrenze 45 kn)']}]});
      const c0=Object.assign({}, cur, {s:Object.assign({}, cur.s, {level:0})});
      const d=document.createElement('div'); d.innerHTML=nowHTML(c0, hr, sig);
      const e=document.createElement('div'); e.innerHTML=nowHTML(cur, hr, sig);
      return {cut:S.cut, mm:S.maxMean, mg:S.maxGust, nkw:w(ruhig, hr), sig:w(sig, hr), sigTief:d.querySelector('.word').textContent, sturm:w(sturm, hr),
        sigZeile:[...e.querySelectorAll('.why')].map(x=>x.textContent).join(' | '),
        chips:!!document.querySelector('#setCut,#setMax')}; }""")
    ok("H Grenze und Sturm fest (wahrscheinlich, 35/45), keine Einstellung dafür", r["cut"]==3 and r["mm"]==35 and r["mg"]==45 and not r["chips"], r)
    ok("H «Noch kein Wind» schon bei «möglich»", r["nkw"]=="Noch kein Wind", r)
    ok("H Upwind-Signal ändert das Wort nicht: «Noch kein Wind» bleibt, tiefe Stufe bleibt", r["sig"]=="Noch kein Wind" and r["sigTief"]=="Unwahrscheinlich", r)
    ok("H Upwind-Signal steht als eigene Zeile, kein «kein Upwind-Signal»", "Upwind-Signal: Grenchen 12 kn" in r["sigZeile"] and "kein Upwind-Signal" not in r["sigZeile"], r["sigZeile"])
    ok("H Sturm geht vor", r["sturm"]=="Nicht rausfahren", r)
    ok("H keine Konsolenfehler", not errs, errs); b.close()
    # D: reduzierte Bewegung
    b,pg,i,errs,tm=run(p,"west-ruhig","dark",240,16,{"ips":(17,235),"vin":(8,240)}, reduced=True)
    f=pg.evaluate("()=>{const c=document.querySelectorAll('.wbmap canvas')[1]; const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for(let k=3;k<d.length;k+=4) if(d[k]) n++; return n;}")
    ok("D reduzierte Bewegung: keine Strömungslinien", f==0, f); ok("D keine Konsolenfehler", not errs, errs); b.close()
    # E: Animation nur im Bild
    b,pg,i,errs,tm=run(p,"x","light",240,16,{}, shots=False, vh=420)
    pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(500)
    cnt="""()=>new Promise(res=>{ const o=CanvasRenderingContext2D.prototype.stroke; let n=0; CanvasRenderingContext2D.prototype.stroke=function(){ n++; return o.apply(this,arguments); }; setTimeout(()=>{ CanvasRenderingContext2D.prototype.stroke=o; res(n); },700); })"""
    off=pg.evaluate(cnt); pg.locator(".wbmap").scroll_into_view_if_needed(); pg.wait_for_timeout(300); on=pg.evaluate(cnt)
    ok("E Animation steht ausserhalb des Bildschirms, läuft im Bild", off==0 and on>10, (off,on)); b.close()
print("\nScreenshots: "+OUT); print("%d Fehler" % len(fails)); sys.exit(1 if fails else 0)
