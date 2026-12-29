/* Flexi Hotels – front end. All hotel data and prices come from /api/hotels/search (server-side providers). */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const inr = n => "₹" + Number(n).toLocaleString("en-IN");
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem("fx_" + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("fx_" + k, JSON.stringify(v)); } catch { } } };
const iso = d => d.toISOString().slice(0, 10), addDays = (s, n) => { const d = new Date(s + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const fmtDate = s => new Date(s + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const BOARD = { other_meals: "Meals included (not breakfast)", room_only: "Room only", breakfast: "Breakfast included", half_board: "Half board", full_board: "Full board", all_inclusive: "All inclusive" };
const boardTxt = b => BOARD[b] || "Meals: not stated", cancelTxt = r => r === true ? "Free cancellation" : r === false ? "Non-refundable" : "Cancellation: not stated";
const ERR = { rate_limited: "hit its rate limit", timeout: "timed out", unavailable: "is temporarily unavailable", auth: "is not accepting our credentials (check the API key on the server)", rejected: "rejected this search request", network: "could not be reached" };

/* ---------- search state <-> URL ---------- */
function defaults() { const t = iso(new Date()), s = store.get("dates", null); return s && s.in >= t && s.out > s.in ? s : { in: addDays(t, 1), out: addDays(t, 2) }; }
function fromParams(P) {
  const d = defaults();
  return { serp:P.get("serp")==="1", rapid:P.get("rapid")==="1", place: paramsToPlace(P), in: P.get("in") || d.in, out: P.get("out") || d.out, adults: +P.get("adults") || store.get("guests",2), ages: (P.get("ages") || "").split(",").filter(x => x !== "").map(Number), rooms: +P.get("rooms") || store.get("rooms",1) };
}
const toParams = S => new URLSearchParams({ ...(S.serp && S.rooms===1 ? {serp:"1"} : {}), ...(S.rapid ? {rapid:"1"} : {}), ...placeParams(S.place), in: S.in, out: S.out, adults: S.adults, rooms: S.rooms, ...(S.ages.length ? { ages: S.ages.join(",") } : {}) });
const nightsOf = S => Math.max(1, Math.round((new Date(S.out) - new Date(S.in)) / 864e5));

/* ---------- shared layout / wishlist ---------- */
const wish = () => store.get("wish", []);
function toast(msg) { $(".toast")?.remove(); const t = Object.assign(document.createElement("div"), { className: "toast", textContent: msg, role: "status" }); document.body.append(t); setTimeout(() => t.remove(), 1800); }
function updateCount() { const n = wish().length, e = $("#wcount"); if (e) { e.textContent = n; e.hidden = !n; } }
function layout() {
  const pg = new URLSearchParams(location.search).get("saved") === "1" ? "saved" : document.body.dataset.page, cur = k => pg === k ? 'aria-current="page"' : "";
  $("#hdr").outerHTML = `<header class="hdr"><div class="wrap"><a class="logo" href="index.html"><i></i><span>Flexi Hotels</span></a><nav class="nav" aria-label="Main"><a href="index.html" ${cur("home")}>Home</a><a href="search.html" ${cur("search")}>Search</a><a href="search.html?saved=1" ${cur("saved")}>Saved<span class="cnt" id="wcount" hidden></span></a></nav></div></header>`;
  $("#ftr").outerHTML = `<footer class="ftr"><div class="wrap"><p><b>Flexi Hotels</b> is a college project. Prices come from the providers listed on each result, for your dates and guests, and can change before booking. Entries marked <b>Demo data</b> are samples, not live prices.</p><p><button class="chip" id="usage">Request activity</button></p></div></footer>`;
  updateCount();
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-wish]"); if (!b) return; const h = JSON.parse(b.dataset.wish); let w = wish(); const on = !w.some(x => x.id === h.id);
  w = on ? [...w, h] : w.filter(x => x.id !== h.id); store.set("wish", w); updateCount(); toast(on ? "Saved to your wishlist" : "Removed from your wishlist");
  b.setAttribute("aria-pressed", on); if (!b.classList.contains("save")) b.textContent = on ? "♥ Saved" : "♡ Save"; else b.textContent = on ? "♥" : "♡";
  if (document.body.dataset.page === "saved" && !on) document.body.dispatchEvent(new Event("wishchange"));
});

/* ---------- search form (used on home and search pages) ---------- */
function formHTML() {
  const sel = (id, n, lab, v) => `<div><label for="${id}">${lab}</label><select id="${id}">${Array.from({ length: n }, (_, i) => `<option ${i + (id === "kids" ? 0 : 1) === v ? "selected" : ""}>${i + (id === "kids" ? 0 : 1)}</option>`).join("")}</select></div>`;
  return `<div class="q"><label for="f-place">Destination</label><div class="pk" id="pk"></div></div><div><label for="in">Check-in</label><input type="date" id="in"></div><div><label for="out">Check-out</label><input type="date" id="out"></div>
  ${sel("adults", 8, "Adults", 2)}${sel("kids", 5, "Children", 0)}${sel("rooms", 4, "Rooms", 1)}<div class="ages" id="ages"></div>`;
}
function bindForm(S, onPick) {
  $("#sgrid").insertAdjacentHTML("afterbegin", formHTML());
  $("#sgrid").insertAdjacentHTML("afterend", '<label style="display:flex;align-items:center;gap:8px;margin-top:12px"><input style="width:17px;height:17px" type="checkbox" id="rapid"> Include Booking COM via DataCrawler (uses your search quota)</label>');
  $("#sgrid").insertAdjacentHTML("afterend",'<label class="chk" style="margin-top:12px"><input type="checkbox" id="serp"> Google Hotels via SerpApi (one room, uses quota)</label>');
  const syncSerp=()=>{
    const disabled=Number($("#rooms").value)>1;
    $("#serp").disabled=disabled;
    if(disabled)S.serp=false;
    $("#serp").checked=!!S.serp;
  };
  $("#serp").onchange=e=>S.serp=e.target.checked;
  $("#rooms").addEventListener("change",syncSerp);
  $("#rapid").checked = !!S.rapid;
  $("#rapid").onchange = e => S.rapid = e.target.checked;
  $("#sform").addEventListener("submit",e=>{if(S.adults<S.rooms){e.preventDefault();e.stopImmediatePropagation();toast("Select at least one adult per room");}});
  const pk = makePicker($("#pk"), { id: "f-place", onSelect: p => { S.place = p; onPick?.(); }, onClear: () => S.place = null }); if (S.place) pk.set(S.place);
  $("#in").value = S.in; $("#out").value = S.out; $("#in").min = iso(new Date()); $("#adults").value = S.adults; $("#rooms").value = S.rooms; $("#kids").value = S.ages.length;
  const ages = () => { $("#ages").innerHTML = S.ages.map((a, i) => `<div><label for="age${i}">Child ${i + 1} age</label><select id="age${i}" data-age="${i}">${Array.from({ length: 18 }, (_, y) => `<option ${y === a ? "selected" : ""}>${y}</option>`).join("")}</select></div>`).join(""); };
  ages();syncSerp();
  $("#sform").addEventListener("change", e => {
    if (e.target.id === "kids") { const n = +e.target.value; S.ages = Array.from({ length: n }, (_, i) => S.ages[i] ?? 8); ages(); }
    if (e.target.dataset.age) S.ages[+e.target.dataset.age] = +e.target.value;
    S.in = $("#in").value; S.out = $("#out").value; if (S.out <= S.in) $("#out").value = S.out = addDays(S.in, 1); $("#out").min = addDays(S.in, 1); S.adults = +$("#adults").value; S.rooms = +$("#rooms").value;
  });
  $("#out").min = addDays(S.in, 1); return pk;
}

/* ---------- HOME ---------- */
function home() {
  const S = fromParams(new URLSearchParams()), pk = bindForm(S);
  $("#sform").addEventListener("submit", e => { e.preventDefault(); if (!S.place) { toast("Choose a destination from the suggestions"); return $("#f-place").focus(); } store.set("dates", { in: S.in, out: S.out }); location.href = "search.html?" + toParams(S); });
  historyRows();
  $("#destinations").innerHTML=["Goa","Mumbai","Shimla","Delhi"].map((city,i)=>'<a href="search.html" data-city="'+city+'"><img src="images/'+city+'/'+[2,1,1,3][i]+'.jpg" alt=""><span>'+city+' ↗</span></a>').join('');
  $("#destinations").onclick=e=>{
    const a=e.target.closest("a"); if(a)a.href="search.html?"+toParams({...S,place:POPULAR.find(p=>p.name===a.dataset.city)});
  };
  $("#pop").innerHTML = POPULAR.map(p => { S.place = p; return `<a class="chip" href="search.html?${toParams({ ...S, place: p })}">${p.name}</a>`; }).join(""); S.place = null;
  $("#pop").onclick=e=>{
    const a=e.target.closest("a"); if(a)a.href="search.html?"+toParams({...S,place:POPULAR.find(p=>p.name===a.textContent)});
  };

}

/* ---------- RESULTS ---------- */
const best = h => h.offers[0], rev = h => h.rating != null ? `<span class="rate">${Number(h.rating).toFixed(1)}</span>${h.reviewCount ? ` <span class="muted sm">${h.reviewCount} reviews</span>` : ""}` : "";
function offerRows(h, n, max = 3) {
  const top = best(h).total, seen = new Set(), per = h.offers.filter(o => !seen.has(o.provider) && seen.add(o.provider));   // cheapest offer per provider
  return `<ul class="ladder">${per.slice(0, max).map((o, i) => `<li class="${i ? "" : "best"}"><span>${esc(o.providerName)}</span><span class="bar"><b style="width:${Math.round(top / o.total * 100)}%"></b></span><span class="p">${inr(o.perNight)}</span></li>`).join("")}</ul>`;
}
function card(h, S) {
  if (!h.offers.length) return cardNoPrice(h,S);
  const o = best(h), n = nightsOf(S), saved = wish().some(x => x.id === h.id), snap = esc(JSON.stringify({ id: h.id, name: h.name, city: h.city, image: h.image, rating:h.rating, stars:h.stars, lat: S.place.lat, lon: S.place.lon, place: S.place.name, region: S.place.region, country: S.place.country }));
  const provs = [...new Set(h.offers.map(x => x.providerName))];
  return `<article class="card"><div class="ph"><a href="hotel.html?id=${encodeURIComponent(h.id)}&stay=${encodeURIComponent(toParams(S))}">${h.image ? `<img src="${esc(h.image)}" alt="${esc(h.name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'noimg',textContent:'No photo'}))">` : '<div class="noimg">No photo</div>'}</a>
  ${o.demo ? '<span class="tag demo">Demo data</span>' : ""}<button class="save" data-wish="${snap}" aria-pressed="${saved}" aria-label="Save ${esc(h.name)}">${saved ? "♥" : "♡"}</button></div>
  <div class="b"><div><h3><a href="hotel.html?id=${encodeURIComponent(h.id)}&stay=${encodeURIComponent(toParams(S))}">${esc(h.name)}</a></h3><div class="meta">${esc(h.address || h.city)}${h.stars ? ` · <span class="stars">${"★".repeat(Math.round(h.stars))}</span>` : ""}</div>${rev(h) ? `<div style="margin-top:4px">${rev(h)}</div>` : ""}</div>
  <div class="meta">${facts(h,S)}</div>${choose(h)}
  ${offerRows(h, n)}${spread(h)}
  <div class="meta">${boardTxt(o.board)} · ${cancelTxt(o.refundable)}</div>
  <div class="top"><div><div class="price">${inr(o.perNight)} <small>/ night</small></div><div class="save-t">${inr(o.total)} total, ${n} night${n > 1 ? "s" : ""} · ${esc(o.providerName)}</div>${provs.length > 1 ? `<div class="sm muted">${provs.length} providers</div>` : ""}</div>
  <a class="btn sm" href="hotel.html?id=${encodeURIComponent(h.id)}&stay=${encodeURIComponent(toParams(S))}">${multi(h)?"Compare prices":"View offers"}</a></div></div></article>`;
}
function cardNoPrice(h,S) {
  return `<article class="card"><div class="ph"><a href="hotel.html?id=${encodeURIComponent(h.id)}&stay=${encodeURIComponent(toParams(S))}">${h.image ? `<img src="${esc(h.image)}" alt="${esc(h.name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'noimg',textContent:'No photo'}))">` : '<div class="noimg">No photo</div>'}</a></div>
  <div class="b"><div><h3><a href="hotel.html?id=${encodeURIComponent(h.id)}&stay=${encodeURIComponent(toParams(S))}">${esc(h.name)}</a></h3><div class="meta">${esc(h.address || h.city)}${h.stars ? ` · <span class="stars">${"★".repeat(Math.round(h.stars))}</span>` : ""}</div>${rev(h) ? `<div style="margin-top:4px">${rev(h)}</div>` : ""}</div>
  <div class="top"><div class="muted sm">No prices returned for these dates</div><a class="btn sm alt" href="hotel.html?id=${encodeURIComponent(h.id)}&stay=${encodeURIComponent(toParams(S))}">Details</a></div></div></article>`;
}
const banner = (d, S) => (d.hotels.length && d.hotels.every(h => !h.offers.length) && d.connected ? `<div class="callout warn"><b>Hotels found, but no prices.</b> The provider listed hotels in ${esc(S.place.name)} but returned no rates for ${fmtDate(S.in)} to ${fmtDate(S.out)}. Try other dates. If it happens everywhere, your API key may be a sandbox key with limited test inventory.</div>` : "") + (d.demo ? `<div class="callout warn"><b>Demo data.</b> No live hotel provider is connected, so the hotels and prices below are samples from the original project (four cities only). See the provider status on the home page.</div>` : "") +
  d.status.filter(s => !s.ok).map(s => `<div class="callout warn"><b>${esc(s.name)}</b> ${ERR[s.error] || "is temporarily unavailable"}${s.detail ? ` (${esc(s.detail)})` : ""}; results may be incomplete.</div>`).join("");

async function load(S,page) {
  const q = new URLSearchParams({ serp:S.serp && S.rooms===1?"1":"0", rapid:S.rapid?"1":"0", city: S.place.name, country: S.place.country, lat: S.place.lat, lon: S.place.lon, checkin: S.in, checkout: S.out, adults: S.adults, rooms: S.rooms, ages: S.ages.join(",") });
  if(page)q.set("page",page);
  const r = await fetch("/api/hotels/search?" + q,page?{method:"POST"}:{}), d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || "failed"); return d;
}
function search() {
  const P = new URLSearchParams(location.search), saved = P.get("saved") === "1", S = fromParams(P); let data = null;
  document.body.dataset.page = saved ? "saved" : "search"; $("#title").textContent = saved ? "Your saved hotels" : "Search hotels";
  const F = {many:P.get("many")==="1",pool:P.get("pool")==="1",parking:P.get("parking")==="1",kind:P.get("kind")||"",dist:P.get("dist")||"", min: P.get("min") || "", max: P.get("max") || "", stars: P.get("stars") || "", rating: P.get("rating") || "", bb: P.get("bb") === "1", fc: P.get("fc") === "1", sort: P.get("sort") || "low" };
  const set = () => Object.entries(F).forEach(([k, v]) => { const e = $("#f-" + k); if (e) e.type === "checkbox" ? e.checked = v : e.value = v; }); set();
  const read = () => Object.keys(F).forEach(k => { const e = $("#f-" + k); F[k] = e.type === "checkbox" ? e.checked : e.value.trim(); });
  const render = () => {
    if (!data) return; read(); const n = nightsOf(S), ok = o => (!F.bb || o.board === "breakfast") && (!F.fc || o.refundable === true);
    const priceFilter = F.min || F.max || F.bb || F.fc;   // unpriced hotels are hidden when a price/meal/cancellation filter is active
    let r = data.hotels.map(h => ({ ...h, offers: h.offers.filter(ok), unpriced: !h.offers.length })).filter(h => (h.offers.length || (h.unpriced && !priceFilter)) && (!F.min || !h.offers.length || best(h).perNight >= +F.min) && (!F.max || !h.offers.length || best(h).perNight <= +F.max) && (!F.stars || h.stars >= +F.stars) && (!F.rating || (h.rating ?? -1) >= +F.rating));
    r=r.filter(h=>(!F.many||multi(h)) && (!F.kind||h.propertyType===F.kind) && (!F.pool||h.amenities?.includes("Pool")) && (!F.parking||h.amenities?.includes("Free parking")) && (!F.dist||(distance(h,S)??Infinity)<=+F.dist));
    $("#budget").value=F.max||100000;
    const cmpP = f => (a, b) => (!a.offers.length || !b.offers.length) ? (!a.offers.length) - (!b.offers.length) : f(a, b);   // priced hotels first
    r.sort(cmpP({ low: (a, b) => best(a).total - best(b).total, high: (a, b) => best(b).total - best(a).total, rating: (a, b) => (b.rating ?? -1) - (a.rating ?? -1) }[F.sort]));
    history.replaceState(null, "", "?" + new URLSearchParams({ ...Object.fromEntries(toParams(S)), ...Object.fromEntries(Object.entries(F).filter(([, v]) => v && v !== "low").map(([k, v]) => [k, v === true ? 1 : v])) }));
    $("#count").textContent = `${r.length} of ${data.hotels.length} hotel${data.hotels.length === 1 ? "" : "s"} · ${n} night${n > 1 ? "s" : ""}, ${S.adults} adult${S.adults > 1 ? "s" : ""}${S.ages.length ? `, ${S.ages.length} child${S.ages.length > 1 ? "ren" : ""}` : ""}, ${S.rooms} room${S.rooms > 1 ? "s" : ""}`;
    $("#banner").innerHTML = banner(data, S);
    if(S.rapid || S.serp)showCoverage();
    $("#results").innerHTML = r.length ? r.map(h => card(h, S)).join("") : `<div class="empty"><h3>${data.hotels.length ? "No hotels match your filters" : !data.connected ? `No hotel provider is connected for ${esc(S.place.name)}` : `No hotels found for ${esc(S.place.name)}`}</h3><p class="muted" style="margin:0">${data.hotels.length ? "Try widening the price range or removing a filter. Breakfast and cancellation filters only match offers where the provider states those terms." : !data.connected ? "Only demo data for four cities is available until you add a hotel API key (LITEAPI_KEY in the server .env). See the provider status on the home page." : `The connected providers returned no hotels or availability for ${fmtDate(S.in)} to ${fmtDate(S.out)}. Try other dates, or a larger nearby city.`}</p></div>`;
    view(r);
  };
  let seq=0, busy=false, note="";
  function showCoverage(){
    const c=data.coverage,dc=data.status.find(s=>s.id==="datacrawler");
    if(!c)return;
    const google=data.status.find(s=>s.id==="serpapi");
    const sources=[];
    if(data.status.some(s=>s.id==="liteapi"))sources.push("LiteAPI "+c.lite);
    if(S.rapid)sources.push(dc ? "DataCrawler "+c.dc+" across "+c.pages+" page(s)" : "DataCrawler key missing");
    if(S.serp)sources.push(S.rooms!==1?"Google Hotels requires one room":google?"Google Hotels "+c.google:"SerpApi key missing");
    $("#banner").insertAdjacentHTML("beforeend",`<section class="coverage">
      <div><b>${c.multi} hotels with multiple prices${S.serp && S.rapid?" · "+c.triple+" with all three":""}</b>
      <div class="muted sm">Priced before filters · ${esc(sources.join(" · "))}</div></div>
      ${c.more?'<button id="moreRates" class="btn sm" '+(busy?'disabled':'')+'>'+(busy?'Checking…':'Check next page')+'</button>':''}
      <small>${c.more?'Each click uses up to one RapidAPI request. ':''}Room terms and taxes can differ. Google Hotels may include offers from other listed sites.</small>
      <small role="status">${esc(note)}</small></section>`);
    if(c.more)$("#moreRates").onclick=async()=>{
      if(busy)return;
      const ticket=seq;
      busy=true;note="";
      $("#moreRates").disabled=true;$("#moreRates").textContent="Checking…";
      try{
        const next=await load(S,c.pages+1);
        if(ticket!==seq)return;
        data=next;
        const n=data.coverage;
        note=n.added ? n.added+" new properties · "+(n.multi-c.multi)+" new matches." : "No new priced properties on this page.";
        snapshot(toParams(S).toString(),data);
        const kinds=$("#f-kind");
        for(const k of new Set(data.hotels.map(h=>h.propertyType).filter(Boolean))){
          if(!Array.from(kinds.options).some(o=>o.value===k))kinds.add(new Option(k,k));
        }
        for(const id of picks.keys()){
          const updated=data.hotels.find(h=>h.id===id);
          if(updated?.offers.length)picks.set(id,updated);
        }
      }catch(e){
        if(ticket!==seq)return;
        if(e.message==="expired"){
          c.more=false;note="The five-minute search expired. Search again to check more pages.";
        }else note="Could not load the next page. Your results are unchanged.";
      }finally{if(ticket===seq){busy=false;render()}}
    };
  }
  const go = async () => {
    if (!S.place) return toast("Choose a destination from the suggestions");
    const ticket=++seq;busy=false;note="";
    data=null; picks.clear(); tray(); $("#map").innerHTML="";
    $("#title").textContent="Stays in "+S.place.name;
    const q=toParams(S).toString();
    store.set("guests",S.adults);store.set("rooms",S.rooms);
    remember("trips",{id:q,q,name:S.place.name});
    store.set("dates", { in: S.in, out: S.out }); store.set("last", toParams(S).toString());
    $("#banner").innerHTML = ""; $("#count").textContent = "Searching providers…"; $("#results").innerHTML = Array(6).fill('<div class="sk" aria-hidden="true"></div>').join("");
    try {
      const res=await load(S); if(ticket!==seq)return; data=res; snapshot(q,data);
      const kinds=$("#f-kind"); kinds.length=1;
      for(const k of new Set(data.hotels.map(h=>h.propertyType).filter(Boolean))) kinds.add(new Option(k,k));
      kinds.value=F.kind; if(kinds.selectedIndex<0)kinds.selectedIndex=0;
      render();
    } catch (e) {if(ticket!==seq)return; console.error(e); data = null; $("#count").textContent = ""; $("#results").innerHTML = `<div class="empty"><h3>Search is unavailable right now</h3><p class="muted">${e.message === "rate_limited" ? "Too many searches. Please wait a moment." : "We couldn't reach the hotel search service. Check that the server is running and try again."}</p><button class="btn" id="retry">Try again</button></div>`; $("#retry").onclick = go; }
  };
  if (saved) { $("#views").hidden=true;$(".bar-t > div").hidden=true; bindSaved(); return; }
  const draft=fromParams(P);
  bindForm(draft);
  $("#sform").addEventListener("submit", e => { e.preventDefault();
    if(!draft.place)return toast("Select a destination first");
    Object.assign(S,draft,{ages:[...draft.ages]}); go();
  });
  $("#budget").oninput=e=>$("#f-max").value=e.target.value;
  $$("[data-view]").forEach(b=>b.onclick=()=>{store.set("view",b.dataset.view);render()});
  $("#filters").addEventListener("input", render); $("#f-sort").addEventListener("change", render);
  $("#f-clear").onclick = () => { Object.assign(F, {many:false,pool:false,parking:false,kind:"",dist:"", min: "", max: "", stars: "", rating: "", bb: false, fc: false, sort: "low" }); set(); render(); };
  if (!S.place || innerWidth > 960) $("#fbox").open = true;
  S.place ? go() : ($("#count").textContent = "", $("#results").innerHTML = '<div class="empty"><h3>Where are you going?</h3><p class="muted" style="margin:0">Choose a destination and your dates to compare live prices.</p></div>');
}
function bindSaved() {
  $("#fbox").closest("form").hidden = true; $(".srch").style.gridTemplateColumns = "1fr";
  $("#title").insertAdjacentHTML("afterend",'<input type="search" id="wishQuery" placeholder="Filter by hotel or city" aria-label="Filter saved hotels">');
  const draw = () => { const w = wish().filter(x=>(x.name+" "+x.city).toLowerCase().includes($("#wishQuery").value.toLowerCase())); $("#count").textContent = `${w.length} of ${wish().length} saved`; $("#results").innerHTML = w.length ? w.map(h => `<article class="card"><div class="ph">${h.image ? `<img src="${esc(h.image)}" alt="${esc(h.name)}">` : '<div class="noimg">No photo</div>'}<button class="save" data-wish="${esc(JSON.stringify(h))}" aria-pressed="true" aria-label="Remove ${esc(h.name)}">♥</button></div><div class="b"><h3>${esc(h.name)}</h3><div class="meta">${esc(h.city || "")}</div><p class="sm muted" style="margin:0">${h.rating ? "Guest rating "+esc(h.rating)+" · " : ""}Search again for current prices.</p><div class="top"><span></span><a class="btn sm" href="search.html?${new URLSearchParams({ ...placeParams({ name: h.place, region: h.region, country: h.country, lat: h.lat, lon: h.lon }), ...Object.fromEntries(toParams({ ...fromParams(new URLSearchParams()), place: null })) })}">Check prices</a></div></div></article>`).join("") : '<div class="empty"><h3>No saved hotels to show</h3><p class="muted" style="margin:0">Tap the heart on any hotel to keep it here.</p><a class="btn" href="search.html">Search hotels</a></div>'; };
  $("#wishQuery").oninput=draw; draw(); document.body.addEventListener("wishchange", draw); document.addEventListener("click", e => e.target.closest("[data-wish]") && setTimeout(draw, 0));
}

