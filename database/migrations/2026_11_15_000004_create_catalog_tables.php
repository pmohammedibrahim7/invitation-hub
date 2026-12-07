<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table): void {
            $table->id();
            $table->string('slug', 120)->unique();
            $table->string('name', 160);
            $table->timestamps();
        });

        Schema::create('templates', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('category_id')->constrained()->noActionOnDelete();
            $table->string('slug', 120)->unique();
            $table->string('name', 160);
            $table->boolean('active')->default(false);
            $table->unsignedInteger('featured_order')->nullable();
            $table->timestamps();
            $table->index(['category_id', 'active', 'id']);
            $table->index(['active', 'featured_order', 'id']);
        });

        Schema::create('template_versions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('template_id')->constrained()->noActionOnDelete();
            $table->unsignedInteger('version');
            $table->string('renderer_key', 120)->unique();
            $table->unsignedInteger('schema_version');
            $table->json('defaults');
            $table->timestamp('published_at');
            $table->unique(['template_id', 'version']);
        });

        Schema::table('leads', function (Blueprint $table): void {
            $table->foreignId('template_id')->nullable()->constrained()->noActionOnDelete();
            $table->index('template_id');
        });
    }

    public function down(): void
    {
        Schema::table('leads', function (Blueprint $table): void {
            $table->dropIndex(['template_id']);
            $table->dropConstrainedForeignId('template_id');
        });
        Schema::dropIfExists('template_versions');
        Schema::dropIfExists('templates');
        Schema::dropIfExists('categories');
    }
};
