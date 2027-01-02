const passwordChecks=require('../js/password');
const {randomBytes}=require('node:crypto');
const env=process.env;
const sessions=new Map(), buckets=new Map();
const secure=!!env.RENDER || env.NODE_ENV==='production';
const name=secure?'__Host-flexi':'flexi_dev';
const cookie=(value,age)=>({'Set-Cookie':
  name+'='+value+'; Path=/; Max-Age='+age+'; HttpOnly; SameSite=Lax'+(secure?'; Secure':'')});
const minute=60000;
function limited(key,max,window){
  const now=Date.now();
  let row=buckets.get(key);
  if(!row||row.until<=now){
    if(buckets.size>=3000)return true;
    row={count:0,until:now+window};buckets.set(key,row);
  }
  return ++row.count>max;
}
setInterval(()=>{
  for(const map of [sessions,buckets])for(const [key,row] of map)
    if(row.until<=Date.now())map.delete(key);
},minute).unref();

async function supabase(route,body,token){
  const r=await fetch(env.SUPABASE_URL.replace(/\/$/,'')+'/auth/v1/'+route,{
    method:token?'PUT':'POST',redirect:'error',signal:AbortSignal.timeout(9000),
    headers:{apikey:env.SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json',
      ...(token?{Authorization:'Bearer '+token}:{})},
    body:JSON.stringify(body)
  });
  if(!r.ok)throw Object.assign(Error('Auth provider error'),{status:r.status});
  return r.json();
}
module.exports=async function auth(req,res,path,json){
  const send=(status,body,headers)=>json(res,status,body,headers);
  const id=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1);
  const session=sessions.get(id);
  const configured=/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(env.SUPABASE_URL||'') && !!env.SUPABASE_PUBLISHABLE_KEY;
  if(path==='/api/auth/session' && req.method==='GET'){
    if(session && session.until<=Date.now())sessions.delete(id);
    return send(200,{configured,user:sessions.get(id)?.user||null});
  }
  const origin=req.headers.origin;
  if(req.method!=='POST'||req.headers['x-flexi']!=='1'||req.headers['content-type']!=='application/json'||
     (origin && origin!==(secure?'https://':'http://')+req.headers.host)||
     (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site']!=='same-origin'))
    return send(403,{error:'Request blocked.'});
  if(path==='/api/auth/logout'){
    sessions.delete(id);
    return send(200,{ok:true},cookie('',0));
  }
  if(!configured)return send(503,{error:'Accounts are unavailable.'});
  const action=path.slice('/api/auth/'.length);
  if(!['login','signup','recover','reset'].includes(action))return send(404,{});
  const slow=()=>send(429,{error:'Too many attempts. Please wait before trying again.'});
  if(limited('total',90,minute))return slow();
  let input;
  try{
    let raw='';
    req.setEncoding('utf8');
    for await(const part of req){raw+=part;if(raw.length>4096)return send(413,{error:'Input too long.'});}
    input=JSON.parse(raw);
  }catch{return send(400,{error:'Invalid request.'});}
  const {email,password,code,confirm}=input||{};
  if(typeof email!=='string'||email.length>254||!/^\S+@[^@\s]+\.[^@\s]+$/.test(email)||email.split('@').length!==2)
    return send(400,{error:'Enter a valid email address.'});
  if(action!=='recover'&&(typeof password!=='string'||!password||password.length>256))
    return send(400,{error:'Enter your password.'});
  if(action==='signup'||action==='reset'){
    if(passwordChecks(password).some(([ok])=>!ok)||password!==confirm)
      return send(400,{error:'Meet all password requirements and confirm the same password.'});
  }
  if(action==='reset'&&(typeof code!=='string'||!/^\d{6,10}$/.test(code)))
    return send(400,{error:'Enter the code from your email.'});
  const mail=action==='signup'||action==='recover';
  if(limited(action+':'+email.toLowerCase(),mail?3:6,10*minute))return slow();
  const generic={confirm:true};
  try{
    if(mail){
      await supabase(action,action==='signup'?{email,password}:{email});
      return send(200,generic);
    }
    if(action==='reset'){
      const verified=await supabase('verify',{email,token:code,type:'recovery'});
      if(!verified.access_token||!verified.user?.id||verified.user.email?.toLowerCase()!==email.toLowerCase())throw Error();
      await supabase('user',{password},verified.access_token);
      for(const [key,s] of sessions)if(s.user.id===verified.user.id)sessions.delete(key);
      return send(200,{ok:true},cookie('',0));
    }
    const data=await supabase('token?grant_type=password',{email,password});
    if(!data.access_token||!data.user?.id||!data.user.email||!data.user.email_confirmed_at)throw Error();
    const age=Math.min(3600,Number(data.expires_in)||3600);
    if(sessions.size>=5000)throw Error();
    sessions.delete(id);
    const key=randomBytes(32).toString('hex');
    const user={id:data.user.id,email:data.user.email};
    sessions.set(key,{user,until:Date.now()+age*1000});
    return send(200,{user},cookie(key,age));
  }catch(e){
    if(e.status===429)return slow();
    if(mail && [400,422].includes(e.status))return send(200,generic);
    if(!e.status||e.status>=500||mail)return send(503,{error:'Account service unavailable. Please try later.'});
    return send(400,{error:action==='reset'?'Reset failed. Request a fresh code and use a new password.':'Check your email and password, and confirm your email before logging in.'});
  }
};
