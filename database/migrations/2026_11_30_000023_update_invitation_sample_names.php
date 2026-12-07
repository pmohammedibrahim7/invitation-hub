<?php

use App\Modules\Catalog\Infrastructure\TemplateVersion;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        $names = [
            'sujjad-v1' => ['Ayaan Rahman', 'Mariam Noor'],
            'fs-garden-v1' => ['Hamza Kareem', 'Safa Naaz'],
            'fouzan-v1' => ['Rayyan Ahmed', 'Hiba Farah'],
            'fouzan-jasmine-v1' => ['Ilyas Malik', 'Yasmin Ali'],
            'nabeel-v1' => ['Kamil Hasan', 'Alina Fathima'],
        ];

        foreach (TemplateVersion::query()->whereIn('renderer_key', array_keys($names))->get() as $version) {
            $defaults = $version->defaults;
            [$groom, $bride] = $names[$version->renderer_key];
            $defaults['demo']['groom'] = $groom;
            $defaults['demo']['bride'] = $bride;

            foreach ($defaults['demo']['sections'] ?? [] as $index => $section) {
                if ($section['type'] !== 'custom') {
                    continue;
                }
                $displayName = match ($section['payload']['title'] ?? '') {
                    'Groom display name' => $groom,
                    'Bride display name' => $bride,
                    default => null,
                };
                if ($displayName !== null) {
                    $defaults['demo']['sections'][$index]['payload']['content'] = $displayName;
                }
            }

            $version->update(['defaults' => $defaults]);
        }
    }

    public function down(): void
    {
        // Keep the current sample names on rollback.
    }
};
