import assert from 'node:assert/strict';
import {build} from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

const root=path.resolve('resources/js/invitations/templates');
const folder=path.resolve('storage/app/christian-preview/authoring-render');
await fs.mkdir(folder,{recursive:true});
const registry=JSON.parse(await fs.readFile(path.join(root,'registry.json'),'utf8'));
const plugins=[{name:'static-assets',setup(builder){
 builder.onResolve({filter:/\?raw$/},args=>({path:path.resolve(args.resolveDir,args.path.slice(0,-4)),namespace:'raw'}));
 builder.onLoad({filter:/.*/,namespace:'raw'},async args=>({contents:await fs.readFile(args.path,'utf8'),loader:'text'}));
 builder.onResolve({filter:/^@fontsource/},()=>({path:'empty-font',namespace:'empty'}));
 builder.onResolve({filter:/\.(css|woff2?|png|webp|svg|mp3)$/},()=>({path:'empty-asset',namespace:'empty'}));
 builder.onLoad({filter:/.*/,namespace:'empty'},()=>({contents:'export default ""',loader:'js'}));
}}];
async function load(file,name){
 const outfile=path.join(folder,name+'.mjs');
 await build({entryPoints:[path.join(root,file)],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',plugins,logLevel:'silent'});
 return import(pathToFileURL(outfile).href);
}
const section=(id,type,payload)=>({id,type,label:payload.title??'',show_name:true,payload});
const events=[section('e1','event',{title:'Unique Nikah',date:'2029-10-19',time:'11:30',venue:'Town A',map_url:'https://maps.app.goo.gl/ExactPinA'}),section('e2','event',{title:'Unique Valima',date:'2029-10-21',time:'19:45',venue:'Town B',map_url:'https://maps.app.goo.gl/ExactPinB'}),section('e3','event',{title:'Unique Reception',date:'2029-10-22',time:'20:30',venue:'Town C'})];
const middle=section('middle','custom',{title:'',content:'Unique middle blessing <script>bad</script>'});
const last=section('last','scripture',{title:'',verse:'Unique closing verse',reference:'Unique reference'});
const data={authoringVersion:2,bride:'Bride',groom:'Groom',weddingDate:'20 October 2029',countdownAt:'2029-10-20T10:30:00+05:30',timezone:'Asia/Kolkata',embedded:true,features:{google_maps:true,custom_sections:true,scripture:true},sections:[events[0],middle,events[1],events[2],last]};
const {LegacyStream,legacyLayouts}=await load('LegacyContent.tsx','legacy');
const {eventRun,directions,mapEmbed}=await load('eventData.ts','event-data');
assert.deepEqual(eventRun(data.sections,'e1').map(s=>s.id),['e1']);
assert.deepEqual(eventRun(data.sections,'e2').map(s=>s.id),['e2','e3']);
assert.deepEqual(eventRun(data.sections,'e3'),[]);
assert.equal(directions(events[0].payload,'Town A'),'https://maps.app.goo.gl/ExactPinA');
assert.ok(directions({map_url:'javascript:alert(1)'},'Town').startsWith('https://www.google.com/maps/'));
assert.ok(mapEmbed({map_url:'https://www.google.com/maps?q=12.5,77.6'},'Town').includes('12.5%2C77.6'));

let count=0;
for(const key of Object.keys(registry)){
 if(key.startsWith('royal-gold'))continue; // These use the native ordered Blade/React section stream.
 const module=legacyLayouts[key]?null:await load(key+'.tsx',key);
 const html=renderToStaticMarkup(createElement(module?.default??LegacyStream,module?data:{data}));
 for(const label of ['Unique Nikah','Unique Valima','Unique Reception','Unique middle blessing','Unique closing verse','ExactPinA','ExactPinB'])assert.ok(html.includes(label),`${key}: missing ${label}`);
 await fs.writeFile(path.join(folder,key+'.html'),html);
 for(const day of [19,21,22])assert.ok(html.includes(`2029-10-${day}`)||new RegExp(`${day}(?:<[^>]+>|[^<]){0,40}(?:Oct|October)`).test(html),`${key}: missing day ${day}`);
 assert.ok(html.indexOf('Unique Nikah')<html.indexOf('Unique middle blessing'),`${key}: middle block before first event`);
 assert.ok(html.indexOf('Unique middle blessing')<html.indexOf('Unique Valima'),`${key}: middle block moved after second event`);
 assert.ok(html.indexOf('Unique closing verse')>html.indexOf('Unique Reception'),`${key}: ending verse out of order`);
 assert.ok(!html.includes('<script>bad</script>'),`${key}: unescaped HTML`);
 assert.equal((html.match(/Unique Nikah/g)||[]).length>=1,true);
 const removed={...data,sections:[middle,last]};
 const removedHtml=renderToStaticMarkup(createElement(module?.default??LegacyStream,module?removed:{data:removed}));
 assert.ok(!removedHtml.includes('Unique Nikah'),`${key}: removed event remains`);
 count++;
}
console.log(`Verified ${count} themed authoring paths: independent dates, three events, per-event map links, middle/end blocks, removal and escaping.`);
