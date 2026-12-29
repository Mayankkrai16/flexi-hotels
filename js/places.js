/* Destination autocomplete (calls our own /api/places proxy – no keys in the browser) + coverage matching */
const POPULAR = [["Mumbai","Maharashtra",19.0760,72.8777],["Delhi","Delhi",28.6139,77.2090],["Pune","Maharashtra",18.5204,73.8567],["Jaipur","Rajasthan",26.9124,75.7873],["Goa","Goa",15.4909,73.8278],["Bengaluru","Karnataka",12.9716,77.5946],["Hyderabad","Telangana",17.3850,78.4867],["Chennai","Tamil Nadu",13.0827,80.2707],["Kolkata","West Bengal",22.5726,88.3639],["Udaipur","Rajasthan",24.5854,73.7125],["Manali","Himachal Pradesh",32.2396,77.1887],["Shimla","Himachal Pradesh",31.1048,77.1734],["Lucknow","Uttar Pradesh",26.8467,80.9462],["Kochi","Kerala",9.9312,76.2673],["Ahmedabad","Gujarat",23.0225,72.5714]].map(([name,region,lat,lon])=>({id:"pop-"+name,name,region,country:"India",lat,lon}));
const km = (a, b) => { const r = x => x * Math.PI / 180, h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
const destFor = p => p && p.lat != null ? DESTINATIONS.filter(d => km(d, p) <= d.r).sort((a, b) => km(a, p) - km(b, p))[0] : null;
const placeLabel = p => [p.name, p.region, p.country].filter((x, i, a) => x && a.indexOf(x) === i).join(", ");
const placeParams = p => p ? { place: p.name, region: p.region || "", country: p.country || "", lat: p.lat, lon: p.lon } : {};
const paramsToPlace = P => P.get("place") && P.get("lat") ? { name: P.get("place"), region: P.get("region") || "", country: P.get("country") || "", lat: +P.get("lat"), lon: +P.get("lon") } : null;
const destPlace = d => ({ name: d.name, region: d.region, country: d.country, lat: d.lat, lon: d.lon });

function makePicker(root, { id, onSelect, onClear, placeholder = "Search any city or region" }) {
  root.innerHTML = `<input id="${id}" role="combobox" aria-expanded="false" aria-controls="${id}-list" aria-autocomplete="list" autocomplete="off" placeholder="${placeholder}">
    <button type="button" class="pk-x" hidden aria-label="Clear destination">×</button><ul class="pk-list" id="${id}-list" role="listbox" hidden></ul>`;
  const inp = $("input", root), list = $("ul", root), x = $(".pk-x", root);
  let items = [], act = -1, timer, ctl, place = null, seq = 0;
  const open = on => { list.hidden = !on; inp.setAttribute("aria-expanded", on); if (!on) act = -1; };
  const row = (p, i) => `<li role="option" id="${id}-o${i}" data-i="${i}"><span><b>${esc(p.name)}</b><small>${esc([p.region, p.country].filter(Boolean).join(", "))}</small></span></li>`;
  const show = (head, rows, msg, retry) => {
    items = rows; act = -1;
    list.innerHTML = (msg ? `<li class="pk-msg" role="presentation">${msg}${retry ? ' <button type="button" class="btn alt sm" data-retry>Try again</button>' : ""}</li>` : "") +
      (rows.length ? (head ? `<li class="pk-h" role="presentation">${head}</li>` : "") + rows.map(row).join("") : ""); open(true);
  };
  const covered = () => POPULAR;
  const suggestions = msg => { const r = store.get("places", []); show(r.length ? "Recent and popular destinations" : "Popular destinations in India", [...r, ...covered().filter(c => !r.some(y => y.name === c.name))].slice(0, 6), msg); };
  async function query(q) {
    const my = ++seq; ctl?.abort(); ctl = new AbortController(); show("", [], '<span class="pk-spin" aria-hidden="true"></span> Searching places…');
    try {
      const r = await fetch("/api/places?q=" + encodeURIComponent(q), { signal: ctl.signal }), d = await r.json().catch(() => ({}));
      if (my !== seq) return;
      if (!r.ok) throw new Error(d.error || r.status);
      d.results.length ? show("", d.results) : show("", [], `No places match “${esc(q)}”. Check the spelling or try a larger nearby city.`);
    } catch (e) {
      if (e.name === "AbortError" || my !== seq) return;
      suggestions("Place search is unavailable right now. Pick a destination below or"); list.firstChild.innerHTML = 'Place search is unavailable right now. <button type="button" class="btn alt sm" data-retry>Try again</button>';
    }
  }
  async function pick(p) {
    if (p.lat == null) { try { const r = await fetch("/api/place?id=" + encodeURIComponent(p.id)); Object.assign(p, await r.json()); if (p.lat == null) throw 0; } catch { return suggestions("Couldn't load that place. Try another."); } }
    place = p; inp.value = placeLabel(p); x.hidden = false; open(false);
    store.set("places", [p, ...store.get("places", []).filter(y => y.name !== p.name || y.region !== p.region)].slice(0, 3)); onSelect?.(p);
  }
  const clear = () => { place = null; inp.value = ""; x.hidden = true; onClear?.(); };
  inp.addEventListener("input", () => { clearTimeout(timer); if (place) { place = null; x.hidden = true; onClear?.(); }
    const q = inp.value.trim(); if (q.length < 2) { seq++; ctl?.abort(); return q ? show("", [], "Keep typing – enter at least 2 letters.") : suggestions(); } show("", [], '<span class="pk-spin" aria-hidden="true"></span> Searching places…'); timer = setTimeout(() => query(q), 250); });
  inp.addEventListener("focus", () => { if (!place && inp.value.trim().length < 2) suggestions(); });
  inp.addEventListener("keydown", e => {
    const o = $$("[role=option]", list);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (list.hidden) return inp.dispatchEvent(new Event("focus")); act = (act + (e.key === "ArrowDown" ? 1 : -1) + o.length) % o.length; o.forEach((n, i) => n.setAttribute("aria-selected", i === act)); inp.setAttribute("aria-activedescendant", o[act]?.id || ""); }
    else if (e.key === "Enter" && !list.hidden && act >= 0) { e.preventDefault(); pick(items[act]); }
    else if (e.key === "Escape") open(false);
  });
  list.addEventListener("mousedown", e => e.preventDefault());
  list.addEventListener("click", e => { const li = e.target.closest("[role=option]"); if (li) pick(items[+li.dataset.i]); else if (e.target.closest("[data-retry]")) inp.value.trim().length >= 2 ? query(inp.value.trim()) : suggestions(); });
  x.addEventListener("click", () => { clear(); inp.focus(); });
  document.addEventListener("click", e => { if (!root.contains(e.target)) open(false); });
  return { get place() { return place; }, get text() { return inp.value.trim(); }, set(p) { place = p; inp.value = placeLabel(p); x.hidden = false; }, clear };
}
