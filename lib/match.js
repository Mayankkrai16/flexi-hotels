// Use both geographic and name evidence. Ambiguous branches stay separate.
function words(name) {
  return new Set(name.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/['’]/g,'').replace(/\b(?:bombay|mumbai)\b/g,'mumbai').replace(/\bbangalore\b/g,'bengaluru').replace(/\bcalcutta\b/g,'kolkata').replace(/\b(?:international|intl)\b/g,'international').replace(/[^a-z0-9]+/g,' ').split(' ')
    .filter(w=>w && !['by','and','hotel','hotels','resort','the','a','an'].includes(w)));
}
function score(a,b,meters) {
  if (![a.lat,a.lon,b.lat,b.lon].every(x=>x!=null && Number.isFinite(+x))) return 0;
  const d=meters(a,b);
  if (d>250) return 0;
  const x=words(a.name), y=words(b.name);
  if(!x.size || !y.size)return 0;
  // Protect adjacent branches with opposing directions or different numbers.
  for(const pattern of [/^\d+$/, /^(north|south|east|west)$/]){
    const l=[...x].filter(w=>pattern.test(w)), r=[...y].filter(w=>pattern.test(w));
    if(l.length && r.length && !l.some(w=>r.includes(w)))return 0;
  }
  const shared=[...x].filter(w=>y.has(w)).length;
  const ratio=shared/Math.max(1,x.size+y.size-shared);
  const compact=t=>[...t].join('');
  if(d<80 && compact(x).length>=8 && compact(x)===compact(y))return 1+(250-d)/500;
  if (ratio<0.6 && !(d<55 && shared>=2 && shared===Math.min(x.size,y.size))) return 0;
  if (shared===1 && d>60) return 0;
  return ratio + (250-d)/500;
}
function merge(rows,meters) {
  const result=[], ids=new Set();
  for (const row of rows) {
    if(ids.has(row.id)) continue;
    ids.add(row.id);
    const h={...row,offers:[...row.offers],images:[...new Set([row.image,...(row.images||[])].filter(Boolean))],
      amenities:row.amenities||[],sources:[row.id.split(':')[0]]};
    const candidates=result.filter(m=>!m.sources.includes(h.sources[0]))
      .map(m=>({m,s:score(m,h,meters)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s);
    if(!candidates.length || candidates[0].s-(candidates[1]?.s||0)<.1){result.push(h);continue;}
    const m=candidates[0].m;
    m.sources.push(...h.sources);
    m.offers.push(...h.offers);
    m.images=[...new Set([...m.images,...h.images])];
    m.amenities=[...new Set([...m.amenities,...h.amenities])];
    for(const key of ['image','propertyType','description','rating','stars','address']) m[key]??=h[key];
    if(m.reviewCount==null && m.rating===h.rating) m.reviewCount=h.reviewCount;
  }
  return result;
}
module.exports={merge};
