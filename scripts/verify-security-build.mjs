import {readdirSync,readFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
const files=[];
function walk(dir){for(const name of readdirSync(dir)){const path=join(dir,name);if(statSync(path).isDirectory())walk(path);else files.push(path)}}
walk('public/build');
const issues=[];
for(const path of files){
 if(path.endsWith('.map'))issues.push('Public source map: '+path);
 if(!/\.(?:js|css|json)$/.test(path))continue;
 const content=readFileSync(path,'utf8');
 if(/sourceMappingURL\s*=/.test(content))issues.push('Source map reference: '+path);
 if(/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bAKIA[0-9A-Z]{16}\b|\bsk-(?:proj-)?[A-Za-z0-9_-]{40,}/.test(content))issues.push('Possible secret in public asset: '+path);
}
if(issues.length){console.error(issues.join('\n'));process.exit(1)}
console.log('Production assets: no source maps or recognizable embedded secret formats.');
