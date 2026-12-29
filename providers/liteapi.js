// LiteAPI (Nuitée) – implemented from the published OpenAPI spec (POST /v3.0/hotels/rates, X-API-Key header). Free sandbox key at liteapi.travel.
// NOT verified against live responses (no key was available while building). Field names are parsed defensively.
// Codes per the docs: RO, BI (breakfast), HB, FB, AI, DI, LI, BDI, BLI, LDI (BB kept as an alias)
const BOARD = { RO: "room_only", BI: "breakfast", BB: "breakfast", BDI: "breakfast", BLI: "breakfast", HB: "half_board", FB: "full_board", AI: "all_inclusive", DI: "other_meals", LI: "other_meals", LDI: "other_meals" };
exports.id = "liteapi"; exports.name = "LiteAPI";
exports.requires = "Free sandbox key from liteapi.travel → set LITEAPI_KEY. Live keys are issued from their dashboard.";
exports.configured = () => !!process.env.LITEAPI_KEY;
async function rates(q) {
  let r; try { r = await require("../lib/usage").request("liteapi",(process.env.LITEAPI_URL || "https://api.liteapi.travel/v3.0") + "/hotels/rates", { method: "POST", signal: AbortSignal.timeout(8500),
    headers: { "X-API-Key": process.env.LITEAPI_KEY, "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({ occupancies: Array.from({ length: q.rooms }, (_, i) => ({ adults: Math.floor(q.adults/q.rooms) + Number(i < q.adults % q.rooms), children: q.ages.filter((_, j) => j % q.rooms === i) })), currency: "INR", guestNationality: "IN", checkin: q.checkin, checkout: q.checkout, cityName: q.city, countryCode: "IN", includeHotelData: true, limit: 40, maxRatesPerHotel: 5, timeout: 8 }) });
  } catch (e) {   // network-level failure: DNS, refused, TLS, timeout
    const c = e.cause?.code || e.name; console.error(`[liteapi] request failed: ${e.message} (${c})`);
    throw Object.assign(new Error(c === "TimeoutError" ? "timeout" : "network"), { detail: c });
  }
  if (r.status === 429) throw Object.assign(new Error("rate_limited"), { detail: "HTTP 429" });
  if (r.status === 204 || r.status === 404) return [];  // documented: 204 = no availability found
  if (!r.ok) {
    console.error(`[liteapi] HTTP ${r.status} for "${q.city}": ${(await r.text()).slice(0, 300)}`);   // server log only, never sent to the browser
    throw Object.assign(new Error(r.status === 401 || r.status === 403 ? "auth" : r.status === 400 ? "rejected" : "upstream"), { detail: "HTTP " + r.status });
  }
  const j = await r.json(), meta = new Map((j.hotels || []).map(h => [h.id, h])), n = q.nights, out = [];
  if (process.env.PROVIDER_DEBUG === "1") console.log("[liteapi] sample:", JSON.stringify({ hotel: (j.hotels || [])[0], rate: j.data?.[0]?.roomTypes?.[0]?.rates?.[0] }).slice(0, 1800));
  for (const d of j.data || []) {
    const m = meta.get(d.hotelId) || {}, offers = [];
    for (const rt of d.roomTypes || []) for (const rate of rt.rates || []) {
      const t = rate.retailRate?.total?.[0]; if (!t || t.amount == null || (t.currency && t.currency !== "INR")) continue;
      offers.push({ provider: "liteapi", providerName: "LiteAPI", demo: false, offerId: rt.offerId || rate.rateId, room: rate.name || "Room", board: BOARD[rate.boardType] ?? null,
        refundable: rate.cancellationPolicies?.refundableTag === "RFN" ? true : rate.cancellationPolicies?.refundableTag === "NRFN" ? false : null,
        currency: t.currency || "INR", total: Math.round(t.amount), perNight: Math.round(t.amount / n), taxesIncluded: null, url: null });
    }
    if (offers.length) out.push({ id: "liteapi:" + d.hotelId, name: m.name, address: m.address, city: m.city || q.city, lat: m.latitude ?? m.location?.latitude ?? null, lon: m.longitude ?? m.location?.longitude ?? null,
      stars: m.starRating ?? null, rating: m.rating ?? null, reviewCount: m.reviewCount ?? null, ...extras(m), image: m.main_photo || m.mainPhoto || null, offers: offers.sort((a, b) => a.total - b.total).slice(0, 8) });
  }
  return out.filter(h => h.name);
}
// Hotel listing without prices (GET /data/hotels). Real hotel content only; offers stay empty.
async function listing(q) {
  try {
    const r = await require("../lib/usage").request("liteapi",`${process.env.LITEAPI_URL || "https://api.liteapi.travel/v3.0"}/data/hotels?countryCode=IN&cityName=${encodeURIComponent(q.city)}&limit=30`, { headers: { "X-API-Key": process.env.LITEAPI_KEY, accept: "application/json" }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) { console.error(`[liteapi] listing HTTP ${r.status} for "${q.city}"`); return []; }
    return ((await r.json()).data || []).filter(m => m.name).map(m => ({ id: "liteapi:" + m.id, name: m.name, address: m.address, city: m.city || q.city, lat: m.latitude ?? null, lon: m.longitude ?? null,
      stars: m.stars ?? m.starRating ?? null, rating: m.rating ?? null, reviewCount: m.reviewCount ?? null, ...extras(m), image: m.main_photo || m.thumbnail || null, offers: [] }));
  } catch (e) { console.error("[liteapi] listing failed:", e.message); return []; }
}
exports.search = async q => {
  if (q.country !== "India") return [];
  let priced = [], err = null; try { priced = await rates(q); } catch (e) { err = e; }
  const byId=new Map(priced.map(h=>[h.id,h]));
  const extra=[];
  for(const hotel of await listing(q)){
    const rate=byId.get(hotel.id);
    if(!rate){extra.push(hotel);continue;}
    // Recover absent metadata only through identical LiteAPI IDs.
    if((rate.lat==null || rate.lon==null) && hotel.lat!=null && hotel.lon!=null){
      rate.lat=hotel.lat; rate.lon=hotel.lon;
    }
    for(const key of ['image','address','stars','rating','reviewCount']) rate[key]??=hotel[key];
  }
  if (err && !extra.length) throw err;                 // nothing to show: report the real error
  return [...priced, ...extra];
};

function extras(m) {
  return {description: typeof m.hotelDescription==="string"?m.hotelDescription.replace(/<[^>]+>/g," "):null,
    propertyType:typeof m.hotelType==="string"?m.hotelType:null,
    images:Array.isArray(m.hotelImages)?m.hotelImages.map(x=>x.url).filter(x=>typeof x==="string").slice(0,6):[],
    amenities:Array.isArray(m.hotelFacilities)?m.hotelFacilities.filter(x=>typeof x==="string"):[]};
}
