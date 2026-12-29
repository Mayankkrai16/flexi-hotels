// Local preferences, search history and hotel comparison
const picks=new Map();
function remember(key,row){
  store.set(key,[row,...store.get(key,[]).filter(x=>x.id!==row.id)].slice(0,6));
}
function theme(){
  const dark=store.get('dark',false);
  document.documentElement.dataset.theme=dark?'night':'day';
  $('#theme').textContent=dark?'☀ Light':'☾ Dark';
}
function shell(){
  $('.nav').insertAdjacentHTML('beforeend','<button id="theme" class="chip"></button>');
  theme();
  $('#theme').onclick=()=>{store.set('dark',!store.get('dark',false));theme()};
  document.body.insertAdjacentHTML('beforeend','<dialog id="sheet"></dialog>');
  $('#usage').onclick=async()=>{
    try{
      const u=await (await fetch('/api/usage')).json();
      modal('Request activity','<p>Since '+esc(new Date(u.start).toLocaleString())+'</p><p>LiteAPI requests · '+u.calls.liteapi+'<br>DataCrawler requests · '+u.calls.datacrawler+'<br>SerpApi requests · '+u.calls.serpapi+'<br>Cache hits and shared searches · '+u.hits+'</p><p>Local counts reset on restart. Check your provider dashboard for billable usage.</p>');
    }catch{toast('Activity unavailable')}
  };
}
function modal(title,content){
  const d=$('#sheet');
  d.innerHTML='<div class="sh"><h2>'+esc(title)+'</h2><button class="chip" id="closeSheet">Close</button></div>'+content;
  $('#closeSheet').onclick=()=>d.close();d.showModal();
}
function historyRows(){
  const host=$('#history');
  host.innerHTML=['trips','viewed'].map((key,i)=>{
    const rows=store.get(key,[]);
    if(!rows.length)return '';
    return '<section class="s"><div class="sh"><h2>'+(i?'Recently viewed':'Recent searches')+'</h2><button class="chip" data-clear="'+key+'">Clear</button></div><div class="chips">'+rows.map(x=>{
      const q=new URLSearchParams(x.q);
      if(q.get('in')<iso(new Date())){q.delete('in');q.delete('out')}
      q.delete('rapid');q.delete('serp');
      if(i&&q.has('in'))return '<a class="chip" href="hotel.html?id='+encodeURIComponent(x.id)+'&stay='+encodeURIComponent(x.q)+'">'+esc(x.name)+(/^(rapid|serp)=1|&(rapid|serp)=1/.test(x.q)?' · uses quota':'')+'</a>';
      return '<a class="chip" href="search.html?'+esc(q)+'">'+esc(x.name)+(i?' · Search area':q.has('in')?' · '+fmtDate(q.get('in'))+' – '+fmtDate(q.get('out')):'')+'</a>';
    }).join('')+'</div></section>';
  }).join('');
  host.onclick=e=>{if(e.target.dataset.clear){store.set(e.target.dataset.clear,[]);historyRows()}};
}
function distance(h,S){
  return h.lat!=null && h.lon!=null?km(h,S.place):null;
}
function facts(h,S){
  const d=distance(h,S);
  return [h.propertyType,d==null?'':d.toFixed(1)+' km from search point',...(h.amenities||[]).slice(0,4)].filter(Boolean).map(esc).join(' · ');
}
function multi(h){return new Set(h.offers.map(o=>o.provider)).size>1}
function choose(h){
  return '<label class="pick"><input type="checkbox" data-pick="'+esc(h.id)+'" '+(picks.has(h.id)?'checked':'')+'> Compare</label>';
}
function tray(){
  const bar=$('#compareBar');
  bar.hidden=!picks.size;
  bar.innerHTML='<b>'+picks.size+' of 3 selected</b><button class="chip" id="resetPicks">Clear</button><button class="btn" id="showPicks">Compare hotels</button>';
  $('#resetPicks').onclick=()=>{picks.clear();$$('[data-pick]').forEach(x=>x.checked=false);tray()};
  $('#showPicks').onclick=()=>{
    if(picks.size<2)return toast('Select one more hotel');
    const rows=[...picks.values()];
    const fields=[['Hotel',h=>h.name],['Guest rating',h=>h.rating??'—'],['Lowest shown / night',h=>inr(best(h).perNight)],['Stay total',h=>inr(best(h).total)],['Provider',h=>best(h).providerName],['Meals',h=>boardTxt(best(h).board)],['Cancellation',h=>cancelTxt(best(h).refundable)],['Taxes',h=>best(h).taxesIncluded?'Included':'Check provider'],['Amenities',h=>h.amenities?.join(', ')||'Unknown']];
    modal('Your shortlist','<div class="tw"><table>'+fields.map(([label,get])=>'<tr><th>'+label+'</th>'+rows.map(h=>'<td>'+esc(get(h))+'</td>').join('')+'</tr>').join('')+'</table></div><p>Lowest displayed offers. Room types and tax treatment may differ.</p>');
  };
}
function mapFrame(h){
  const a=+h.lat,b=+h.lon;
  if(h.lat==null||h.lon==null||!Number.isFinite(a+b))return '';
  return '<iframe loading="lazy" title="Map of '+esc(h.name)+'" src="https://www.openstreetmap.org/export/embed.html?bbox='+[b-.025,a-.018,b+.025,a+.018].join(',')+'&amp;layer=mapnik&amp;marker='+a+','+b+'"></iframe>';
}
function view(rows){
  const mode=store.get('view','grid'), map=$('#map'), results=$('#results');
  results.classList.toggle('list',mode!=='grid');
  $$('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===mode));
  map.innerHTML='';
  if(mode==='map'&&rows.length){
    const points=rows.filter(h=>h.lat!=null&&h.lon!=null);
    if(!points.length){map.innerHTML='<p>No coordinates available.</p>';return}
    map.innerHTML='<label>Explore on map<select id="pin">'+points.map((h,i)=>'<option value="'+i+'">'+esc(h.name)+(best(h)?' · '+inr(best(h).perNight):'')+'</option>').join('')+'</select></label><div id="mapFrame"></div>';
    const pin=$('#pin');
    pin.onchange=()=>{const h=points[Number(pin.value)] || points[0];$('#mapFrame').innerHTML=mapFrame(h)+'<a href="hotel.html?id='+encodeURIComponent(h.id)+'">View '+esc(h.name)+' →</a>'};
    pin.onchange();
  }
  results.onchange=e=>{
    const el=e.target,id=el.dataset.pick;
    if(!id)return;
    if(el.checked && picks.size>=3){el.checked=false;return toast('Compare up to three hotels')}
    if(el.checked)picks.set(id,rows.find(h=>h.id===id));else picks.delete(id);
    tray();
  };
}
function details(h,S,q){
  remember('viewed',{id:h.id,name:h.name,q});
  const photo=$('.det .ph img');
  if(photo && h.images?.length>1){
    $('.det .ph').insertAdjacentHTML('beforeend','<div class="thumbs">'+h.images.map((img,i)=>'<button aria-label="Photo '+(i+1)+'"><img src="'+esc(img)+'" alt=""></button>').join('')+'</div>');
    $$('.thumbs button').forEach((b,i)=>b.onclick=()=>{photo.src=h.images[i];upgradeImage(photo)});
  }
  $('#detail').insertAdjacentHTML('beforeend','<section class="s"><h2>About this stay</h2><p>'+facts(h,S)+'</p><p>'+esc(h.description||'')+'</p>'+externalSearch(h,S)+mapFrame(h)+'</section>');
}
function upgradeImage(img){
  if(!img.src.includes('.bstatic.com/') || !img.src.includes('/square60/'))return;
  const original=img.src, test=new Image();
  test.referrerPolicy='no-referrer';
  test.onload=()=>{if(img.src===original && test.naturalWidth>100)img.src=test.src};
  test.src=original.replace('/square60/','/max1024x768/');
}
document.addEventListener('load',e=>{if(e.target.tagName==='IMG')upgradeImage(e.target)},true);

// A short-lived detail snapshot prevents extra requests when opening several results.
function snapshot(q,data){
  try{sessionStorage.setItem("fx_page",JSON.stringify({q,data,at:Date.now()}))}catch{}
}
function recentPage(q){
  try{const item=JSON.parse(sessionStorage.getItem("fx_page"));
    if(item?.q===q && Date.now()-item.at<180000)return item.data;
  }catch{}
  return null;
}
function externalSearch(h,S){
  if(!h.offers.some(o=>o.provider==="datacrawler"))return "";
  const params=new URLSearchParams({ss:h.name+" "+h.city,checkin:S.in,checkout:S.out,
    group_adults:S.adults,group_children:S.ages.length,no_rooms:S.rooms,selected_currency:"INR"});
  S.ages.forEach(a=>params.append('age',a));
  return '<p><a class="btn alt" target="_blank" rel="noopener noreferrer" href="https://www.booking.com/searchresults.html?'+esc(params)+'">Search Booking.com ↗</a></p><p class="muted sm">Opens a new search. Confirm the hotel, room and final total on Booking.com.</p>';
}
function spread(h){
  const offers=[...new Map(h.offers.map(o=>[o.provider,o]).reverse()).values()].sort((a,b)=>a.total-b.total);
  if(offers.length<2||offers.some(o=>o.demo))return "";
  const first=offers[0],last=offers.at(-1),gap=last.total-first.total;
  const verified=h.comparisons?.some(g=>g.verified&&g.rows.some(r=>r.provider===first.provider&&r.total===first.total)&&g.rows.some(r=>r.provider===last.provider&&r.total===last.total));
  return '<p class="meta">'+inr(gap)+' difference over the stay'+(verified?' · '+(100*gap/last.total).toFixed(1)+'% below the higher total':' · terms may differ')+'</p>';
}
