import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
const outfile=path.resolve('storage/app/christian-preview/botanical-interaction.mjs');
await build({entryPoints:['resources/js/invitations/templates/botanical-shared-v1/Botanical.tsx'],outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',loader:{'.css':'empty'},plugins:[{name:'fonts',setup(b){b.onResolve({filter:/^@fontsource/},()=>({path:'font',namespace:'empty'}));b.onLoad({filter:/.*/,namespace:'empty'},()=>({contents:'',loader:'js'}))}}],logLevel:'silent'});
const dom=new JSDOM('<!doctype html><html><body><main class="invitation-page"><div id="app"></div><section class="invitation-card" data-section-type="custom" id="fallback">Fallback section</section><section class="invitation-card" id="native-rsvp"><p>Existing RSVP controls</p></section></main></body></html>',{url:'http://localhost/',pretendToBeVisual:true});
for(const k of ['window','document','Element','HTMLElement','HTMLFormElement','HTMLInputElement','HTMLSelectElement','HTMLTextAreaElement','HTMLDialogElement','MutationObserver','DOMException'])globalThis[k]=dom.window[k];
globalThis.innerHeight=800;globalThis.requestAnimationFrame=cb=>setTimeout(()=>cb(Date.now()),0);globalThis.cancelAnimationFrame=clearTimeout;
globalThis.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}}); // Instant accessible envelope opening, no animation timers.
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
globalThis.BroadcastChannel=undefined; // No cross-tab messaging service in this unit-test DOM.
dom.window.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};dom.window.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')};dom.window.HTMLElement.prototype.scrollIntoView=function(){};
const {createElement,act}=await import('react');const {createRoot}=await import('react-dom/client');const {default:Botanical,DateScroll}=await import(pathToFileURL(outfile).href);
const section=(id,type,payload={})=>({id,type,label:'',payload,show_name:true});
const base={groom:'Groom',bride:'Bride',weddingDate:'20 November 2029',weddingTime:'16:30',timezone:'Asia/Kolkata',countdownAt:'2029-11-20T16:30:00+05:30',features:{},sections:[section('hero','hero'),section('date','countdown',{title:'The date'}),section('body','custom',{title:'',content:'A middle block'}),section('rsvp','rsvp_block')]};
for(const faith of ['muslim','christian','hindu']){
 const container=document.getElementById('app');const root=createRoot(container);
 await act(async()=>root.render(createElement(Botanical,{faith,data:base})));
 const dialog=container.querySelector('dialog');assert.ok(dialog.open,faith+' envelope opens as a modal');assert.equal(document.body.style.overflow,'hidden');
 assert.ok(container.querySelector('[data-persistent-rain]'));assert.equal(container.querySelector('[data-persistent-rain]').closest('main'),document.querySelector('.invitation-page'));assert.equal(container.querySelector('.bt-hero [data-persistent-rain]'),null);
 assert.equal(container.querySelector('.bt-drop').style.animationPlayState,'paused');
 await act(async()=>container.querySelector('.bt-envelope').click());await act(async()=>new Promise(resolve=>setTimeout(resolve,45)));
 assert.equal(dialog.open,false);assert.equal(document.body.style.overflow,'');assert.equal(container.querySelector('.bt-drop').style.animationPlayState,'running');
 assert.equal(document.getElementById('fallback').hidden,true);assert.ok(container.querySelector('.bt-rsvp-anchor #native-rsvp'));
 const reveal=container.querySelector('.bt-reveal-button');assert.equal(reveal.getAttribute('aria-expanded'),'false');assert.equal(container.querySelector('.bt-scroll-unfurl').getAttribute('aria-hidden'),'true');
 await act(async()=>reveal.click());assert.equal(reveal.getAttribute('aria-expanded'),'true');assert.equal(container.querySelector('.bt-scroll-unfurl').getAttribute('aria-hidden'),'false');assert.ok(container.querySelector('.bt-scroll.is-revealed'));assert.ok(container.querySelector('.bt-scroll [role="status"]').textContent.includes(base.weddingDate));
 const pause=container.querySelector('.bt-motion-toggle');await act(async()=>pause.click());assert.equal(pause.getAttribute('aria-pressed'),'true');assert.equal(container.querySelector('.bt-drop').style.animationPlayState,'paused');
 await act(async()=>pause.click());Object.defineProperty(document,'hidden',{configurable:true,value:true});await act(async()=>document.dispatchEvent(new dom.window.Event('visibilitychange')));assert.equal(container.querySelector('.bt-drop').style.animationPlayState,'paused');Object.defineProperty(document,'hidden',{configurable:true,value:false});await act(async()=>document.dispatchEvent(new dom.window.Event('visibilitychange')));assert.equal(container.querySelector('.bt-drop').style.animationPlayState,'running');
 await act(async()=>root.render(createElement(Botanical,{faith,data:{...base,weddingDate:'21 November 2029',countdownAt:'2029-11-21T16:30:00+05:30'}})));assert.equal(container.querySelector('.bt-reveal-button').getAttribute('aria-expanded'),'false');
 await act(async()=>root.unmount());assert.equal(document.querySelector('[data-persistent-rain]'),null);assert.equal(document.getElementById('fallback').hidden,false);assert.equal(document.getElementById('native-rsvp').parentElement,document.querySelector('.invitation-page'));assert.equal(document.body.style.overflow,'');
}
const root=createRoot(document.getElementById('app'));await act(async()=>root.render(createElement(Botanical,{faith:'muslim',data:{...base,embedded:true}})));assert.equal(document.querySelector('[data-persistent-rain]'),null);assert.equal(document.querySelector('dialog').open,false);await act(async()=>root.unmount());dom.window.close();
console.log('Three botanical templates: envelopes, date reveal/reset, full-page rain placement, pause/resume, background-tab pause, embedded containment, native RSVP restoration and unmount cleanup passed.');
