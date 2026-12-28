import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import {execSync} from 'node:child_process';
const HOST='127.0.0.1:4321';
const texts=()=>fs.readdirSync('src/content');
const seq=(p,n)=>Array.from({length:n},(_,i)=>`goals/${p}-${i+1}.png`);
const images=['hero.jpg',...['sna','uesd','lhs'].map(x=>`partners/${x}.png`),...'dr-enoch-opare-mintah evelyn-dugbakuo-sappor reagan-ayim-osei rosemond-akuffo ramatu-mustapha tendaiishe-chitima alfred-eli-k-dei nadya-ogwonyo benjamin-david-adjimah erica-b-tengan foster-anane andrew-akuayi ibrahim-lukman-adotey-sabali'.split(' ').map(x=>`team/${x}.jpg`),...seq('sdg',17),...seq('au',20)];
const admin=`<!doctype html><meta charset=utf-8><title>LHF CMS</title><style>body{font:16px system-ui;max-width:60rem;margin:2rem auto;padding:0 1rem}textarea{width:100%;height:24rem}label{display:block;margin:.6rem 0}</style>
<h1>Edit the website</h1><p id=m role=status></p><h2>Text</h2><select id=f></select><textarea id=t aria-label="Page text"></textarea><button id=s>Save and publish</button><h2>Images</h2><div id=i></div>
<script>
const send=async(u,body)=>{m.textContent='Publishing...';m.scrollIntoView();const r=await fetch(u,{method:'POST',headers:{'x-cms':'1'},body});m.textContent=await r.text()};
const load=async()=>t.value=await(await fetch('/api/text?f='+f.value)).text();
fetch('/api/list').then(r=>r.json()).then(d=>{d.texts.forEach(x=>f.add(new Option(x)));load();d.images.forEach(n=>{const l=document.createElement('label'),x=document.createElement('input');x.type='file';x.accept=n.endsWith('png')?'image/png':'image/jpeg';x.onchange=()=>send('/api/image?f='+n,x.files[0]);l.append(n+' ',x);i.append(l)})});
f.onchange=load;s.onclick=()=>send('/api/text?f='+f.value,t.value);
</script>`;
const build=()=>execSync('npm run build',{stdio:'pipe'});
http.createServer(async(q,r)=>{
  const say=(c,b,type='text/plain')=>{r.writeHead(c,{'content-type':type+';charset=utf-8'});r.end(b)};
  if(q.headers.host!==HOST) return say(403,'Forbidden');
  const u=new URL(q.url,'http://'+HOST), f=u.searchParams.get('f');
  if(u.pathname==='/admin') return say(200,admin,'text/html');
  if(u.pathname==='/api/list') return say(200,JSON.stringify({texts:texts(),images}),'application/json');
  const isText=u.pathname==='/api/text', isImg=u.pathname==='/api/image';
  if(isText||isImg){
    if(!(isText?texts():images).includes(f)) return say(400,'Unknown file');
    const file=path.join(isText?'src/content':'public/images',f);
    if(q.method==='GET') return say(200,fs.readFileSync(file));
    if(q.headers['x-cms']!=='1') return say(403,'Forbidden');
    const parts=[];let size=0;for await(const c of q){size+=c.length;if(size>5e6)return say(413,'Image must be under 5 MB');parts.push(c)}
    const data=Buffer.concat(parts);
    if(isImg&&data.subarray(0,2).toString('hex')!==(f.endsWith('png')?'8950':'ffd8')) return say(400,'Wrong image type');
    const old=fs.existsSync(file)?fs.readFileSync(file):null;
    fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,data);
    try{build();return say(200,'Saved and published')}catch{if(old)fs.writeFileSync(file,old);else fs.rmSync(file);return say(500,'Not saved: the site failed to build. Check your text.')}
  }
  let p=path.resolve('website','.'+decodeURIComponent(u.pathname));
  if(!p.startsWith(path.resolve('website'))) return say(403,'Forbidden');
  if(fs.existsSync(p)&&fs.statSync(p).isDirectory()) p=path.join(p,'index.html');
  if(!fs.existsSync(p)) return say(404,'Not found');
  r.writeHead(200,{'content-type':{'.html':'text/html','.png':'image/png','.jpg':'image/jpeg'}[path.extname(p)]??'application/octet-stream'});r.end(fs.readFileSync(p));
}).listen(4321,'127.0.0.1',()=>console.log('CMS: http://127.0.0.1:4321/admin'));
