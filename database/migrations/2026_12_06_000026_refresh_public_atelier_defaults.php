<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $row = DB::table('website_settings')->where('key', 'site_design');
        $raw = $row->value('value');
        if (!$raw) {
            return;
        }
        $saved = json_decode($raw, true, flags: JSON_THROW_ON_ERROR);
        $previous = [
            'hero_label' => ['The invitation atelier'],
            'hero_title' => ['Grand occasions,', 'Invitations for grand occasions,'],
            'hero_emphasis' => ['beautifully invited.'],
            'hero_description' => ['Choose a design, make it personal, and share every detail of your celebration with one link.'],
            'hero_button' => ['Explore designs'],
            'hero_art_caption' => ['Interactive sample'],
            'hero_image_palace' => ['/images/templates/palace-muslim-v1/palace.jpg'],
            'collection_title' => ['The invitation collection.', 'Signature invitation designs.'],
            'collection_label' => ['Featured themes'],
            'occasions_title' => ['Shop by occasion.', 'Collections for every tradition.'],
            'theme_paper' => ['#f8f4eb'],
            'theme_accent' => ['#782b49'],
            'theme_ink' => ['#222b24'],
            'process_title' => ['From design to guest list.'],
        ];
        foreach ($previous as $key => $values) {
            if (in_array($saved[$key] ?? null, $values, true)) {
                unset($saved[$key]);
            }
        }
        $row->where('value', $raw)->update(['value' => json_encode((object) $saved, JSON_THROW_ON_ERROR)]);
    }

    public function down(): void
    {
        // Removed default overrides inherit the defaults of the installed application version.
    }
};
