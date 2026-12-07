import fs from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {Worker as NodeWorker} from 'node:worker_threads';
import {build} from 'esbuild';
import {createCanvas,GlobalFonts,Image as NativeImage} from '@napi-rs/canvas';
import {PDFDocument} from 'pdf-lib';
import assert from 'node:assert/strict';
const folder=path.resolve('storage/app/christian-preview/card-exports');await fs.mkdir(folder,{recursive:true});
const plugin={name:'fonts',setup(b){b.onResolve({filter:/^@fontsource/},()=>({path:'font',namespace:'empty'}));b.onLoad({filter:/.*/,namespace:'empty'},()=>({contents:'',loader:'js'}))}};
await build({stdin:{contents:`export * from './resources/js/cards/export';export * from './resources/js/cards/draw';export {loadImages} from './resources/js/cards/CardCanvas';`,resolveDir:process.cwd()},outfile:path.join(folder,'export.mjs'),bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',loader:{'.css':'empty'},plugins:[plugin],logLevel:'silent'});
await build({entryPoints:['resources/js/cards/gif.worker.ts'],outfile:path.join(folder,'gif.worker.mjs'),bundle:true,platform:'node',format:'esm',logLevel:'silent'});
await fs.writeFile(path.join(folder,'worker-host.mjs'),`import {parentPort} from 'node:worker_threads';globalThis.self={postMessage:(data,options)=>parentPort.postMessage(data,options?.transfer)};await import('./gif.worker.mjs');parentPort.on('message',data=>self.onmessage({data}));parentPort.postMessage({ready:true});`);
for(const [file,name] of [
 ['@fontsource-variable/cormorant-garamond/files/cormorant-garamond-latin-wght-italic.woff2','Cormorant Garamond Variable'],
 ['@fontsource-variable/cormorant-garamond/files/cormorant-garamond-latin-wght-normal.woff2','Cormorant Garamond Variable'],
 ['@fontsource/great-vibes/files/great-vibes-latin-400-normal.woff2','Great Vibes'],
 ['@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2','Instrument Sans Variable'],
 ['@fontsource/noto-serif-tamil/files/noto-serif-tamil-tamil-400-normal.woff2','Noto Serif Tamil'],
 ['@fontsource/amiri/files/amiri-arabic-400-normal.woff2','Amiri']])assert.ok(GlobalFonts.registerFromPath(path.join('node_modules',file),name),file);
const imageBuffers=new Map();globalThis.Image=class extends NativeImage{set src(url){const bytes=url.startsWith('/images/cards/')||url.startsWith('/images/samples/')?readFileSync(path.resolve('public'+url)):imageBuffers.get(url.split('/').at(-2));if(!bytes)throw new Error('Unexpected image URL');super.src=bytes}get src(){return super.src}async decode(){}};
globalThis.document={fonts:{load:async()=>[],ready:Promise.resolve()},createElement:type=>type==='canvas'?createCanvas(1,1):{click(){},href:'',download:''}};
globalThis.Worker=class {constructor(){this.worker=new NodeWorker(path.join(folder,'worker-host.mjs'));this.ready=false;this.pending=[];this.worker.on('message',data=>{if(!this.ready){this.ready=true;this.pending.forEach(([data,list])=>this.worker.postMessage(data,list));return}this.onmessage?.({data})});this.worker.on('error',e=>{console.error(e);this.onerror?.(e)})}postMessage(data,list){if(this.ready)this.worker.postMessage(data,list);else this.pending.push([data,list])}terminate(){this.worker.terminate()}};
const {exportCard,drawCard,wrap,paginateCard,loadImages}=await import(pathToFileURL(path.join(folder,'export.mjs')).href);
const artworkRegistry=JSON.parse(await fs.readFile('resources/js/cards/artwork.json','utf8'));const artworkImages=new Map();for(const [key,url] of Object.entries(artworkRegistry)){const image=new NativeImage();image.src=readFileSync(path.resolve('public'+url));artworkImages.set('artwork:'+key,image);}
const registry=JSON.parse(await fs.readFile('resources/js/cards/designs.json','utf8'));
// Example portraits are opt-in preview data and never loaded for finished exports.
for(const collection of ['christian-weddings','hindu-weddings','muslim-wedding']){
 const sample=structuredClone(registry['christian-glasshouse-v1'].sample),previewImages=await loadImages(sample,new Map(),collection);assert.ok(previewImages.has('sample:portraits'));assert.equal((await loadImages(sample)).has('sample:portraits'),false);
 const preview=createCanvas(1,1);drawCard(preview,sample,{dpi:144,images:previewImages});await fs.writeFile(path.join(folder,'sample-'+collection+'.png'),preview.toBuffer('image/png'));
}

for(const [key,entry] of Object.entries(registry)){
 const canvas=createCanvas(1,1),layout=drawCard(canvas,entry.sample,{dpi:144,images:artworkImages});assert.equal(layout.overflow,false,key+': text must paginate without clipping');assert.deepEqual(layout.warnings,[]);for(let i=0;i<layout.pageCount;i++){drawCard(canvas,entry.sample,{dpi:144,images:artworkImages,pageIndex:i,pages:layout.pages});await fs.writeFile(path.join(folder,key+(i?'-page-'+(i+1):'')+'.png'),canvas.toBuffer('image/png'))}
 const overflow=structuredClone(entry.sample);overflow.blocks[0].text=('A very long paragraph that must not be clipped in a finished export. ').repeat(100);assert.ok(drawCard(canvas,overflow).pageCount>1);
}
for(const key of ['muslim-letter-v1','christian-olive-v1','hindu-kesar-v1','muslim-burgundy-v1','hindu-peony-photo-v1','christian-blush-v1']){
 const entry=registry[key];for(const format of ['png','jpg','pdf']){const blob=await exportCard(entry.sample,format,'example-card',()=>{});const bytes=new Uint8Array(await blob.arrayBuffer());await fs.writeFile(path.join(folder,key+'.'+format),bytes);if(format==='pdf'){const pdf=await PDFDocument.load(bytes);assert.equal(pdf.getPageCount(),1);const size=pdf.getPage(0).getSize();assert.ok(Math.abs(size.width-entry.sample.width_mm*72/25.4)<.01);assert.ok(Math.abs(size.height-entry.sample.height_mm*72/25.4)<.01)}else assert.ok(bytes.length>5000)}
}
const gif=await exportCard(registry['christian-pearl-v1'].sample,'gif','animated-example',()=>{});const gifBytes=Buffer.from(await gif.arrayBuffer());assert.equal(gifBytes.subarray(0,6).toString(),'GIF89a');await fs.writeFile(path.join(folder,'animated-example.gif'),gifBytes);
for(const [lang,text,font,direction] of [['tamil','திருமண அழைப்பிதழ்\nஅர்ஜுன் மற்றும் மீரா','tamil','ltr'],['arabic','دعوة زفاف\nأحمد وسارة','arabic','rtl']]){const sample=structuredClone(registry['muslim-letter-v1'].sample);sample.blocks=sample.blocks.slice(0,1);Object.assign(sample.blocks[0],{text,font,direction,size:26});const canvas=createCanvas(1,1);assert.equal(drawCard(canvas,sample).overflow,false);await fs.writeFile(path.join(folder,lang+'.png'),canvas.toBuffer('image/png'))}
const canvas=createCanvas(1,1),ctx=canvas.getContext('2d');ctx.font='12px serif';assert.ok(wrap(ctx,'A'.repeat(100),30).length>5);
const long=structuredClone(registry['muslim-letter-v1'].sample);long.blocks=[{...long.blocks[0],text:'Overflow '.repeat(1000)}];
const result=drawCard(canvas,long);assert.ok(result.pageCount>1);assert.equal(result.warnings.length,0);
const {unzipSync}=await import('fflate');
const zip=await exportCard(long,'png','multi-page',()=>{});assert.equal(zip.type,'application/zip');const entries=unzipSync(new Uint8Array(await zip.arrayBuffer()));assert.equal(Object.keys(entries).length,result.pageCount);assert.ok(Object.keys(entries).every(n=>/^multi-page-page-\d+\.png$/.test(n)));
const multiPdf=await exportCard(long,'pdf','multi-page',()=>{});assert.equal((await PDFDocument.load(await multiPdf.arrayBuffer())).getPageCount(),result.pageCount);
const words=result.pages.flatMap(p=>p.fragments.flatMap(f=>f.columns?.flatMap(c=>c.lines)??[])).join(' ').match(/Overflow/g)||[];assert.equal(words.length,1000);
const booklet=registry['christian-storybook-v1'].sample;assert.ok(drawCard(canvas,booklet).pageCount>=2);
const gifZip=await exportCard(booklet,'gif','booklet',()=>{});assert.equal(gifZip.type,'application/zip');const gifEntries=unzipSync(new Uint8Array(await gifZip.arrayBuffer()));assert.ok(Object.keys(gifEntries).length>=2);for(const data of Object.values(gifEntries))assert.equal(Buffer.from(data).subarray(0,6).toString(),'GIF89a');
const twoColumns=structuredClone(registry['muslim-letter-v1'].sample);twoColumns.blocks=[{...twoColumns.blocks[0],columns:2,text:Array.from({length:140},(_,i)=>`LEFT_${String(i).padStart(3,'0')}`).join('\n'),right_text:Array.from({length:90},(_,i)=>`RIGHT_${String(i).padStart(3,'0')}`).join('\n')}];
const columnPages=drawCard(canvas,twoColumns).pages;const left=columnPages.flatMap(p=>p.fragments.flatMap(f=>f.columns?.[0]?.lines??[])),right=columnPages.flatMap(p=>p.fragments.flatMap(f=>f.columns?.[1]?.lines??[]));assert.equal(left.filter(s=>s.startsWith('LEFT_')).length,140);assert.equal(right.filter(s=>s.startsWith('RIGHT_')).length,90);
const brideId='a'.repeat(32),groomId='b'.repeat(32),brideImage=createCanvas(100,200),groomImage=createCanvas(100,200);let brush=brideImage.getContext('2d');brush.fillStyle='#ff0000';brush.fillRect(0,0,100,100);brush.fillStyle='#0000ff';brush.fillRect(0,100,100,100);brush=groomImage.getContext('2d');brush.fillStyle='#00ff00';brush.fillRect(0,0,100,200);
const portrait=structuredClone(registry['christian-glasshouse-v1'].sample),photoBlock=portrait.blocks.find(b=>b.image_layout==='pair');portrait.blocks=[{...photoBlock,image_id:brideId,right_image_id:groomId,image_shape:'rectangle',image_height:40,image_y:0}];
const map=new Map([[brideId,brideImage],[groomId,groomImage]]);drawCard(canvas,portrait,{dpi:100,images:map});const scale=canvas.width/portrait.width_mm;const point=(x,y)=>Array.from(canvas.getContext('2d').getImageData(Math.round(x*scale),Math.round(y*scale),1,1).data).slice(0,3);const mx=portrait.margins.left,pw=(portrait.width_mm-mx-portrait.margins.right-5)/2,py=portrait.margins.top;assert.deepEqual(point(mx+pw/2,py+3),[255,0,0]);assert.deepEqual(point(mx+pw+5+pw/2,py+3),[0,255,0]);portrait.blocks[0].image_y=100;drawCard(canvas,portrait,{dpi:100,images:map});assert.deepEqual(point(mx+pw/2,py+3),[0,0,255]);
// A circular crop must use the circle's dimensions, even in a wide content block.
const circle=structuredClone(portrait);circle.blocks=[{...circle.blocks[0],image_layout:'single',image_shape:'circle',image_y:0}];drawCard(canvas,circle,{dpi:100,images:map});const centerX=circle.width_mm/2;assert.deepEqual(point(centerX,py+10),[255,0,0]);assert.deepEqual(point(centerX,py+30),[255,0,0]);circle.blocks[0].image_y=100;drawCard(canvas,circle,{dpi:100,images:map});assert.deepEqual(point(centerX,py+10),[0,0,255]);
imageBuffers.set(brideId,brideImage.toBuffer('image/png'));imageBuffers.set(groomId,groomImage.toBuffer('image/png'));
const photoPdf=await exportCard(portrait,'pdf','photo-pair',()=>{});assert.equal((await PDFDocument.load(await photoPdf.arrayBuffer())).getPageCount(),1);await fs.writeFile(path.join(folder,'photo-pair.pdf'),new Uint8Array(await photoPdf.arrayBuffer()));
console.log(`${Object.keys(registry).length} card designs: actual PNG/JPG/PDF/GIF exports, physical sizes, multi-page ZIP/PDF/GIF, lossless two-column pagination, page breaks, photo pairs/crops and Tamil/Arabic passed.`);
