// Run after build-offline.mjs. The release must work without the source tree.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {Script} from 'node:vm';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const source=read('index.html');
const html=read('500RR-机械图鉴.html');
assert.doesNotMatch(html,/<script\b[^>]*\bsrc=|<link\b[^>]*rel="stylesheet"/i);
assert.match(html,/<link rel="icon" href="data:image\/svg\+xml;base64,/);
for(const [,path] of source.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)){
  assert.ok(html.includes(read(path)),path+' missing from release');
}
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.ok(scripts.length>0);
for(const [,body] of scripts)new Script(body);
const data=JSON.parse(html.match(/<script>window\.INLINE_ASSETS=(.*);<\/script>/)[1]);
for(const dir of ['bike','plates','photos']){
  for(const file of readdirSync(new URL('../assets/'+dir+'/',import.meta.url))){
    if(!/\.(png|jpg|webp|svg)$/.test(file))continue;
    const key='assets/'+dir+'/'+file;
    assert.match(data[key],/^data:image\/.+;base64,.+/,key);
  }
}
for(const file of ['sources.txt','Lucide-LICENSE.txt','Three-LICENSE.txt']){
  assert.ok(data.sources.includes(read('assets/'+file)),file);
}
console.log('Validated',scripts.length,'scripts and',Object.keys(data).length-1,'embedded images.');
