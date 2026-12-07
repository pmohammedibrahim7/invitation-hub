<?php

use App\Modules\Cards\CardCatalog;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('features')->insertOrIgnore(['key'=>'card_invitations', 'name'=>'Card invitations (entire application)', 'enabled'=>true]);
        foreach (CardCatalog::entries() as $key=>$entry) {
            DB::table('card_designs')->where('renderer_key', $key)->update(['price_text'=>CardCatalog::defaultPrice($entry)]);
        }
    }

    public function down(): void
    {
        // Preserve card data and administrator prices when rolling back.
        DB::table('features')->where('key', 'card_invitations')->delete();
    }
};
