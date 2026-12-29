const test=require('node:test'),assert=require('node:assert/strict');
const {merge}=require('../lib/match'),dc=require('../providers/datacrawler');
const a={id:'liteapi:1',name:'Sahara Star',lat:19,lon:72,offers:[]};
const b={...a,id:'datacrawler:2',name:'Hotel Sahara Star'};
test('nearby matches merge without modifying source rows',()=>{
 const result=merge([a,b],()=>20);
 assert.equal(result.length,1);
 assert.equal(result[0].sources.length,2);
 assert.equal(a.sources,undefined);
});
test('distant, missing and ambiguous locations stay separate',()=>{
 assert.equal(merge([a,b],()=>500).length,2);
 assert.equal(merge([a,{...b,lon:null}],()=>10).length,2);
 assert.equal(merge([a,{...a,id:'liteapi:3'},b],()=>20).length,3);
});
test('full stay price is tax-inclusive and INR only',()=>{
 const row={hotel_id:1,hotel_name:'Example',composite_price_breakdown:{all_inclusive_amount:{currency:'INR',value:18880},gross_amount:{currency:'INR',value:16000}}};
 const parse=()=>dc.parse({status:true,data:{result:[row]}},{nights:2});
 assert.equal(parse()[0].offers[0].perNight,9440);
 row.composite_price_breakdown.all_inclusive_amount.currency='EUR';
 assert.equal(parse().length,0);
 assert.throws(()=>dc.parse({status:false},{}));
});
test('compact names and distinct branches',()=>{
 const pair=(name,other)=>merge([{...a,name},{...b,name:other}],()=>40).length;
 assert.equal(pair('Sea View Mumbai','Seaview Bombay'),1);
 assert.equal(pair('City Star Mumbai East','City Star Mumbai West'),2);
 assert.equal(pair('City Star Mumbai 1','City Star Mumbai 2'),2);
});
test('extra pages reuse earlier results, deduplicate and preserve data on failure',async t=>{
 const lite=require('../providers/liteapi');
 const hotels=require('../lib/hotels');
 let liteCalls=0, pages=[];
 t.mock.method(lite,'configured',()=>true);
 t.mock.method(dc,'configured',()=>true);
 t.mock.method(lite,'search',async()=>{liteCalls++;return [a,{...a,id:'liteapi:8',name:'Western House'}].map(h=>({...h,offers:[{provider:'liteapi',total:200}]}))});
 t.mock.method(dc,'search',async(q,page=1)=>{
   pages.push(page);
   const row={...b,offers:[{provider:'datacrawler',total:180}]};
   const first={...row,id:'datacrawler:6',name:'Pearl Hotel'};
   if(page===3)throw Error('unavailable');
   return page===1?[first]:[first,row];
 });
 const q={rapid:true,country:'India'};
 assert.equal((await hotels.search(q)).coverage.both,0);
 await assert.rejects(hotels.extend(q,4));
 const result=await hotels.extend(q,2);
 assert.equal(result.coverage.both,1);
 assert.equal(result.coverage.dc,2);
 assert.equal(result.hotels.length,3);
 assert.equal((await hotels.extend(q,2)).coverage.pages,2);
 await assert.rejects(hotels.extend(q,3));
 assert.equal((await hotels.search(q)).coverage.both,1);
 assert.equal(liteCalls,1);
 assert.deepEqual(pages,[1,2,3]);
});
