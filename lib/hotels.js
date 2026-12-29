// Orchestrator: runs all configured providers in parallel, merges the same property, groups only comparable offers.
const providers = ["liteapi", "datacrawler", "serpapi", "booking", "expedia", "demo"].map(n => require("../providers/" + n));
const cache = new Map();
const rad = x => x * Math.PI / 180, meters = (a, b) => 12742000 * Math.asin(Math.sqrt(Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2));
const {merge}=require("./match");
const usage=require("./usage");
const pending=new Map();
function active(q) {
  const real = providers.filter(p => !p.demo && p.configured() && (p.id!=="serpapi" || (q.serp && q.rooms===1)) && (p.id !== "datacrawler" || q.rapid)), demo = providers.find(p => p.demo);
  return real.length && process.env.DEMO_DATA !== "1" ? real : [...real, demo];
}
exports.status = () => providers.map(p => ({ id: p.id, name: p.name, demo: !!p.demo, configured: p.demo ? active({}).includes(p) : p.configured(), requires: p.requires }));

exports.search = async q => {
  const k=JSON.stringify(q);
  if(pending.has(k)){usage.hit();return pending.get(k);}
  const job=run(q);
  pending.set(k,job);
  try{return await job;}finally{pending.delete(k);}
};
async function run(q){
  const key = JSON.stringify(q), hit = cache.get(key); if (hit && Date.now() - hit.t < 3e5) {usage.hit();return hit.v;}
  const used = active(q), res = await Promise.allSettled(used.map(p => Promise.race([p.search(q), new Promise((_, r) => setTimeout(() => r(new Error("timeout")), (p.id==="serpapi"?21000:9000)).unref())])));
  const status = used.map((p, i) => ({ id: p.id, name: p.name, demo: !!p.demo, ok: res[i].status === "fulfilled", count: res[i].value?.length ?? 0,
    detail: res[i].reason?.detail || null, error: res[i].status === "rejected" ? (["rate_limited", "timeout", "auth", "rejected", "network"].includes(res[i].reason.message) ? res[i].reason.message : "unavailable") : null }));
  status.forEach((s, i) => s.error && console.error(`[${s.id}] failed: ${res[i].reason.message}`));
  const rows=res.flatMap(r=>r.status==="fulfilled"?r.value:[]);
  const pages=status.some(s=>s.id==="datacrawler"&&s.ok)?1:0;
  const v=assemble(rows,status,pages);
  if (status.every(s => s.ok)) {
    if(cache.size>=200)cache.delete(cache.keys().next().value);
    cache.set(key,{t:Date.now(),v,rows});
  }
  return v;
}
function assemble(rows,status,pages){
  const hotels=merge(rows,meters);
  for (const h of hotels) {
    h.offers.sort((a, b) => a.total - b.total); const g = {};
    for (const o of h.offers) { if (!o.room || o.room==="Room" || o.demo || o.board == null || o.refundable == null || o.taxesIncluded == null) continue; const k = o.currency + "|" + o.taxesIncluded + "|" + o.room + "|" + o.board + "|" + o.refundable; ((g[k] ||= {})[o.provider] ||= o); }   // cheapest offer per provider per identical terms
    h.comparisons = Object.values(g).filter(x => Object.keys(x).length > 1).map(x => { const rows = Object.values(x).sort((a, b) => a.total - b.total), o = rows[0];
      return { board: o.board, refundable: o.refundable, verified: o.board != null && o.refundable != null, rows: rows.map(r => ({ provider: r.provider, providerName: r.providerName, total: r.total, diff: r.total - o.total })) }; });
  }
  const priced=(id)=>new Set(rows.filter(r=>r.offers.some(o=>o.provider===id)).map(h=>h.id)).size;
  const both=hotels.filter(h=>['liteapi','datacrawler'].every(id=>h.offers.some(o=>o.provider===id))).length;
  const counts=hotels.map(h=>new Set(h.offers.filter(o=>!o.demo).map(o=>o.provider)).size);
  const coverage={pages,both,multi:counts.filter(n=>n>=2).length,triple:counts.filter(n=>n===3).length,google:priced('serpapi'),lite:priced('liteapi'),dc:priced('datacrawler'),
    more:pages>0 && pages<5 && status.every(s=>s.ok) && (priced('liteapi')>both || priced("serpapi")>0) && priced('datacrawler')>0};
  return {hotels,status,coverage,demo:status.some(s=>s.demo),connected:status.some(s=>!s.demo)};
}
exports.extend=async(q,page)=>{
  const key=JSON.stringify(q),hit=cache.get(key);
  if(!hit || Date.now()-hit.t>=300000)throw Error('expired');
  const previous=hit.v.coverage;
  if(!Number.isInteger(page)||page<2||page>5||!q.rapid)throw Error('invalid_page');
  if(page<=previous.pages)return hit.v;
  if(!previous.more || page!==previous.pages+1)throw Error('invalid_page');
  const next=await require('../providers/datacrawler').search(q,page);
  if(hit.v.coverage.pages>=page)return hit.v;
  const ids=new Set(hit.rows.map(h=>h.id));
  const fresh=next.filter(h=>!ids.has(h.id)&&ids.add(h.id));
  const rows=hit.rows.concat(fresh);
  const status=hit.v.status.map(s=>s.id==='datacrawler'?{...s,count:s.count+fresh.length}:s);
  const v=assemble(rows,status,page);
  v.coverage.added=fresh.length;
  if(!fresh.length)v.coverage.more=false;
  hit.v=v; hit.rows=rows;
  return v;
};
