// In-memory counts are local estimates, independent of provider billing.
const start=new Date(), calls={liteapi:0,datacrawler:0,serpapi:0};
let hits=0;
exports.request=(name,...args)=>{ calls[name]++; return fetch(...args); };
exports.hit=()=>{ hits++; };
exports.report=()=>({start,calls,hits});
