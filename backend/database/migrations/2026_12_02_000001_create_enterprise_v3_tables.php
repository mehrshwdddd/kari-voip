<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('roles')) {
            Schema::table('roles', function (Blueprint $table): void {
                if (! Schema::hasColumn('roles', 'display_name')) {
                    $table->string('display_name', 120)->nullable()->after('name');
                }
                if (! Schema::hasColumn('roles', 'description')) {
                    $table->string('description', 255)->nullable()->after('display_name');
                }
                if (! Schema::hasColumn('roles', 'is_system')) {
                    $table->boolean('is_system')->default(false)->after('description');
                }
            });
        }

        if (! Schema::hasTable('tasks')) {
            Schema::create('tasks', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('branch_id')->nullable()->constrained('branches')->nullOnDelete();
                $table->string('title', 200);
                $table->text('description')->nullable();
                $table->string('status', 24)->default('todo')->index();
                $table->string('priority', 16)->default('medium')->index();
                $table->timestamp('due_at')->nullable()->index();
                $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('contact_id')->nullable()->constrained('contacts')->nullOnDelete();
                $table->foreignId('call_id')->nullable()->constrained('calls')->nullOnDelete();
                $table->foreignId('appointment_id')->nullable()->constrained('appointments')->nullOnDelete();
                $table->foreignId('invoice_id')->nullable()->constrained('invoices')->nullOnDelete();
                $table->json('checklist')->nullable();
                $table->timestamp('completed_at')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('user_notifications')) {
            Schema::create('user_notifications', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('category', 32)->default('system')->index();
                $table->string('title', 180);
                $table->text('body')->nullable();
                $table->string('action_url', 255)->nullable();
                $table->json('metadata')->nullable();
                $table->timestamp('read_at')->nullable()->index();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('automation_workflows')) {
            Schema::create('automation_workflows', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('branch_id')->nullable()->constrained('branches')->nullOnDelete();
                $table->string('name', 160);
                $table->string('description', 300)->nullable();
                $table->string('trigger_event', 64)->index();
                $table->json('conditions')->nullable();
                $table->json('actions');
                $table->boolean('is_active')->default(true)->index();
                $table->unsignedInteger('executions_count')->default(0);
                $table->timestamp('last_executed_at')->nullable();
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('automation_workflow_logs')) {
            Schema::create('automation_workflow_logs', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('workflow_id')->constrained('automation_workflows')->cascadeOnDelete();
                $table->string('trigger_event', 64);
                $table->json('trigger_payload')->nullable();
                $table->json('executed_actions')->nullable();
                $table->string('status', 20)->default('success');
                $table->text('error_message')->nullable();
                $table->timestamp('created_at')->useCurrent();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('automation_workflow_logs');
        Schema::dropIfExists('automation_workflows');
        Schema::dropIfExists('user_notifications');
        Schema::dropIfExists('tasks');
    }
};
