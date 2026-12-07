<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('testimonials', function(Blueprint $table): void {
            $table->id();
            $table->string('name',160);
            $table->string('subtitle',160)->nullable();
            $table->text('quote');
            $table->unsignedTinyInteger('stars');
            $table->boolean('published')->default(false);
            $table->unsignedInteger('display_order')->default(0);
            $table->timestamps();
            $table->softDeletes();
            $table->index(['published','display_order']);
        });
    }
    public function down(): void { Schema::dropIfExists('testimonials'); }
};
