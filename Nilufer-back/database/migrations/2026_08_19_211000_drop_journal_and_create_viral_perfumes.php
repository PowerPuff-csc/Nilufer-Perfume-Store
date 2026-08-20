<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('journal_post_translations');
        Schema::dropIfExists('journal_posts');

        Schema::create('viral_perfumes', function (Blueprint $table) {
            $table->id();
            $table->ulid('public_id')->unique();
            $table->string('slug')->unique();
            $table->string('brand');
            $table->string('name');
            $table->string('gender', 20)->index();
            $table->string('fragrance_family')->nullable()->index();
            $table->json('top_notes')->nullable();
            $table->json('heart_notes')->nullable();
            $table->json('base_notes')->nullable();
            $table->text('description')->nullable();
            $table->string('image')->nullable();
            $table->boolean('trending')->default(false)->index();
            $table->boolean('featured')->default(false)->index();
            $table->boolean('available')->default(true)->index();
            $table->string('source', 32)->default('third-party');
            $table->string('inspired_by')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('viral_perfumes');
    }
};
