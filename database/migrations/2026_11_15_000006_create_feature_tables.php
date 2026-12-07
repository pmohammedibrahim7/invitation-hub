<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('features', function (Blueprint $table): void {
            $table->id();
            $table->string('key', 100)->unique();
            $table->string('name', 160);
            $table->boolean('enabled')->default(true);
        });

        foreach (['template' => 'templates', 'invitation' => 'invitations'] as $scope => $owner) {
            Schema::create($scope.'_features', function (Blueprint $table) use ($scope, $owner): void {
                $table->foreignId($scope.'_id')->constrained($owner)->cascadeOnDelete();
                $table->foreignId('feature_id')->constrained()->cascadeOnDelete();
                $table->boolean('enabled');
                $table->primary([$scope.'_id', 'feature_id']);
                $table->index('feature_id');
            });
        }

        $features = [
            'bismillah' => 'Bismillah',
            'invitation_message' => 'Invitation message',
            'parents' => 'Parents section',
            'dua_1' => 'Dua 1',
            'dua_2' => 'Dua 2',
            'countdown' => 'Countdown',
            'gallery' => 'Gallery',
            'music' => 'Music',
            'video' => 'Video',
            'rsvp' => 'RSVP',
            'google_maps' => 'Google Maps',
            'family_members' => 'Family members',
            'best_compliments' => 'Best compliments',
            'custom_sections' => 'Custom sections',
        ];

        foreach ($features as $key => $name) {
            DB::table('features')->insert(['key' => $key, 'name' => $name, 'enabled' => true]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('invitation_features');
        Schema::dropIfExists('template_features');
        Schema::dropIfExists('features');
    }
};
