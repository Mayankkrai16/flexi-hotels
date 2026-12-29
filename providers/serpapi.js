// Google Hotels is an aggregator. Report its displayed rate as one source.
const usage = require('../lib/usage');
exports.id = 'serpapi';
exports.name = 'Google Hotels via SerpApi';
exports.requires = 'Add SERPAPI_KEY and select Google Hotels for one room.';
exports.configured = () => Boolean(process.env.SERPAPI_KEY);

function parse(body,q) {
  if (body.error || !Array.isArray(body.properties)) throw Error('rejected');
  if (body.search_parameters?.currency && body.search_parameters.currency !== 'INR') throw Error('rejected');
  const rows = [], seen = new Set();
  for (const h of body.properties) {
    const r = h.total_rate, id = 'serpapi:' + h.property_token;
    if (!h.property_token || !h.name || seen.has(id) || !r || h.type === 'vacation rental') continue;
    const inclusive = r.extracted_after_taxes_fees != null;
    const amount = inclusive ? r.extracted_after_taxes_fees : r.extracted_lowest;
    const display = inclusive ? r.after_taxes_fees : r.lowest;
    if (!Number.isFinite(amount) || amount<=0 || (display && !/₹|INR|Rs\.?/i.test(display))) continue;
    if (!display && body.search_parameters?.currency !== 'INR') continue;
    seen.add(id);
    const coords = h.gps_coordinates || {};
    const images = (h.images || []).map(i=>i.thumbnail || i.original_image).filter(x=>/^https:\/\//.test(x)).slice(0,5);
    const amenities = (h.amenities||[]).filter(x=>typeof x==='string');
    if(amenities.some(x=>/^(indoor |outdoor )?pool$/i.test(x))&&!amenities.includes('Pool'))amenities.push('Pool');
    rows.push({id,name:h.name,city:q.city,address:null,lat:coords.latitude??null,lon:coords.longitude??null,
      image:images[0]||null,images,amenities,description:h.description||null,propertyType:'Hotel',
      stars:[1,2,3,4,5].includes(h.extracted_hotel_class)?h.extracted_hotel_class:null,
      rating:h.overall_rating>0 && h.overall_rating<=5 ? h.overall_rating*2:null,reviewCount:h.reviews??null,
      offers:[{provider:exports.id,providerName:exports.name,offerId:id,room:'Room',currency:'INR',
        total:Math.round(amount),perNight:Math.round(amount/q.nights),board:null,refundable:null,
        taxesIncluded:inclusive?true:null,demo:false,url:null}]});
  }
  return rows;
}
exports.parse=parse;
const cache = new Map();
exports.search = async q => {
  if(q.country!=='India'||q.rooms!==1)return [];
  const params=new URLSearchParams({engine:'google_hotels',q:'Hotels in '+q.city+', India',
    check_in_date:q.checkin,check_out_date:q.checkout,adults:q.adults,children:q.ages.length,gl:'in',hl:'en',currency:'INR'});
  if(q.ages.length)params.set('children_ages',q.ages.join(','));
  const id=params.toString(), now=Date.now();
  for(const [k,v] of cache)if(v.until<=now)cache.delete(k);
  if(cache.has(id)){usage.hit();return cache.get(id).promise}
  params.set('api_key',process.env.SERPAPI_KEY);
  const promise=(async()=>{
    const r=await usage.request('serpapi','https://serpapi.com/search.json?'+params,
      {redirect:'error',signal:AbortSignal.timeout(20000)}).catch(e=>{throw Error(e.name==='TimeoutError'?'timeout':'network')});
    if(!r.ok)throw Error(({401:'auth',403:'auth',429:'rate_limited',400:'rejected'})[r.status]||'unavailable');
    return parse(await r.json(),q);
  })();
  cache.set(id,{promise,until:now+300000});
  try{return await promise}catch(e){cache.delete(id);throw e}
};
