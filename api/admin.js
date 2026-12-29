import crypto from 'node:crypto';
const {GITHUB_TOKEN:T,GITHUB_REPO:R,SESSION_SECRET:S,ADMIN_USERS:U}=process.env;
const TEXT=/^src\/content\/(home\.json|theory\.json|flags\.json|brand\.json|site\.json|sections\.json|widgets\.json|(about|what-we-do|programmes|consulting|fund|get-involved|donate)\.md)$/;
const IMG=/^public\/images\/(hero\.jpg|partners\/[a-z0-9-]+\.png|team\/[a-z]+(-[a-z]+)*\.jpg|goals\/(sdg|au)-\d{1,2}\.png|about\/(who-we-are|our-story)\.jpg|platforms\/(study-sustainability-hub|sscla|youmentorme)\.png)$/;
const fails=new Map();
const users=()=>new Map([...(U||'').matchAll(/([^\s:;"']+@[^\s:;"']+):([0-9a-f]{32}):([0-9a-f]{64})(?::(admin|editor|viewer))?/gi)].map(m=>[m[1].toLowerCase(),{s:m[2],h:m[3],r:(m[4]||'admin').toLowerCase()}]));
const sign=v=>crypto.createHmac('sha256',S).update(v).digest('base64url');
const same=(a,b)=>a.length===b.length&&crypto.timingSafeEqual(Buffer.from(a),Buffer.from(b));
const who=req=>{const [p,m]=((req.headers.cookie||'').match(/(?:^|; )s=([^;]+)/)?.[1]||'').split('.');
  if(!p||!m||!same(m,sign(p)))return null;const d=JSON.parse(Buffer.from(p,'base64url'));return d.x>Date.now()&&users().has(d.e)?d.e:null};
const gh=(path,opt={})=>fetch(`https://api.github.com/repos/${R}/contents/${path}`,{...opt,headers:{authorization:`Bearer ${T}`,accept:'application/vnd.github+json'}});
export default async function handler(req,res){
  res.setHeader('cache-control','no-store');
  const out=(c,m)=>res.status(c).json(m);
  if(!T||!R||!U||!S||S.length<32)return out(500,{error:'Admin is not set up yet'});
  if(req.method!=='POST'||req.headers.origin!==`https://${req.headers.host}`||!req.headers['content-type']?.startsWith('application/json'))return out(403,{error:'Not allowed'});
  const {action,email='',password='',path='',content='',sha='',ref=''}=req.body||{};
  if(action==='login'){
    const e=String(email).toLowerCase(),key=`${req.headers['x-forwarded-for']}|${e}`,f=fails.get(key);
    if(f&&f.n>=5&&f.t>Date.now())return out(429,{error:'Too many tries. Wait 15 minutes.'});
    const u=users().get(e),hash=crypto.scryptSync(String(password).slice(0,200),u?.s||'none',32).toString('hex');
    if(!u||!same(hash,u.h)){fails.set(key,{n:(f&&f.t>Date.now()?f.n:0)+1,t:Date.now()+9e5});return out(401,{error:'Wrong email or password'})}
    fails.delete(key);const p=Buffer.from(JSON.stringify({e,x:Date.now()+2*36e5})).toString('base64url');
    res.setHeader('set-cookie',`s=${p}.${sign(p)}; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=7200`);return out(200,{ok:true});
  }
  if(action==='logout'){res.setHeader('set-cookie','s=; Path=/api; Max-Age=0');return out(200,{ok:true})}
  const me=who(req);if(!me)return out(401,{error:'Please sign in'});
  const role=users().get(me).r,api=p=>fetch(`https://api.github.com/repos/${R}/${p}`,{headers:{authorization:`Bearer ${T}`,accept:'application/vnd.github+json'}});
  if(action==='me')return out(200,{email:me,role});
  const text=TEXT.test(path),known=text||IMG.test(path);
  if(action==='images'){const r=await api('git/trees/main?recursive=1');if(!r.ok)return out(502,{error:'GitHub refused'});
    return out(200,{files:(await r.json()).tree.filter(x=>IMG.test(x.path)).map(x=>({path:x.path,size:x.size}))})}
  if(action==='log'){if(path&&!known)return out(400,{error:'Unknown file'});const r=await api(`commits?sha=main&per_page=20${path?'&path='+path:''}`);if(!r.ok)return out(502,{error:'GitHub refused'});
    return out(200,{log:(await r.json()).map(c=>({sha:c.sha,message:c.commit.message,date:c.commit.author.date,by:c.commit.author.name}))})}
  if(!known)return out(400,{error:'That file cannot be edited'});
  const old=/^[0-9a-f]{40}$/.test(ref)?ref:'main';
  const cur=await gh(`${path}?ref=${action==='read'?old:'main'}`),file=cur.ok?await cur.json():null;
  if(!cur.ok&&cur.status!==404)return out(502,{error:'GitHub refused. Check the token and repository name.'});
  if(action==='read')return out(200,{content:!file?'':text?Buffer.from(file.content,'base64').toString():(file.content||'').replace(/\s/g,''),sha:file?.sha||''});
  if(action!=='save'&&action!=='delete')return out(400,{error:'Unknown action'});
  if(role==='viewer'||(role==='editor'&&/(site|brand)\.json$/.test(path)))return out(403,{error:'Your role cannot change this'});
  if(text&&file&&sha!==file.sha)return out(409,{error:'Someone else changed this file. Reopen it before saving.'});
  if(action==='delete'){if(text||!file)return out(400,{error:'Nothing to remove'});
    const d=await gh(path,{method:'DELETE',body:JSON.stringify({message:`Admin ${me}: remove ${path}`,sha:file.sha,branch:'main'})});return d.ok?out(200,{ok:true}):out(502,{error:'GitHub did not accept the change'})}
  const data=Buffer.from(content,text?'utf8':'base64');
  if(!data.length||data.length>3e6)return out(400,{error:'File is empty or over 3 MB'});
  if(path.endsWith('.json')){try{JSON.parse(content)}catch{return out(400,{error:'Not saved: invalid data'})}}
  if(!text&&data.subarray(0,2).toString('hex')!==(path.endsWith('png')?'8950':'ffd8'))return out(400,{error:'Wrong image type'});
  const write=id=>gh(path,{method:'PUT',body:JSON.stringify({message:`Admin ${me}: update ${path}`,content:data.toString('base64'),sha:id,branch:'main'})});
  let put=await write(file?.sha);
  if(put.status===409&&!text){const again=await gh(`${path}?ref=main`);put=await write(again.ok?(await again.json()).sha:undefined)}
  if(put.ok)return out(200,{ok:true,sha:(await put.json()).content.sha});
  const why=(await put.json().catch(()=>({}))).message||'';
  return out(502,{error:`GitHub refused (${put.status} ${why}). ${[401,403,404].includes(put.status)?'Check that GITHUB_TOKEN has Contents: Read and write on this repository.':''}`});
}
