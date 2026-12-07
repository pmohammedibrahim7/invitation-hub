import fs from 'node:fs';
const manifest = JSON.parse(fs.readFileSync(new URL('../public/build/manifest.json', import.meta.url), 'utf8'));
const registry = JSON.parse(fs.readFileSync(new URL('../resources/js/invitations/templates/registry.json', import.meta.url), 'utf8'));
const eager = new Set();
function visit(key) {
    if (eager.has(key)) return;
    eager.add(key);
    for (const dependency of manifest[key]?.imports ?? []) visit(dependency);
}
for (const [key, entry] of Object.entries(manifest)) if (entry.isEntry) visit(key);
for (const key of Object.keys(registry)) {
    const path = `resources/js/invitations/templates/${key}.tsx`;
    if (!manifest[path]?.isDynamicEntry || eager.has(path)) throw new Error(`${key} must remain a lazy template entry.`);
    console.log(`${key}: separate lazy renderer verified`);
}
