<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('invitations', function (Blueprint $table): void {
            $table->foreignId('lead_id')->nullable()->constrained('leads')->nullOnDelete();
            $table->index('lead_id');
        });

        DB::table('leads')->whereNotNull('converted_invitation_id')->orderBy('id')->chunkById(100, function ($leads): void {
            foreach ($leads as $lead) {
                DB::table('invitations')->where('id', $lead->converted_invitation_id)->whereNull('lead_id')->update(['lead_id' => $lead->id]);
            }
        });
    }

    public function down(): void
    {
        Schema::table('invitations', function (Blueprint $table): void {
            $table->dropIndex(['lead_id']);
            $table->dropConstrainedForeignId('lead_id');
        });
    }
};
