<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('invitations', function (Blueprint $table): void {
            $table->id();
            $table->char('public_id', 32)->unique();
            $table->foreignId('template_version_id')->constrained()->noActionOnDelete();
            $table->foreignId('created_by')->constrained('users')->noActionOnDelete();
            $table->string('status', 16)->default('draft');
            $table->unsignedInteger('revision')->default(1);
            $table->unsignedInteger('schema_version')->default(1);
            $table->json('content');
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
            $table->index(['status', 'published_at']);
            $table->index(['created_at', 'id']);
            $table->index('template_version_id');
        });

        Schema::create('rsvp_responses', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('invitation_id')->constrained()->noActionOnDelete();
            $table->char('submission_token', 32);
            $table->string('guest_name', 160);
            $table->boolean('attending');
            $table->unsignedSmallInteger('guest_count');
            $table->text('message')->nullable();
            $table->timestamp('created_at');
            $table->unique(['invitation_id', 'submission_token']);
            $table->index(['invitation_id', 'created_at', 'id']);
        });

        Schema::table('leads', function (Blueprint $table): void {
            $table->foreignId('converted_invitation_id')->nullable()->constrained('invitations')->noActionOnDelete();
            $table->index('converted_invitation_id');
        });
    }

    public function down(): void
    {
        Schema::table('leads', function (Blueprint $table): void {
            $table->dropIndex(['converted_invitation_id']);
            $table->dropConstrainedForeignId('converted_invitation_id');
        });
        Schema::dropIfExists('rsvp_responses');
        Schema::dropIfExists('invitations');
    }
};
