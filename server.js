// Flexi Hotels – static file server + secure place-search proxy. No npm dependencies (Node 18+).
// API keys are read from .env on the server and are never sent to the browser.
const http = require("http"), fs = require("fs"), path = require("path");
try { for (const l of fs.readFileSync(path.join(__dirname, ".env"), "utf8").split(/\r?\n/)) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)$/); if (!m || l.trim().startsWith("#")) continue; const v = m[2].replace(/\s+#.*$/, "").trim().replace(/^(["'])(.*)\1$/, "$2"); if (!(m[1] in process.env)) process.env[m[1]] = v; } } catch { }
const E = process.env, PROVIDER = (E.PLACES_PROVIDER || "openmeteo").toLowerCase(), PORT = +E.PORT || 8000;
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
const hotels = require("./lib/hotels"), cache = new Map(), hits = new Map();
const json = (res, code, obj, h = {}) => { res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store", ...h }); res.end(JSON.stringify(obj)); };
const get = async (url, opt = {}) => { const r = await fetch(url, { ...opt, signal: AbortSignal.timeout(5000) }); if (!r.ok) throw new Error("upstream " + r.status); return r.json(); };

const providers = {
  async openmeteo(q) {
    const d = await get(`${E.OPENMETEO_URL || "https://geocoding-api.open-meteo.com/v1/search"}?name=${encodeURIComponent(q)}&count=8&language=en&format=json`);
    return (d.results || []).map(r => ({ id: "om-" + r.id, name: r.name, region: r.admin1 || "", country: r.country || "", lat: r.latitude, lon: r.longitude }));
  },
  async geodb(q) {
    if (!E.RAPIDAPI_KEY) throw Object.assign(new Error("not_configured"), { code: 503 });
    const d = await get(`${E.GEODB_URL || "https://wft-geo-db.p.rapidapi.com/v1/geo/cities"}?namePrefix=${encodeURIComponent(q)}&limit=8&sort=-population&types=CITY`, { headers: { "X-RapidAPI-Key": E.RAPIDAPI_KEY, "X-RapidAPI-Host": "wft-geo-db.p.rapidapi.com" } });
    return (d.data || []).map(r => ({ id: "gd-" + r.id, name: r.name, region: r.region || "", country: r.country || "", lat: r.latitude, lon: r.longitude }));
  },
  async google(q) {   // Google returns no coordinates here; the browser then calls /api/place?id= when a suggestion is picked
    if (!E.GOOGLE_PLACES_KEY) throw Object.assign(new Error("not_configured"), { code: 503 });
    const d = await get("https://places.googleapis.com/v1/places:autocomplete", { method: "POST", headers: { "Content-Type": "application/json", "X-Goog-Api-Key": E.GOOGLE_PLACES_KEY }, body: JSON.stringify({ input: q, includedPrimaryTypes: ["locality", "administrative_area_level_1", "administrative_area_level_2"] }) });
    return (d.suggestions || []).filter(s => s.placePrediction).slice(0, 8).map(s => { const p = s.placePrediction, f = p.structuredFormat || {}; return { id: "gp-" + p.placeId, name: f.mainText?.text || p.text?.text, region: f.secondaryText?.text || "", country: "", lat: null, lon: null }; });
  }
};
async function resolveGoogle(id) {
  if (!E.GOOGLE_PLACES_KEY) throw Object.assign(new Error("not_configured"), { code: 503 });
  const d = await get(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}`, { headers: { "X-Goog-Api-Key": E.GOOGLE_PLACES_KEY, "X-Goog-FieldMask": "location" } });
  return { lat: d.location.latitude, lon: d.location.longitude };
}
function limited(ip) { const t = Date.now(), a = (hits.get(ip) || []).filter(x => t - x < 60000); a.push(t); hits.set(ip, a); return a.length > 60; }

http.createServer(async (req, res) => {
  let u,p; try {u=new URL(req.url,"http://x");p=decodeURIComponent(u.pathname);} catch {return json(res,400,{error:"bad_request"});}
  if(p.startsWith("/api/auth/"))return require("./lib/auth")(req,res,p,json);
  if (p === "/api/places" || p === "/api/place") {
    if (limited(req.socket.remoteAddress)) return json(res, 429, { error: "rate_limited" }, { "Retry-After": "30" });
    try {
      if (p === "/api/place") { const id = u.searchParams.get("id") || ""; if (!/^gp-[\w-]{5,200}$/.test(id) || PROVIDER !== "google") return json(res, 400, { error: "bad_request" }); return json(res, 200, await resolveGoogle(id.slice(3))); }
      const q = (u.searchParams.get("q") || "").trim();
      if (!/^[\p{L}\p{M}\s.'’,-]{2,60}$/u.test(q)) return json(res, 400, { error: "bad_query" });
      const key = PROVIDER + ":" + q.toLowerCase(), hit = cache.get(key);
      if (hit && Date.now() - hit.t < 6e5) return json(res, 200, { results: hit.v });
      if (!providers[PROVIDER]) return json(res, 503, { error: "not_configured" });
      const v = await providers[PROVIDER](q); if (cache.size > 500) cache.clear(); cache.set(key, { t: Date.now(), v });
      return json(res, 200, { results: v });
    } catch (e) { console.error("places error:", e.message); return json(res, e.code || 502, { error: e.code === 503 ? "not_configured" : "upstream_error" }); }
  }
  if (p === "/api/usage") return json(res,200,require("./lib/usage").report());
  if (p === "/api/providers") return json(res, 200, { build: 7.2, providers: hotels.status() });
  if (p === "/api/hotels/search") {
    if (limited(req.socket.remoteAddress)) return json(res, 429, { error: "rate_limited" });
    const g = k => u.searchParams.get(k) || "", num = (k, a, b) => { const n = +g(k); return Number.isInteger(n) && n >= a && n <= b ? n : null; };
    const ages = g("ages") ? g("ages").split(",").map(Number) : [], d = s => /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(new Date(s));
    const q = { serp: E.ENABLE_SERPAPI !== "0" && +g("rooms") === 1, rapid: E.ENABLE_DATACRAWLER !== "0", city: g("city"), country: g("country"), lat: +g("lat"), lon: +g("lon"), checkin: g("checkin"), checkout: g("checkout"), adults: num("adults", 1, 8), rooms: num("rooms", 1, 4), ages };
    q.nights = d(q.checkin) && d(q.checkout) ? Math.round((new Date(q.checkout) - new Date(q.checkin)) / 864e5) : 0;
    if (!/^[\p{L}\p{M}\s.'’,-]{2,60}$/u.test(q.city) || !g("lat") || !g("lon") || Math.abs(q.lat)>90 || Math.abs(q.lon)>180 || !isFinite(q.lat) || !isFinite(q.lon) || !q.adults || !q.rooms || q.adults < q.rooms || q.nights < 1 || q.nights > 30 || q.checkin < new Date().toISOString().slice(0, 10) || ages.length > 6 || ages.some(a => !(a >= 0 && a <= 17))) return json(res, 400, { error: "bad_request" });
    if(req.method==="POST" && g("page")){
      try{return json(res,200,await hotels.extend(q,Number(g("page"))));}
      catch(e){return json(res,e.message==="expired"?409:502,{error:e.message==="expired"?"expired":"page_failed"});}
    }
    try { return json(res, 200, await hotels.search(q)); } catch (e) { console.error("search error:", e.message); return json(res, 502, { error: "search_failed" }); }
  }
  const f = p === "/" ? "/index.html" : p;
  res.setHeader("X-Content-Type-Options","nosniff");
  res.setHeader("X-Frame-Options","DENY");
  if(f==="/login.html"){
    res.setHeader("Cache-Control","no-store");
    res.setHeader("Content-Security-Policy","default-src \x27self\x27; object-src \x27none\x27; base-uri \x27none\x27; frame-ancestors \x27none\x27; form-action \x27none\x27");
  }
  if (f.includes("..") || !/^\/(?:[\w-]+\.html|(?:js|css|images)\/[\w\/.-]+)$/.test(f)) { res.writeHead(404); return res.end("Not found"); }
  fs.readFile(path.join(__dirname, f), (err, b) => err ? (res.writeHead(404), res.end("Not found")) : (res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }), res.end(b)));
}).listen(PORT, E.RENDER ? "0.0.0.0" : "127.0.0.1", () => console.log(`Flexi Hotels on http://${E.RENDER ? "0.0.0.0" : "127.0.0.1"}:${PORT}  (places provider: ${PROVIDER}) – build 7.2`
  + `\nLiteAPI key: ${E.LITEAPI_KEY ? "found (" + E.LITEAPI_KEY.length + " characters)" : "NOT set -> only demo data for 4 cities"}`));
