import fs from 'node:fs'; import path from 'node:path';
fs.rmSync('website',{recursive:true,force:true}); fs.cpSync('dist','website',{recursive:true});
for (const f of fs.readdirSync('website',{recursive:true}).filter(f=>f.endsWith('.html'))) {
  const up='../'.repeat(f.split(path.sep).length-1), p=path.join('website',f);
  fs.writeFileSync(p, fs.readFileSync(p,'utf8')
    .replace(/(href|src)="\/(?!\/)([^"#]*)(#[^"]*)?"/g,(_,a,u,h='')=>`${a}="${up}${u===''||u.endsWith('/')?u+'index.html':u}${h}"`)
    .replace(/url\((["']?)\/images/g,`url($1${up}images`));
}
