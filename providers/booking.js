// Booking.com Demand API 3.1 – slot reserved. Requires Managed Affiliate Partner approval; cannot be self-served.
// To implement: POST /accommodations/search (sandbox: demandapi-sandbox.booking.com/3.1) with Bearer key + X-Affiliate-Id, then map to the common offer shape (see liteapi.js).
exports.id = "booking"; exports.name = "Booking.com";
exports.requires = "Managed Affiliate Partner approval + Partner Centre access (via your Booking.com account manager); then BOOKING_API_KEY and BOOKING_AFFILIATE_ID. https://developers.booking.com/demand";
exports.configured = () => false;   // flip once search() is implemented against your approved credentials
exports.search = async () => { throw new Error("not_implemented"); };
