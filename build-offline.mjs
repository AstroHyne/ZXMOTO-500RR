// Run with node build-offline.mjs. No third-party packages or network needed.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const read=path=>readFileSync(path,'utf8');
const mime={png:'image/png',jpg:'image/jpeg',svg:'image/svg+xml',webp:'image/webp'};
const dataUri=path=>'data:'+mime[path.split('.').pop()]+';base64,'+readFileSync(path).toString('base64');
const assets={sources:read('assets/sources.txt')+'\n'+read('assets/Lucide-LICENSE.txt')+'\n'+read('assets/Three-LICENSE.txt')};
for(const sub of ['plates','bike','photos']){
 const folder='assets/'+sub+'/';
 for(const file of readdirSync(folder).sort())if(/\.(png|jpg|svg|webp)$/.test(file))assets[folder+file]=dataUri(folder+file);
}
const text=read('index.html')
 .replace('assets/mark.svg',dataUri('assets/mark.svg'))
 .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,path)=>'<style>\n'+read(path)+'\n</style>')
 .replace(/<script src="([^"]+)"><\/script>/g,(_,path)=>'<script>\n'+read(path)+'\n</script>')
 .replace('</head>',()=>'<script>window.INLINE_ASSETS='+JSON.stringify(assets).replaceAll('<','\\u003c')+';</script>\n</head>');
writeFileSync('500RR-机械图鉴.html',text);
