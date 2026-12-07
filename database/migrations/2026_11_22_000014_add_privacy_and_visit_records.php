<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('privacy_consents', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->string('notice_version', 32);
            $table->boolean('analytics')->default(false);
            $table->boolean('external_content')->default(false);
            $table->timestamp('expires_at')->index();
            $table->timestamps();
        });
        Schema::create('privacy_consent_events', function (Blueprint $table): void {
            $table->id(); $table->uuid('receipt_id')->index(); $table->string('notice_version',32);
            $table->boolean('analytics'); $table->boolean('external_content'); $table->timestamp('created_at')->index();
        });
        Schema::create('privacy_media_purges', function (Blueprint $table): void {
            $table->id(); $table->unsignedBigInteger('media_asset_id')->unique(); $table->timestamp('created_at');
        });
        Schema::create('visitor_days', function (Blueprint $table): void {
            $table->id();
            $table->date('day');
            $table->string('visitor_hash', 64);
            $table->unique(['day', 'visitor_hash']);
        });
        Schema::create('visit_totals', function (Blueprint $table): void {
            $table->id();
            $table->date('day');
            $table->string('page', 24);
            $table->unsignedBigInteger('views')->default(0);
            $table->unique(['day', 'page']);
        });
        Schema::create('privacy_requests', function (Blueprint $table): void {
            $table->id();
            $table->uuid('reference')->unique();
            $table->string('type', 24);
            $table->string('status', 24)->default('open')->index();
            $table->text('details'); // Encrypted at rest by the application.
            $table->timestamps();
        });
        foreach (['leads', 'rsvp_responses'] as $name) {
            Schema::table($name, function (Blueprint $table): void {
                $table->string('privacy_notice_version', 32)->nullable();
                $table->timestamp('privacy_consented_at')->nullable();
            });
        }
    }

    public function down(): void
    {
        foreach (['leads', 'rsvp_responses'] as $name) Schema::table($name, fn (Blueprint $table) => $table->dropColumn(['privacy_notice_version','privacy_consented_at']));
        foreach (['privacy_media_purges','privacy_consent_events','privacy_requests','visit_totals','visitor_days','privacy_consents'] as $name) Schema::dropIfExists($name);
    }
};
