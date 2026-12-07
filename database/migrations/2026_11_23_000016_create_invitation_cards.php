<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::create('catalog_formats',function(Blueprint $t){$t->id();$t->string('key',80)->unique();$t->string('name',160);$t->string('kind',20);$t->boolean('active')->default(true);$t->timestamps();});
        Schema::create('card_designs',function(Blueprint $t){$t->id();$t->foreignId('format_id')->constrained('catalog_formats');$t->foreignId('category_id')->constrained('categories');$t->string('renderer_key',100)->unique();$t->string('slug',120)->unique();$t->string('name',160);$t->string('price_text',80)->nullable();$t->boolean('active')->default(true);$t->timestamps();});
        Schema::create('card_documents',function(Blueprint $t){$t->id();$t->foreignId('design_id')->constrained('card_designs');$t->foreignId('created_by')->constrained('users');$t->string('renderer_key',100);$t->string('name',160);$t->unsignedInteger('revision')->default(1);$t->json('content');$t->date('final_event_date');$t->string('timezone',64);$t->timestamp('expires_at')->index();$t->boolean('retention_hold')->default(false);$t->string('retention_hold_reason',1600)->nullable();$t->timestamps();});
        Schema::create('card_media',function(Blueprint $t){$t->foreignId('card_document_id')->constrained('card_documents')->cascadeOnDelete();$t->foreignId('media_asset_id')->constrained('media_assets');$t->unique(['card_document_id','media_asset_id']);});
        Schema::table('leads',fn(Blueprint $t)=>$t->foreignId('card_design_id')->nullable()->constrained('card_designs')->nullOnDelete());
        \App\Modules\Cards\CardCatalog::install();
        \App\Modules\Identity\PermissionCatalog::install();
    }
    public function down(): void {Schema::table('leads',fn(Blueprint $t)=>$t->dropConstrainedForeignId('card_design_id'));Schema::dropIfExists('card_media');Schema::dropIfExists('card_documents');Schema::dropIfExists('card_designs');Schema::dropIfExists('catalog_formats');}
};
