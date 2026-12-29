// Run: node check-liteapi.js   – tests your LiteAPI key directly, outside the website, and prints the real reason for any failure.
const fs = require("fs"), path = require("path");
try { for (const l of fs.readFileSync(path.join(__dirname, ".env"), "utf8").split(/\r?\n/)) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)$/); if (!m || l.trim().startsWith("#")) continue; const v = m[2].replace(/\s+#.*$/, "").trim().replace(/^(["'])(.*)\1$/, "$2"); if (!(m[1] in process.env)) process.env[m[1]] = v; } } catch { console.log("! No .env file found in this folder."); }
const key = process.env.LITEAPI_KEY, d = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
console.log("Node", process.version, "| key:", key ? `set (${key.length} chars)` : "MISSING");
if (!key) process.exit(1);
if (/^["'\s]|["'\s]$/.test(key) || /#/.test(key)) console.log("! Key contains quotes, spaces or '#': remove them from .env (write LITEAPI_KEY=abc123 with nothing else on the line).");
(async () => {
  const base = process.env.LITEAPI_URL || "https://api.liteapi.travel/v3.0";
  for (const city of ["Mumbai", "Nashik"]) {   // static hotel listing (no prices)
    try { const r = await fetch(`${base}/data/hotels?countryCode=IN&cityName=${city}&limit=5`, { headers: { "X-API-Key": key }, signal: AbortSignal.timeout(15000) }); const t = await r.text(); let n = ""; try { n = ` | hotels listed: ${JSON.parse(t).data?.length ?? 0}`; } catch { }
      console.log(`LISTING ${city}: HTTP ${r.status}${n}\n   ${t.slice(0, 200).replace(/\s+/g, " ")}`); } catch (e) { console.log(`LISTING ${city}: FAILED – ${e.message} (${e.cause?.code || e.name})`); }
  }
  for (const city of ["Mumbai", "Nashik"]) {
    try {
      const r = await fetch((process.env.LITEAPI_URL || "https://api.liteapi.travel/v3.0") + "/hotels/rates", { method: "POST", signal: AbortSignal.timeout(15000),
        headers: { "X-API-Key": key, "Content-Type": "application/json", accept: "application/json" },
        body: JSON.stringify({ occupancies: [{ adults: 2, children: [] }], currency: "INR", guestNationality: "IN", checkin: d(30), checkout: d(31), cityName: city, countryCode: "IN", includeHotelData: true, limit: 5, maxRatesPerHotel: 3, timeout: 8 }) });
      const t = await r.text(); let n = ""; try { n = ` | hotels with rates: ${JSON.parse(t).data?.length ?? 0}`; } catch { }
      console.log(`${city}: HTTP ${r.status}${n}${r.status === 204 ? " (204 = no availability)" : ""}\n   ${t.slice(0, 350).replace(/\s+/g, " ")}`);
    } catch (e) { console.log(`${city}: REQUEST FAILED – ${e.message} (${e.cause?.code || e.name}) ${e.cause?.message || ""}`); }
  }
})();
