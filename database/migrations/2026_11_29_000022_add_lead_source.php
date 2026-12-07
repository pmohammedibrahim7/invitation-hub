<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('leads', function (Blueprint $table): void {
            $table->string('source', 24)->nullable();
            $table->string('source_details', 160)->nullable();
        });

        DB::table('leads')->whereNotNull('privacy_consented_at')->update(['source' => 'website']);
    }

    public function down(): void
    {
        Schema::table('leads', fn (Blueprint $table) => $table->dropColumn(['source', 'source_details']));
    }
};
