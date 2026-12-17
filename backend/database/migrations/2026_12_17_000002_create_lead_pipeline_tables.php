<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('lead_stages')) {
            Schema::create('lead_stages', function (Blueprint $table): void {
                $table->id();
                $table->string('name', 100);
                $table->string('slug', 64)->unique();
                $table->string('color', 20)->default('#3B82F6');
                $table->unsignedInteger('sort_order')->default(0);
                $table->boolean('is_won')->default(false);
                $table->boolean('is_lost')->default(false);
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('leads')) {
            Schema::create('leads', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('branch_id')->nullable()->constrained('branches')->nullOnDelete();
                $table->foreignId('contact_id')->nullable()->constrained('contacts')->nullOnDelete();
                $table->string('title', 200);
                $table->string('contact_name', 150)->nullable();
                $table->string('phone', 30)->nullable();
                $table->string('email', 255)->nullable();
                $table->string('source', 32)->default('manual');
                $table->foreignId('stage_id')->constrained('lead_stages')->restrictOnDelete();
                $table->foreignId('assigned_user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->decimal('value_amount', 14, 2)->default(0);
                $table->string('currency', 3)->default('IRT');
                $table->string('status', 16)->default('open'); // open, won, lost
                $table->string('priority', 16)->default('medium'); // low, medium, high, urgent
                $table->timestamp('next_follow_up_at')->nullable();
                $table->timestamp('last_activity_at')->nullable();
                $table->text('notes')->nullable();
                $table->foreignId('converted_contact_id')->nullable()->constrained('contacts')->nullOnDelete();
                $table->timestamp('converted_at')->nullable();
                $table->string('lost_reason', 255)->nullable();
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();

                $table->index(['stage_id', 'status']);
                $table->index('assigned_user_id');
                $table->index('phone');
                $table->index('next_follow_up_at');
            });
        }

        if (! Schema::hasTable('lead_activities')) {
            Schema::create('lead_activities', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('lead_id')->constrained('leads')->cascadeOnDelete();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('type', 32)->default('note'); // note, call, sms, meeting, task, stage_change, conversion, system
                $table->string('title', 200)->nullable();
                $table->text('description')->nullable();
                $table->json('metadata')->nullable();
                $table->timestamps();

                $table->index(['lead_id', 'created_at']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('lead_activities');
        Schema::dropIfExists('leads');
        Schema::dropIfExists('lead_stages');
    }
};
