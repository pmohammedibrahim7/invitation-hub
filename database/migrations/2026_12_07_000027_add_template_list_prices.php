<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('templates', fn (Blueprint $table) => $table->unsignedInteger('list_price')->nullable());

        DB::table('templates')->whereNull('deleted_at')
            ->whereIn('slug', ['palace-muslim', 'moonlit-pavilion', 'palace-hindu'])
            ->update(['price_text' => '449']);
    }

    public function down(): void
    {
        Schema::table('templates', fn (Blueprint $table) => $table->dropColumn('list_price'));
    }
};
