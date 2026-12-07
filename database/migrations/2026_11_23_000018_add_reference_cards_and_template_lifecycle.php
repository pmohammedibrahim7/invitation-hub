<?php

use App\Modules\Cards\CardCatalog;
use App\Modules\Identity\PermissionCatalog;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        foreach(['templates','card_designs'] as $name)Schema::table($name,fn(Blueprint $table)=>$table->timestamp('deleted_at')->nullable()->index());
        PermissionCatalog::install();
        CardCatalog::install();
    }
    public function down(): void
    {
        // Keep design rows and all saved invitation dependencies.
        foreach(['templates','card_designs'] as $name)Schema::table($name,fn(Blueprint $table)=>$table->dropColumn('deleted_at'));
    }
};
