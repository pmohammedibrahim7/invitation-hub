import ts from 'typescript';
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import assert from 'node:assert/strict';

// Render the real component without a browser; network writes are not invoked during SSR.
const source=readFileSync('resources/js/admin/PrayerHeadings.tsx','utf8').replace("import {write,errorMessage} from './api';","const write=async()=>{throw new Error('No network in render check')};const errorMessage=String;");
const output=ts.transpileModule(source,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const path='storage/app/christian-preview/prayer-headings-render-check.mjs';
writeFileSync(path,output);
try{
 const {default:PrayerHeadings}=await import(pathToFileURL(process.cwd()+'/'+path).href);
 const sections=[{id:'a',type:'dua_1',version:1,payload:{title:'Our prayer for tomorrow',arabic:'Prayer'}},{id:'b',type:'dua_2',version:1,show_name:false,payload:{title:'',meaning:'Blessing'}}];
 const html=renderToStaticMarkup(createElement(PrayerHeadings,{id:1,revision:1,sections,onSaved(){}}));
 assert(html.includes('value="Our prayer for tomorrow"'));
 assert(html.includes('First Dua heading'));assert(html.includes('Second Dua heading'));assert(html.includes('Save prayer headings'));
 assert.equal((html.match(/checked=""/g)||[]).length,1);
 sections[0].payload.title='<img src=x onerror=alert(1)>';
 const escaped=renderToStaticMarkup(createElement(PrayerHeadings,{id:1,revision:1,sections,onSaved(){}}));
 assert(!escaped.includes('<img src=x'));assert(escaped.includes('&lt;img'));
 assert.equal(renderToStaticMarkup(createElement(PrayerHeadings,{id:1,revision:1,sections:[],onSaved(){}})),'');
 console.log('Prayer heading controls: saved names, blank headings, hidden titles and HTML escaping verified.');
}finally{unlinkSync(path)}
