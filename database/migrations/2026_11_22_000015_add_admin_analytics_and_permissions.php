<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('interaction_totals',function(Blueprint $t):void{
            $t->id();$t->date('day');$t->string('event',32);$t->unsignedBigInteger('template_id')->default(0);$t->unsignedBigInteger('total')->default(0);$t->unique(['day','event','template_id']);
        });
        Schema::create('admin_audit_events',function(Blueprint $t):void{
            $t->id();$t->unsignedBigInteger('actor_id')->nullable();$t->string('action',180);$t->string('method',10);$t->unsignedSmallInteger('status');$t->json('changed_fields');$t->timestamp('created_at')->index();
        });
        \App\Modules\Identity\PermissionCatalog::install();
    }
    public function down(): void
    {
        Schema::dropIfExists('interaction_totals');Schema::dropIfExists('admin_audit_events');
        // Permission keys/assignments are retained to avoid destructive access changes on rollback.
    }
};