/* ---------- HOTEL DETAIL ---------- */
async function detail() {
  const id = new URLSearchParams(location.search).get("id"), box = $("#detail"), q = new URLSearchParams(location.search).get("stay") || store.get("last", null);
  const fail = (t, m) => box.innerHTML = `<div class="empty"><h3>${t}</h3><p class="muted">${m}</p><a class="btn" href="search.html">Search hotels</a></div>`;
  if (!q) return fail("Start from a search", "Offers depend on your dates and guests, so please search first.");
  const S = fromParams(new URLSearchParams(q)); box.innerHTML = '<div class="sk" style="margin-top:24px;height:300px"></div>';
  let d; try { d = recentPage(q) || await load(S); } catch { return fail("We couldn't load this hotel", "The search service is unavailable. Try again shortly."); }
  const h = d.hotels.find(x => x.id === id); if (!h) return fail("Hotel not found", "It may not be available for these dates any more.");
  document.title = h.name + " – Flexi Hotels"; if (!h.offers.length) { box.innerHTML = `<div class="crumb"><a href="index.html">Home</a> / <a href="search.html?${esc(q)}">${esc(S.place.name)}</a> / ${esc(h.name)}</div><div class="det"><div class="ph">${h.image ? `<img class="hero-i" src="${esc(h.image)}" alt="${esc(h.name)}" referrerpolicy="no-referrer">` : '<div class="noimg" style="aspect-ratio:16/10;border-radius:8px">No photo</div>'}</div><div><h1 style="font-size:30px">${esc(h.name)}</h1><p class="meta" style="margin:6px 0 10px">${esc(h.address || h.city)}${h.stars ? ` · <span class="stars">${"★".repeat(Math.round(h.stars))}</span>` : ""}</p>${rev(h) ? `<p>${rev(h)}</p>` : ""}<div class="callout warn"><b>No prices for ${fmtDate(S.in)} to ${fmtDate(S.out)}.</b> The provider listed this hotel but returned no available rooms or rates for these dates and guests. Try different dates.</div><a class="btn" href="search.html?${esc(q)}">Back to results</a></div></div>`; details(h,S,q);return; }
  const n = nightsOf(S), o = best(h), low = o.total;
  box.innerHTML = `<div class="crumb"><a href="index.html">Home</a> / <a href="search.html?${esc(q)}">${esc(S.place.name)}</a> / ${esc(h.name)}</div>${banner(d, S)}
  <div class="det"><div class="ph">${h.image ? `<img class="hero-i" src="${esc(h.image)}" alt="${esc(h.name)}" referrerpolicy="no-referrer">` : '<div class="noimg" style="aspect-ratio:16/10;border-radius:8px">No photo</div>'}</div>
  <div><h1 style="font-size:30px">${esc(h.name)}</h1><p class="meta" style="margin:6px 0 10px">${esc(h.address || h.city)}${h.stars ? ` · <span class="stars">${"★".repeat(Math.round(h.stars))}</span>` : ""}</p>${rev(h) ? `<p>${rev(h)}</p>` : ""}
  <div class="panel"><div class="muted sm">Lowest displayed price · ${fmtDate(S.in)} to ${fmtDate(S.out)} · ${n} night${n > 1 ? "s" : ""}</div><div class="price" style="font-size:32px;margin:4px 0">${inr(o.perNight)} <small>/ night</small></div><div class="sm">${inr(o.total)} total on <b>${esc(o.providerName)}</b> · ${boardTxt(o.board)} · ${cancelTxt(o.refundable)}</div></div></div></div>
  <section class="s"><div class="sh"><h2>All offers</h2><span class="muted sm">${S.adults} adult${S.adults > 1 ? "s" : ""}${S.ages.length ? `, ${S.ages.length} child${S.ages.length > 1 ? "ren" : ""}` : ""} · ${S.rooms} room${S.rooms > 1 ? "s" : ""}</span></div>
  <div class="tw"><table><thead><tr><th>Provider</th><th>Room and terms</th><th class="n">Per night</th><th class="n">Total</th><th class="n">vs lowest</th><th></th></tr></thead><tbody>
  ${h.offers.map((x, i) => `<tr class="${i ? "" : "best"}"><td><b>${esc(x.providerName)}</b>${x.demo ? '<span class="badge dm">Demo</span>' : ""}${i ? "" : '<span class="badge">Lowest shown</span>'}</td><td>${esc(x.room)}<div class="sm muted">${boardTxt(x.board)} · ${cancelTxt(x.refundable)}${x.taxesIncluded == null ? " · taxes: check provider" : x.taxesIncluded ? " · taxes included" : " · taxes extra"}</div></td>
  <td class="n">${inr(x.perNight)}</td><td class="n">${inr(x.total)}</td><td class="n">${i ? "+" + inr(x.total - low) : "–"}</td><td class="n">${x.url ? `<a class="btn sm ${i ? "alt" : ""}" target="_blank" rel="noopener sponsored" href="${esc(x.url)}">${x.demo ? "Search on " : "Book on "}${esc(x.providerName)}</a>` : '<span class="sm muted">Booking not enabled</span>'}</td></tr>`).join("")}</tbody></table></div>
  <p class="sm muted">${h.offers.some(x => !x.url) ? "Offers without a button come from a distribution API; booking them needs a checkout flow that this project doesn't include. " : ""}${h.offers.some(x => x.demo) ? "Demo offers are samples; room, meal and cancellation terms were not verified." : ""}</p></section>
  <section class="s"><div class="sh"><h2>Same-terms price comparison</h2></div>${h.comparisons.length ? h.comparisons.map(c => `<div class="panel" style="margin-bottom:12px"><div class="sm" style="margin-bottom:8px"><b>${boardTxt(c.board)} · ${cancelTxt(c.refundable)}</b> ${c.verified ? '<span class="badge">Terms match</span>' : '<span class="badge dm">Terms not verified</span>'}</div>${c.rows.map((r, i) => `<div class="cmprow"><span>${esc(r.providerName)}</span><span>${inr(r.total)}</span><span class="${i ? "muted" : ""}">${i ? "+" + inr(r.diff)+" ("+(100*r.diff/r.total).toFixed(1)+"% less at the lowest rate)" : "Lowest"}</span></div>`).join("")}</div>`).join("")
    : `<div class="panel muted">${new Set(h.offers.map(x => x.provider)).size < 2 ? "Only one provider returned offers for this hotel, so there is nothing to compare yet. We don't create comparisons we can't verify." : "Room, tax, meal or cancellation details differ or are incomplete. Review the offers above."}</div>`}</section>`;
  details(h,S,q);
}
layout();
shell();
({ home, search, detail }[document.body.dataset.init] || (() => { }))();
