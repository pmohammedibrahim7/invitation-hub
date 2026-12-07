import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { existsSync, readFileSync } from 'node:fs';

const templatePath = new URL('./resources/js/invitations/templates/', import.meta.url);
const registry = JSON.parse(readFileSync(new URL('registry.json', templatePath), 'utf8'));

for (const key of Object.keys(registry)) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*-v[1-9][0-9]*$/.test(key) || !existsSync(new URL(`${key}.tsx`, templatePath))) {
        throw new Error(`Registry entry ${key} requires a versioned React renderer.`);
    }
}

export default defineConfig({
    build: { sourcemap: false },
    plugins: [
        laravel({ input: [
            'resources/js/validation/forms.ts',
            'resources/js/admin/main.tsx',
            'resources/js/admin/admin.css',
            'resources/js/invitations/main.tsx',
            'resources/css/marketing.css',
            'resources/js/marketing/preview.tsx',
            'resources/js/public/main.tsx',
        ], refresh: true }),
        react(),
    ],
});
