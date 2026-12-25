<?php

use App\Modules\Catalog\Infrastructure\Template;
use App\Modules\Catalog\Infrastructure\TemplateVersion;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        Template::query()->whereNull('deleted_at')->orderBy('id')->chunkById(100, function ($templates): void {
            foreach ($templates as $template) {
                $amount = \App\Modules\Catalog\Price::amount(preg_replace('/^From\s+/i', '', trim($template->price_text ?? '')));
                if ($amount === null || $amount < 599) {
                    DB::table('templates')->where('id', $template->id)->update(['price_text' => '599']);
                    if ($template->list_price !== null && $template->list_price <= 599) {
                        DB::table('templates')->where('id', $template->id)->update(['list_price' => null]);
                    }
                }
            }
        });

        // Update only the Emerald Courtyard demo sample, never invitation-specific data.
        TemplateVersion::query()->where('renderer_key', 'emerald-courtyard-v1')->each(function (TemplateVersion $version): void {
            $defaults = $version->defaults ?? [];
            $sections = $defaults['demo']['sections'] ?? [];
            foreach ($sections as &$section) {
                if (($section['type'] ?? null) === 'best_compliments') {
                    $section['payload']['names'] = ['Aariz Rahman', 'Zoya Siddiqui', 'Rayyan Khan', 'Mariam Farooq'];
                }
            }
            unset($section);
            $defaults['demo']['sections'] = $sections;
            $version->defaults = $defaults;
            $version->save();
        });
    }

    public function down(): void
    {
        // Keep current prices and sample copy when rolling back; prior custom values cannot be inferred.
    }
};
