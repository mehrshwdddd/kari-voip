<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('insurances', function (Blueprint $table): void {
            $table->id();
            $table->string('name');
            $table->string('code')->unique();
            $table->decimal('coverage_percent', 5, 2)->default(0);
            $table->decimal('max_coverage_amount', 14, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('contact_insurances', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('contact_id')->constrained('contacts')->cascadeOnDelete();
            $table->foreignId('insurance_id')->constrained('insurances')->cascadeOnDelete();
            $table->string('policy_number')->nullable();
            $table->date('expires_at')->nullable();
            $table->timestamps();
            $table->unique(['contact_id', 'insurance_id']);
        });

        Schema::table('invoices', function (Blueprint $table): void {
            $table->unsignedBigInteger('insurance_id')->nullable()->index()->after('contact_id');
            $table->decimal('insurance_coverage_amount', 14, 2)->default(0)->after('paid_amount');
        });

        Schema::create('loyalty_transactions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('contact_id')->constrained('contacts')->cascadeOnDelete();
            $table->integer('points');
            $table->string('type', 16); // earn, redeem
            $table->string('reason', 255)->nullable();
            $table->string('reference_type', 64)->nullable();
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['contact_id', 'created_at']);
        });

        Schema::create('treatment_plans', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('branch_id')->nullable()->index();
            $table->foreignId('contact_id')->constrained('contacts')->cascadeOnDelete();
            $table->foreignId('doctor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('title', 200);
            $table->string('status', 24)->default('active'); // active, completed, cancelled
            $table->decimal('total_amount', 14, 2)->default(0);
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->index(['contact_id', 'status']);
        });

        Schema::create('treatment_plan_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('treatment_plan_id')->constrained('treatment_plans')->cascadeOnDelete();
            $table->unsignedBigInteger('service_id')->nullable()->index();
            $table->string('tooth_number', 16)->nullable();
            $table->string('procedure_name', 200);
            $table->string('status', 24)->default('planned'); // planned, in_progress, completed, cancelled
            $table->decimal('price', 14, 2)->default(0);
            $table->timestamps();
        });

        Schema::create('call_qa_scores', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('call_id')->constrained('calls')->cascadeOnDelete();
            $table->foreignId('scored_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('engine', 32)->default('heuristic_local');
            $table->unsignedTinyInteger('score')->default(0);
            $table->json('criteria')->nullable();
            $table->text('summary')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['call_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('call_qa_scores');
        Schema::dropIfExists('treatment_plan_items');
        Schema::dropIfExists('treatment_plans');
        Schema::dropIfExists('loyalty_transactions');
        Schema::table('invoices', function (Blueprint $table): void {
            $table->dropIndex(['insurance_id']);
            $table->dropColumn(['insurance_id', 'insurance_coverage_amount']);
        });
        Schema::dropIfExists('contact_insurances');
        Schema::dropIfExists('insurances');
    }
};
