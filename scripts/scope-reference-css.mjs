import fs from 'node:fs';import postcss from 'postcss';
function scope(source,key){const root=postcss.parse(source);root.walkAtRules('import',r=>r.remove());
 const names=new Map();root.walkAtRules(r=>{if(/keyframes$/.test(r.name)){const original=r.params.trim();names.set(original,key+'-'+original);r.params=key+'-'+original;}});
 root.walkDecls(d=>{if(/^(?:-webkit-)?animation(?:-name)?$/.test(d.prop))for(const[before,after]of names)d.value=d.value.replace(new RegExp('(?<![\\w-])'+before+'(?![\\w-])','g'),after);});
 root.walkRules(rule=>{let parent=rule.parent;while(parent){if(parent.type==='atrule'&&/keyframes/.test(parent.name))return;parent=parent.parent;}rule.selectors=rule.selectors.map(s=>/^(?:\:root|\:host|html|body|\[data-bs-theme)/.test(s)?s.replace(/^(?:\:root|\:host|html|body)/,`.${key}`).replace(/^(\[data-bs-theme)/,`.${key}$1`):`.${key} ${s}`);});return root.toString();}
for(const key of['sujjad-v1','nabeel-v1','tashiq-v1']){const dir=`resources/js/invitations/templates/${key}/`;fs.writeFileSync(dir+'scoped.css',scope(fs.readFileSync(dir+'source.css','utf8'),key));}
