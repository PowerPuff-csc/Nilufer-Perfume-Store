<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('payment_method')->default('cash_on_delivery')->after('payment_status');
            $table->string('promo_code')->nullable()->after('discount_total');
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->string('gateway')->nullable()->after('method');
        });

        Schema::create('promo_codes', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('type');
            $table->decimal('amount', 15, 4);
            $table->decimal('min_subtotal', 15, 4)->default(0);
            $table->unsignedInteger('max_uses')->nullable();
            $table->unsignedInteger('used_count')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->timestamps();
        });

        Schema::table('scent_quiz_submissions', function (Blueprint $table) {
            $table->string('status')->default('new')->after('email');
            $table->string('recommendation_slug')->nullable()->after('status');
        });
    }

    public function down(): void
    {
        Schema::table('scent_quiz_submissions', function (Blueprint $table) {
            $table->dropColumn(['status', 'recommendation_slug']);
        });

        Schema::dropIfExists('promo_codes');

        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn('gateway');
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['payment_method', 'promo_code']);
        });
    }
};
