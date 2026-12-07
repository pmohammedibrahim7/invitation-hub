import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const output=path.resolve('storage/app/christian-preview/botanical-art.mjs');
await build({entryPoints:['resources/js/invitations/templates/botanical-shared-v1/Botanical.tsx'],outfile:output,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',loader:{'.css':'empty'},plugins:[{name:'fonts',setup(b){b.onResolve({filter:/^@fontsource/},()=>({path:'font',namespace:'empty'}));b.onLoad({filter:/.*/,namespace:'empty'},()=>({contents:'',loader:'js'}))}}],logLevel:'silent'});
const {Craft}=await import(pathToFileURL(output).href);
for(const [key,faith,name,sub,ink,paper,accent] of [
 ['citrus-riad-v1','muslim','Citrus Riad','CITRUS / AMBER / WARM STONE','#774731','#f7eddb','#a76d32'],
 ['camellia-conservatory-v1','christian','Camellia Conservatory','PETAL / LINEN / GARDEN INK','#46503e','#fbf2e8','#a36465'],
 ['kesar-jharokha-v1','hindu','Kesar Jharokha','SAFFRON / WOVEN SILK / MARIGOLD','#653226','#fcecc7','#b7772b']]){
 const craft=renderToStaticMarkup(createElement(Craft,{faith})).replace('<svg ',`<svg x="90" y="260" width="420" height="475" style="color:${accent}" `);
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800"><rect width="600" height="800" fill="${paper}"/><rect x="22" y="22" width="556" height="756" fill="none" stroke="${accent}"/><rect x="30" y="30" width="540" height="740" fill="none" stroke="${accent}" opacity=".35"/><text x="300" y="93" text-anchor="middle" fill="${accent}" font-family="sans-serif" font-size="10" letter-spacing="3">${sub}</text><text x="300" y="167" text-anchor="middle" fill="${ink}" font-family="Georgia,serif" font-size="38" font-style="${faith==='christian'?'italic':'normal'}">${name}</text><text x="300" y="207" text-anchor="middle" fill="${ink}" font-family="Georgia,serif" font-size="17">A celebration in full bloom</text>${craft}<path d="M155 743h290" stroke="${accent}"/><text x="300" y="763" text-anchor="middle" fill="${ink}" font-family="sans-serif" font-size="8" letter-spacing="2">BOTANICAL ENVELOPE · A WEDDING KEEPSAKE</text></svg>`;
 await fs.writeFile('public/images/templates/'+key+'.svg',svg);
}
console.log('Created three original botanical covers.');
