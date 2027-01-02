const test=require('node:test'), assert=require('node:assert/strict');
const api=require('../providers/serpapi');
const q={city:'Mumbai',country:'India',nights:2,adults:2,rooms:1,ages:[],checkin:'2030-01-01',checkout:'2030-01-03'};
const h={name:'Example Gardens',property_token:'sample',total_rate:{after_taxes_fees:'₹12,000',extracted_after_taxes_fees:12000,extracted_lowest:10000},overall_rating:4.2,gps_coordinates:{latitude:19,longitude:72}};
const body={properties:[h,h],search_parameters:{currency:'INR'}};
test('one property, stay total including taxes, guest rating out of ten',()=>{
 const rows=api.parse(body,q);
 assert.equal(rows.length,1);
 assert.equal(rows[0].offers[0].perNight,6000);
 assert.equal(rows[0].offers[0].taxesIncluded,true);
 assert.equal(rows[0].rating,8.4);
});
test('foreign currency, missing totals and API errors',()=>{
 assert.throws(()=>api.parse({...body,search_parameters:{currency:'USD'}},q));
 assert.throws(()=>api.parse({error:'error'},q));
 assert.equal(api.parse({properties:[{...h,total_rate:null}]},q).length,0);
});
test('skip multiple rooms, share identical requests, include children',async t=>{
 let calls=0;
 t.mock.method(require('../lib/usage'),'request',async (provider,url)=>{
   calls++;
   const p=new URL(url).searchParams;
   assert.equal(p.get('children_ages'),'5,9');
   assert.equal(p.get('currency'),'INR');
   return {ok:true, json:async () => body};
 });
 assert.deepEqual(await api.search({...q,rooms:2}),[]);
 await Promise.all([1,2].map(()=>api.search({...q,ages:[5,9]})));
 assert.equal(calls,1);
});
test('triple match and partial failure',async t=>{
 const hotels=require('../lib/hotels');
 for(const name of ['liteapi','datacrawler','serpapi']){
   const p=require('../providers/'+name);
   t.mock.method(p,'configured',()=>true);
   t.mock.method(p,'search',async req=>{
     if(req.city==='Pune'&&name==='serpapi')throw Error('rate_limited');
     return [{id:name+':a',lat:19,lon:72,name:h.name,offers:[{provider:name,total:900}]}];
   });
 }
 const r=await hotels.search({...q,rapid:true,serp:true});
 assert.equal(r.coverage.triple,1);
 assert.equal(r.hotels[0].offers.length,3);
 const partial=await hotels.search({...q,city:'Pune',rapid:true,serp:true});
 assert.equal(partial.coverage.multi,1);
 assert.equal(partial.coverage.triple,0);
});
