// DEMO DATA ONLY: the original project's hand-entered hotels for 4 cities. Not live prices. Shown only when no real provider is configured (or DEMO_DATA=1).
const vm = require("vm"), fs = require("fs"), path = require("path");
const { HOTELS, DESTINATIONS } = vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../data/demo.js"), "utf8") + ";({HOTELS,DESTINATIONS})");
const km = (a, b) => { const r = x => x * Math.PI / 180; return 12742 * Math.asin(Math.sqrt(Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2)); };
exports.id = "demo"; exports.name = "Demo data"; exports.demo = true; exports.requires = "Sample data from the original project.";
exports.configured = () => true;
exports.search = async q => {
  const d = DESTINATIONS.filter(x => km(x, q) <= x.r).sort((a, b) => km(a, q) - km(b, q))[0]; if (!d) return [];
  const c = q.checkin.replace(/-/g, ""), o = q.checkout.replace(/-/g, ""), e = encodeURIComponent;
  const url = (h, s) => s === "Goibibo" ? h.goibibo.replace(/checkin=\d+&checkout=\d+/, `checkin=${c}&checkout=${o}`) : s === "Booking.com" ? `https://www.booking.com/searchresults.html?ss=${e(h.name + " " + h.city)}&checkin=${q.checkin}&checkout=${q.checkout}&group_adults=${q.adults}&no_rooms=${q.rooms}`
    : `https://www.makemytrip.com/hotels/hotel-listing/?searchText=${e(h.name + " " + h.city)}&checkin=${c.slice(4)}${c.slice(0, 4)}&checkout=${o.slice(4)}${o.slice(0, 4)}&roomStayQualifier=${q.adults}e0e`;
  return HOTELS.filter(h => h.dest === d.id).map(h => ({ id: "demo:" + h.id, name: h.name, address: null, city: h.city, lat: null, lon: null, stars: h.stars, rating: null, image: h.img,
    offers: Object.entries(h.prices).map(([s, p]) => ({ provider: "demo-" + s, providerName: s, demo: true, offerId: h.id + s, room: "Standard room (unverified)", board: null, refundable: null, currency: "INR",
      perNight: p, total: p * q.nights * q.rooms, taxesIncluded: null, url: url(h, s) })) }));
};
