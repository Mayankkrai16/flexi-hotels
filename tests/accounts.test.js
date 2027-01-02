const test=require('node:test'),assert=require('node:assert/strict'), http=require('node:http');
const request=global.fetch;
let server,root;
test.before(async()=>{
  Object.assign(process.env,{SUPABASE_URL:'https://mock.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test',ENABLE_SERPAPI:'1',ENABLE_DATACRAWLER:'1'});
  const create=http.createServer;
  http.createServer=fn=>{server=create(fn);return {listen(){}}};
  try{require('../server')}finally{http.createServer=create}
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  root='http://127.0.0.1:'+server.address().port;
});
test.after(()=>server.close());
test('automatic sources, legacy links, multi-room and owner switches',async t=>{
  for(const name of ['liteapi','serpapi','datacrawler']){
    const provider=require('../providers/'+name);
    t.mock.method(provider,'configured',()=>true);
    t.mock.method(provider,'search',async()=>[]);
  }
  const get=async suffix=>{
    const r=await request(root+'/api/hotels/search?city=Mumbai&lat=19&lon=72&adults=2&checkin=2099-01-01&checkout=2099-01-02&rooms='+suffix);
    return (await r.json()).status.map(x=>x.id);
  };
  assert.deepEqual(await get('1&rapid=0&serp=0'),['liteapi','datacrawler','serpapi']);
  assert.deepEqual(await get('2&serp=1'),['liteapi','datacrawler']);
  process.env.ENABLE_SERPAPI=process.env.ENABLE_DATACRAWLER='0';
  assert.deepEqual(await get('1'),['liteapi']);
});
test('signup, invalid password, cookie session and logout',async t=>{
  t.mock.method(global,'fetch',async(url,o)=>{
    assert.match(url,/^https:\/\/mock\.supabase\.co\/auth\/v1\//);
    if(url.endsWith('/signup'))return Response.json({});
    if(JSON.parse(o.body).password==='wrong')return Response.json({},{status:400});
    return Response.json({access_token:'private',user:{email_confirmed_at:'2026-01-01',id:'sample',email:'sample@example.org'}});
  });
  const auth=(action,cookie='',password='Example-Test-1234')=>request(root+'/api/auth/'+action,{
    method:action==='session'?'GET':'POST',headers:{cookie,'content-type':'application/json','x-flexi':'1'},
    body:action==='session'?undefined:JSON.stringify({email:'sample@example.org',password,confirm:password})
  });
  assert.equal((await (await auth('signup')).json()).confirm,true);
  assert.equal((await auth('login','','wrong')).status,400);
  const res=await auth('login'),cookie=res.headers.get('set-cookie');
  assert.match(cookie,/HttpOnly/);
  assert.doesNotMatch(await res.text(),/private/);
  const id=cookie.split(';')[0];
  assert.equal((await (await auth('session',id)).json()).user.id,'sample');
  await auth('logout',id);
  assert.equal((await (await auth('session',id)).json()).user,null);
});
const post=(action,fields,headers={})=>request(root+'/api/auth/'+action,{
  method:'POST',headers:{'Content-Type':'application/json','X-Flexi':'1',...headers},
  body:JSON.stringify(fields)
});
test('password boundaries, required characters and confirmation enforced by server',async t=>{
  const email='new@example.org';
  let count=0;
  t.mock.method(global,'fetch',async()=>{count++;return Response.json({})});
  const signup=(password,confirm=password)=>post('signup',{email,password,confirm});
  for(const bad of ['A1!'+'b'.repeat(4),'A1!'+'b'.repeat(62),'OnlyLetters12345','onlylowercase12345!','ONLYUPPERCASE12345!','NoNumbersHereExample!','Aa1!'+'🏝'.repeat(20)]){
    assert.equal((await signup(bad)).status,400);
  }
  assert.equal((await signup('ValidExample123!','different')).status,400);
  assert.equal(count,0);
  for(const n of [8,64])assert.equal((await signup('A1!'+'b'.repeat(n-3))).status,200);
  assert.equal(count,2);
});
test('reset requires valid recovery code, revokes local sessions and protects credentials',async t=>{
  const email='reset@example.org',password='StrongExample123!',user={id:'recoverable',email,email_confirmed_at:'2026-01-01'};
  let updates=0;
  t.mock.method(global,'fetch',async(url,opt)=>{
    const body=JSON.parse(opt.body);
    if(url.endsWith('/recover'))return Response.json({});
    if(url.endsWith('/verify')&&(body.type!=='recovery'||body.token!=='123456'))return Response.json({},{status:400});
    if(url.endsWith('/user')){
      assert.equal(opt.method,'PUT');assert.equal(opt.headers.Authorization,'Bearer test-only');
      assert.deepEqual(body,{password});updates++;return Response.json(user);
    }
    return Response.json({user,access_token:'test-only'});
  });
  const r=await post('login',{email,password});
  const cookie=r.headers.get('set-cookie').split(';')[0];
  const current=async()=> (await (await request(root+'/api/auth/session',{headers:{cookie}})).json()).user;
  assert.equal((await current()).id,user.id);
  assert.equal((await post('recover',{email})).status,200);
  const reset=code=>post('reset',{email,password,confirm:password,code});
  assert.equal((await reset('000000')).status,400);
  assert.equal(updates,0);
  const done=await reset('123456');
  assert.equal(done.status,200);assert.equal(updates,1);
  assert.doesNotMatch(await done.text(),/test-only/);
  assert.equal(await current(),null);
});
test('cross-site requests blocked and repeated attempts throttled',async t=>{
  t.mock.method(global,'fetch',async()=>Response.json({},{status:400}));
  const body={email:'limits@example.org',password:'wrong'};
  assert.equal((await post('login',body,{Origin:'https://example.org'})).status,403);
  for(let i=0;i<6;i++)assert.equal((await post('login',body)).status,400);
  assert.equal((await post('login',body)).status,429);
});
test('login page, local assets, guest path and security headers',async()=>{
  const response=await request(root+'/login.html');
  assert.match(response.headers.get('content-security-policy'),/frame-ancestors 'none'/);
  assert.equal(response.headers.get('cache-control'),'no-store');
  const html=await response.text();
  assert.match(html,/href="index.html" id="guest">Continue as guest/);
  for(const [,asset] of html.matchAll(/(?:src|href)="([^"]+)"/g))assert.equal((await request(root+'/'+asset)).status,200,asset);
});
