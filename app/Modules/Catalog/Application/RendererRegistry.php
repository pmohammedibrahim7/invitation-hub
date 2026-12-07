<?php

namespace App\Modules\Catalog\Application;

final class RendererRegistry
{
    public function entries(): array
    {
        return json_decode(file_get_contents(resource_path('js/invitations/templates/registry.json')), true, 512, JSON_THROW_ON_ERROR);
    }

    public function builtRenderers(): array
    {
        $path = public_path('build/manifest.json');
        $manifest = is_file($path) ? json_decode(file_get_contents($path), true, 512, JSON_THROW_ON_ERROR) : [];
        $renderers = [];
        foreach (array_keys($this->entries()) as $key) {
            $asset = $manifest["resources/js/invitations/templates/{$key}.tsx"]['file'] ?? null;
            if ($asset !== null && is_file(public_path("build/{$asset}"))) {
                $renderers[] = $key;
            }
        }

        return $renderers;
    }

    public function stylesFor(string $key): array
    {
        if (! isset($this->entries()[$key])) { return []; }
        $path = public_path('build/manifest.json');
        if (! is_file($path)) { return []; }
        $manifest = json_decode(file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
        $seen = [];
        $styles = [];
        $visit = function (string $entry) use (&$visit, &$seen, &$styles, $manifest): void {
            if (isset($seen[$entry])) { return; }
            $seen[$entry] = true;
            foreach ($manifest[$entry]['imports'] ?? [] as $dependency) { $visit($dependency); }
            foreach ($manifest[$entry]['css'] ?? [] as $css) {
                if (str_starts_with($css, 'assets/') && ! str_contains($css, '..') && is_file(public_path('build/'.$css))) {
                    $styles[$css] = $css;
                }
            }
        };
        $visit('resources/js/invitations/templates/'.$key.'.tsx');
        return array_values($styles);
    }
}
