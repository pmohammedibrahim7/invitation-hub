<?php

namespace App\Modules\Cards;

use Illuminate\Support\Facades\DB;

final class CardAvailability
{
    public static function enabled(): bool
    {
        return (bool) DB::table('features')->where('key', 'card_invitations')->value('enabled')
            && CatalogFormat::where('kind', 'card')->where('active', true)->exists();
    }

    public static function ensureEnabled(): void
    {
        abort_unless(self::enabled(), 404);
    }
}
