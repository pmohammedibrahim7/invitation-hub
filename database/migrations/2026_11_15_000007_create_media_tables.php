<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('media_assets', function (Blueprint $table): void {
            $table->id();
            $table->char('public_id', 32)->unique();
            $table->string('label', 160);
            $table->string('kind', 12);
            $table->string('source_mime', 100);
            $table->string('status', 16)->default('pending');
            $table->json('variants')->nullable();
            $table->timestamps();
            $table->index(['status', 'updated_at', 'id']);
            $table->index(['kind', 'status', 'id']);
        });

        foreach (['invitation' => 'invitations', 'template' => 'templates'] as $scope => $owner) {
            Schema::create($scope.'_media', function (Blueprint $table) use ($scope, $owner): void {
                $table->foreignId($scope.'_id')->constrained($owner)->cascadeOnDelete();
                $table->foreignId('media_asset_id')->constrained()->noActionOnDelete();
                $table->string('slot', 16);
                $table->unsignedInteger('position');
                $table->primary([$scope.'_id', 'slot', 'media_asset_id']);
                $table->unique([$scope.'_id', 'slot', 'position']);
                $table->index('media_asset_id');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('template_media');
        Schema::dropIfExists('invitation_media');
        Schema::dropIfExists('media_assets');
    }
};
