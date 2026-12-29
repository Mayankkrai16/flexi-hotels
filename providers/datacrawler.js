// DataCrawler's third-party Booking COM API on RapidAPI. No official affiliate credentials.
const host = 'booking-com15.p.rapidapi.com';
exports.id = 'datacrawler';
exports.name = 'Booking COM (DataCrawler)';
exports.requires = 'Set RAPIDAPI_KEY in .env and select the DataCrawler checkbox.';
exports.configured = () => !!process.env.RAPIDAPI_KEY;
function parse(body,q) {
  if (body.status !== true || !Array.isArray(body.data?.result)) throw Error('rejected');
  const hotels = [];
  for (const h of body.data.result) {
    const amount = h.composite_price_breakdown?.all_inclusive_amount;
    if (h.soldout || !h.hotel_id || !h.hotel_name || h.cant_book || amount?.currency !== 'INR' ||
        !Number.isFinite(amount.value) || amount.value <= 0) continue;
    const id = 'datacrawler:' + h.hotel_id;
    hotels.push({id, name:h.hotel_name, city:h.city_in_trans?.replace(/^in /i,'') || q.city,
      address:h.address || null, lat:h.latitude ?? null, lon:h.longitude ?? null,
      propertyType:({204:"Hotel",206:"Resort",201:"Apartment",203:"Hostel",216:"Guest house"})[h.accommodation_type],
      amenities:[h.has_free_parking && "Free parking",h.has_swimming_pool && "Pool"].filter(Boolean),
      description:h.review_score_word ? "Guest rating: "+h.review_score_word : null,
      image:h.main_photo_url || null, stars:h.class || null, rating:h.review_score || null,
      reviewCount:h.review_nr || null, offers:[{
        provider:exports.id, providerName:exports.name, offerId:id, demo:false,
        room:h.unit_configuration_label?.replace(/<[^>]*>/g,'') || 'Room',
        board:h.hotel_include_breakfast === 1 ? 'breakfast' : null,
        refundable:h.is_free_cancellable === 1 ? true : null,
        total:Math.round(amount.value), perNight:Math.round(amount.value/q.nights),
        currency:'INR', taxesIncluded:true, url:null
      }]});
  }
  return hotels;
}
exports.parse = parse;
const recent = new Map();
exports.search = async (q,page=1) => {
  if (q.country !== 'India') return [];
  const params = new URLSearchParams({latitude:q.lat,longitude:q.lon,arrival_date:q.checkin,
    departure_date:q.checkout,radius:20,adults:q.adults,room_qty:q.rooms,units:'metric',
    page_number:page,temperature_unit:'c',languagecode:'en-us',currency_code:'INR'});
  if (q.ages.length) params.set('children_age',q.ages.join(','));
  const url = 'https://' + host + '/api/v1/hotels/searchHotelsByCoordinates?' + params;
  const now = Date.now();
  for (const [key,entry] of recent) if (entry.until <= now) recent.delete(key);
  if (recent.has(url)) {require("../lib/usage").hit(); return recent.get(url).promise;}
  const promise = (async () => {
    const r = await require("../lib/usage").request("datacrawler",url,{headers:{'X-RapidAPI-Key':process.env.RAPIDAPI_KEY,'X-RapidAPI-Host':host},
      signal:AbortSignal.timeout(8500),redirect:'error'}).catch(e=>{
        throw Error(e.name === 'TimeoutError' ? 'timeout' : 'network');
      });
    if (!r.ok) throw Error(({401:'auth',403:'auth',429:'rate_limited',400:'rejected'})[r.status] || 'unavailable');
    return parse(await r.json(),q);
  })();
  recent.set(url,{promise,until:now+300000});
  try { return await promise; } catch(e) { recent.delete(url); throw e; }
};
