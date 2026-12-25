<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        DB::table('templates')->whereNull('deleted_at')->whereIn('slug', [
            'palace-muslim', 'palace-hindu', 'moonlit-pavilion', 'moonlit-courtyard',
            'lantern-courtyard', 'magnolia-conservatory', 'sunrise-courtyard',
        ])->update(['price_text' => '999', 'list_price' => 1999]);
    }

    public function down(): void
    {
        // Historical admin-set prices cannot be inferred during rollback.
    }
};
