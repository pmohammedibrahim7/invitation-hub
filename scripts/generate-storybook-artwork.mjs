// Reproducible, original SVG catalog covers; no downloaded reference assets.
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import ts from 'typescript';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

const root=path.resolve(import.meta.dirname,'..');
const source=await fs.readFile(path.join(root,'resources/js/invitations/templates/storybook-shared-v1/Artwork.tsx'),'utf8');
const temp=path.join(root,'storage/app/christian-preview/storybook-artwork.mjs');
await fs.writeFile(temp,ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText);
const {Scene,FacelessCouple}=await import(pathToFileURL(temp).href);
const items=[
 ['christian-heirloom-v1','Gilded Heirloom','heirloom','#fcf9f1','#eee7d9','#665235','#aa8b55',false],
 ['christian-swan-v1','Swan & Silk','swan','#fcfcfa','#e9ebe7','#293238','#969d9b',false],
 ['muslim-pearl-v1','Pearl of the Crescent','pearl','#fbf8f4','#eee3db','#4e3c41','#aa8a75',true],
 ['arabic-andalus-v1','Layali Andalus','andalus','#fbf8f0','#ede4d8','#29292b','#985148',true],
 ['arabic-qamar-v1','Qamar & Copper','qamar','#17191d','#24262b','#f2eee6','#b9aa90',true],
];
for(const [key,name,design,paper,soft,ink,gold,muslim] of items){
 const scene=renderToStaticMarkup(React.createElement(Scene,{design})).replace('<svg','<svg x="0" y="0" width="800" height="620"');
 const couple=renderToStaticMarkup(React.createElement(FacelessCouple,{muslim}));
 const escape=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;');
 const swanImage=design==='swan'?`<image x="0" y="300" width="800" height="650" preserveAspectRatio="xMidYMax meet" href="data:image/webp;base64,${(await fs.readFile(path.join(root,'public/images/templates/storybook-shared-v1/swan-lake-v2.webp'))).toString('base64')}"/>`:'';
 const art=design==='swan'?swanImage:scene;
 const titleY=design==='swan'?220:design==='qamar'?700:660;
 const frame=design==='swan'||design==='qamar'?'':`<rect x="25" y="25" width="750" height="1050" fill="none" stroke="${gold}" stroke-opacity=".4"/>`;
 const portrait=design==='swan'?`<svg x="620" y="970" width="90" height="105" viewBox="0 0 420 450">${couple}</svg>`:`<svg x="255" y="770" width="240" height="265" viewBox="0 0 420 450">${couple}</svg>`;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1100" style="--sb-paper:${paper};--sb-soft:${soft};--sb-ink:${ink};--sb-gold:${gold};color:${gold}"><rect width="800" height="1100" fill="${paper}"/>${frame}${art}<text x="400" y="${titleY}" text-anchor="middle" font-family="Georgia,serif" font-size="${design==='swan'?78:50}" font-style="italic" fill="${ink}">${escape(name)}</text><text x="400" y="${titleY+48}" text-anchor="middle" font-family="Georgia,serif" font-size="14" letter-spacing="5" fill="${ink}">A WEDDING INVITATION</text>${portrait}</svg>`;
 await fs.writeFile(path.join(root,`public/images/templates/${key}.svg`),svg);
 console.log(`${key}: original faceless artwork generated`);
}
