import {build} from 'esbuild';
import {mkdir,readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

const outfile=path.resolve('storage/app/christian-preview/privacy-client-check.mjs');
await mkdir(path.dirname(outfile),{recursive:true});
await build({stdin:{contents:`export {default as Frame} from './resources/js/privacy/ExternalFrame';export {PrivacyControls} from './resources/js/privacy/PrivacyControls';export * from './resources/js/privacy/preferences';`,resolveDir:process.cwd(),loader:'tsx'},outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',loader:{'.css':'empty'},logLevel:'silent'});
const calls=[];
globalThis.fetch=async(url,options={})=>{
 calls.push({url,options});let data;
 if(url==='/api/v1/csrf-token')data={token:'test-csrf'};
 else if(url==='/api/v1/privacy/preferences')data=options.method==='PUT'?{...JSON.parse(options.body),decided:true}:{decided:false,analytics:false,external_content:false,version:'test-version'};
 else if(url==='/api/v1/privacy/visit')return new Response(null,{status:204});
 else throw new Error('Unexpected network request '+url);
 return new Response(JSON.stringify({data}),{headers:{'content-type':'application/json'}});
};
const app=await import(pathToFileURL(outfile).href);
await app.initializePrivacy();
const frame=()=>renderToStaticMarkup(createElement(app.Frame,{title:'Wedding map',src:'https://maps.google.com/maps?q=Place&output=embed'}));
assert.ok(!frame().includes('<iframe'));
assert.ok(frame().includes('Choose external content settings'));
const choices=renderToStaticMarkup(createElement(app.PrivacyControls));
assert.ok(choices.includes('Accept necessary'));assert.ok(choices.includes('Choose options'));
app.trackPublicPage('home','/');await new Promise(setImmediate);
assert.equal(calls.filter(c=>c.url.endsWith('/visit')).length,0);
await app.savePreferences(true,true,true);await new Promise(setImmediate);
assert.ok(frame().includes('<iframe'));assert.ok(frame().includes('https://maps.google.com'));
assert.equal(calls.filter(c=>c.url.endsWith('/visit')).length,1);
await app.savePreferences(false,false,false);
assert.ok(!frame().includes('<iframe'));
for(const call of calls.filter(c=>c.options.method)){
 assert.equal(call.options.headers['X-CSRF-TOKEN'],'test-csrf');
 assert.equal(call.options.credentials,'same-origin');
}
const legacy=await readFile('resources/js/invitations/templates/fs-garden-v1/layout.html','utf8');
assert.ok(!/<iframe\b[^>]*\ssrc=/.test(legacy));assert.ok(legacy.includes('data-external-src='));
console.log('Privacy client verified: no analytics or external frames before consent; opt-in, CSRF, same-origin requests, withdrawal and inactive legacy iframe URLs.');
