/* Joran — Cloudflare Worker mit zwei Aufgaben:
   1. CORS-Proxy für die Seestationen Vingelz und Ipsach. Leitet ausschliesslich die beiden meteoBase-Seiten weiter.
      Aufruf: https://<worker>/?url=<Seiten-URL>
   2. Zeitgeber für den Push: stösst alle 10 Minuten die GitHub Action «Joran Push» an (workflow_dispatch, test=false).
   3. Absicherung des Lernlaufs (v66): Am 1. jedes Monats um 04:15 UTC startet er «Joran Lernlauf», falls GitHubs eigener
      Zeitplan (03:41 UTC) an diesem Tag keinen Lauf ausgelöst hat (am 1.1.2027 ausgefallen). Vor dem Messlauf um 06:34.
   2 und 3 brauchen das Secret GITHUB_TOKEN (fine-grained, nur Repo Joran, Berechtigung «Actions: Read and write»). */
const ERLAUBT = ["vingelz.meteobase.ch", "wsa-ipsach.meteobase.ch"];
const REPO = "v9vb46dd29-eng/Joran";
const LERN_CRON = "15 4 1 * *";   // muss genau so in wrangler.toml stehen

const kopf = env => ({ "Authorization": `Bearer ${env.GITHUB_TOKEN}`, "Accept": "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "joran-worker", "Content-Type": "application/json" });

async function starte(env, datei, inputs){
  const body = inputs ? { ref: "main", inputs } : { ref: "main" };
  const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${datei}/dispatches`,
    { method: "POST", headers: kopf(env), body: JSON.stringify(body) });
  console.log(r.status === 204 ? `${datei} gestartet` : `GitHub antwortet ${r.status}: ${await r.text()}`);
}

/* Lief der Lernlauf heute (UTC) erfolgreich oder läuft er noch, nichts tun. Sonst starten, auch wenn ein Lauf von heute
   scheiterte oder die Abfrage selbst scheitert: Ein zweiter Lauf am selben Tag schadet nicht (gleiche Daten, concurrency
   im Workflow, Push nur bei einem Wechsel). */
async function lernen(env){
  const heute = new Date().toISOString().slice(0, 10);
  try{
    const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/joran-lernen.yml/runs?per_page=20&created=${encodeURIComponent(">=" + heute)}`,
      { headers: kopf(env) });
    if(r.ok){
      const laeufe = (await r.json()).workflow_runs || [];
      if(laeufe.some(l => l.status !== "completed" || l.conclusion === "success")){ console.log("Lernlauf lief heute schon"); return; }
      if(laeufe.length) console.log("Lernlauf von heute gescheitert, starte neu");
    } else console.log(`Abfrage Lernlauf: GitHub antwortet ${r.status}, starte trotzdem`);
  }catch(e){ console.log(`Abfrage Lernlauf gescheitert (${e.message}), starte trotzdem`); }
  await starte(env, "joran-lernen.yml");
}

async function zeitgeber(event, env){
  if(!env.GITHUB_TOKEN){ console.log("GITHUB_TOKEN fehlt"); return; }
  if(event.cron === LERN_CRON) return lernen(env);
  return starte(env, "joran-push.yml", { test: "false", user: "" });
}

export default {
  async scheduled(event, env, ctx) { ctx.waitUntil(zeitgeber(event, env)); },
  async fetch(req) {
    const cors = { "Access-Control-Allow-Origin": "*" };
    const target = new URL(req.url).searchParams.get("url") || "";
    let host = "";
    try { host = new URL(target).hostname; } catch (e) {}
    if (!ERLAUBT.includes(host)) return new Response("nicht erlaubt", { status: 403, headers: cors });
    const r = await fetch(target, { headers: { "User-Agent": "Joran-Wingfoil" }, cf: { cacheTtl: 0 } });
    return new Response(await r.text(), {
      status: r.status,
      headers: { ...cors, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }
    });
  }
};
