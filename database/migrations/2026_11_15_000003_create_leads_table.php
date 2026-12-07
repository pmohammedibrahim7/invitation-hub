<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('leads', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 160);
            $table->string('mobile', 24)->nullable();
            $table->string('whatsapp', 24)->nullable();
            $table->string('email', 254)->nullable();
            $table->date('wedding_date')->nullable();
            $table->string('interested_template', 160)->nullable();
            $table->text('message')->nullable();
            $table->string('status', 16)->default('new');
            $table->unsignedInteger('revision')->default(1);
            $table->timestamps();
            $table->index(['created_at', 'id']);
            $table->index(['status', 'created_at', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('leads');
    }
};
