<?php

namespace App\Modules\Invitations\Domain;

final class InvitationPlaceholders
{
    public const PRAYER = 'Here you can add a hymn or mantra of your choice.';
    public const CHRISTIAN_VERSE = 'Here you can add a Bible verse of your choice.';

    public static function christianVerse(array $section): array
    {
        if ($section['type'] === 'scripture' && ($section['payload']['verse'] ?? null) === 'Here you can add a hymn or Bible verse of your choice.') {
            $section['payload']['verse'] = self::CHRISTIAN_VERSE;
        }
        return $section;
    }

    public static function sections(array $sections): array
    {
        return array_map(function (array $section): array {
            if ($section['type'] === 'hero' && filled($section['payload']['invocation'] ?? null)) {
                $section['payload']['invocation'] = self::PRAYER;
            }
            return self::christianVerse($section);
        }, SectionCatalog::withoutGallery($sections));
    }
}
