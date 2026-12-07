// Rebuild only the CSS isolation from each frozen reference stylesheet.
import fs from 'node:fs';
import postcss from 'postcss';
for (const key of ['engagement-rings-v1','nikah-storybook-v1']) {
 const dir=new URL(`../resources/js/invitations/templates/${key}/`,import.meta.url);
 const root=postcss.parse(fs.readFileSync(new URL('source.css',dir),'utf8'));
 root.walkAtRules('import',rule=>rule.remove());
 root.walkRules(rule=>{
  let p=rule.parent;while(p){if(p.type==='atrule'&&/keyframes/.test(p.name))return;p=p.parent;}
  rule.selectors=rule.selectors.map(selector=>{
   if(/^(?:\:root|html|body|\.js|\.shot)/.test(selector))return selector.replace(/^(?:\:root|html|body)/,`.${key}`).replace(/^(\.js|\.shot)/,`.${key}$1`);
   return `.${key} ${selector}`;
  });
 });
 fs.writeFileSync(new URL('scoped.css',dir),root.toString());
}
