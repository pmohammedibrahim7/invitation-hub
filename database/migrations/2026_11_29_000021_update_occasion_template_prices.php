<?php

use App\Modules\Catalog\Infrastructure\Template;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $prices = ['Engagement' => '349', 'Wedding' => '399'];

        Template::query()->whereNull('deleted_at')->with('latestVersion')->chunkById(100, function ($templates) use ($prices) {
            $byOccasion = $templates->groupBy(fn (Template $template) => $template->latestVersion?->occasion() ?? '');

            foreach ($prices as $occasion => $price) {
                $ids = $byOccasion->get($occasion, collect())->pluck('id')->all();
                if ($ids !== []) {
                    DB::table('templates')->whereIn('id', $ids)->update(['price_text' => $price]);
                }
            }
        });
    }

    public function down(): void
    {
        // Preserve prices entered in the catalog after the migration.
    }
};

