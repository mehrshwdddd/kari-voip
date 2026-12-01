<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // =====================================================================
        // PHASE 1: Data-Scope RBAC on roles
        // =====================================================================
        if (Schema::hasTable('roles')) {
            Schema::table('roles', function (Blueprint $table): void {
                if (! Schema::hasColumn('roles', 'max_discount_percent')) {
                    $table->decimal('max_discount_percent', 5, 2)->default(100)->after('is_system');
                }
                if (! Schema::hasColumn('roles', 'data_scopes')) {
                    $table->json('data_scopes')->nullable()->after('max_discount_percent');
                }
                if (! Schema::hasColumn('roles', 'hidden_menus')) {
                    $table->json('hidden_menus')->nullable()->after('data_scopes');
                }
            });
        }

        // =====================================================================
        // PHASE 2: StatusBuilder, Bank Accounts & POS Terminals
        // =====================================================================
        if (! Schema::hasTable('custom_statuses')) {
            Schema::create('custom_statuses', function (Blueprint $table): void {
                $table->id();
                $table->string('entity_type', 32)->index(); // appointment, invoice, task, lead
                $table->string('name', 100);
                $table->string('slug', 64);
                $table->string('color', 24)->default('#2563eb');
                $table->string('icon', 48)->nullable();
                $table->unsignedInteger('sort_order')->default(0);
                $table->boolean('is_default')->default(false);
                $table->boolean('is_final')->default(false);
                $table->boolean('locks_record')->default(false);
                $table->boolean('converts_proforma')->default(false);
                $table->boolean('cancels_scheduled_sms')->default(false);
                $table->json('allowed_role_ids')->nullable();
                $table->timestamps();
                $table->unique(['entity_type', 'slug']);
            });
        }

        if (! Schema::hasTable('bank_accounts')) {
            Schema::create('bank_accounts', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('branch_id')->nullable()->constrained('branches')->nullOnDelete();
                $table->string('bank_name', 100);
                $table->string('owner_name', 120);
                $table->string('account_number', 64)->nullable();
                $table->string('card_number', 32)->nullable();
                $table->string('sheba_number', 36)->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('pos_terminals')) {
            Schema::create('pos_terminals', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('branch_id')->nullable()->constrained('branches')->nullOnDelete();
                $table->string('title', 120);
                $table->string('bank_name', 100)->nullable();
                $table->string('terminal_id', 64);
                $table->string('merchant_id', 64)->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        // =====================================================================
        // PHASE 3: Services Catalog, Packages, BookingEngine v4, Waitlist & Proforma/Installments
        // =====================================================================
        if (! Schema::hasTable('service_categories')) {
            Schema::create('service_categories', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('branch_id')->nullable()->constrained('branches')->nullOnDelete();
                $table->string('name', 120);
                $table->string('color', 24)->default('#2563eb');
                $table->unsignedInteger('sort_order')->default(0);
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        if (Schema::hasTable('services')) {
            Schema::table('services', function (Blueprint $table): void {
                if (! Schema::hasColumn('services', 'category_id')) {
                    $table->foreignId('category_id')->nullable()->after('branch_id')->constrained('service_categories')->nullOnDelete();
                }
                if (! Schema::hasColumn('services', 'buffer_before_minutes')) {
                    $table->unsignedInteger('buffer_before_minutes')->default(0)->after('duration_minutes');
                }
                if (! Schema::hasColumn('services', 'buffer_after_minutes')) {
                    $table->unsignedInteger('buffer_after_minutes')->default(10)->after('buffer_before_minutes');
                }
                if (! Schema::hasColumn('services', 'capacity_per_slot')) {
                    $table->unsignedInteger('capacity_per_slot')->default(1)->after('buffer_after_minutes');
                }
                if (! Schema::hasColumn('services', 'capacity_per_day')) {
                    $table->unsignedInteger('capacity_per_day')->nullable()->after('capacity_per_slot');
                }
                if (! Schema::hasColumn('services', 'prepayment_mode')) {
                    $table->string('prepayment_mode', 20)->default('none')->after('price'); // none, deposit, full
                }
                if (! Schema::hasColumn('services', 'deposit_percent')) {
                    $table->decimal('deposit_percent', 5, 2)->default(0)->after('prepayment_mode');
                }
                if (! Schema::hasColumn('services', 'booking_form_schema')) {
                    $table->json('booking_form_schema')->nullable()->after('deposit_percent');
                }
            });
        }

        if (! Schema::hasTable('service_staff')) {
            Schema::create('service_staff', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('service_id')->constrained('services')->cascadeOnDelete();
                $table->foreignId('staff_id')->constrained('staff')->cascadeOnDelete();
                $table->decimal('override_price', 14, 2)->nullable();
                $table->unsignedInteger('override_duration_minutes')->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
                $table->unique(['service_id', 'staff_id']);
            });
        }

        if (! Schema::hasTable('service_packages')) {
            Schema::create('service_packages', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('branch_id')->nullable()->constrained('branches')->nullOnDelete();
                $table->string('name', 160);
                $table->text('description')->nullable();
                $table->decimal('discount_percent', 5, 2)->default(0);
                $table->decimal('total_price', 14, 2)->default(0);
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('service_package_items')) {
            Schema::create('service_package_items', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('package_id')->constrained('service_packages')->cascadeOnDelete();
                $table->foreignId('service_id')->constrained('services')->cascadeOnDelete();
                $table->unsignedInteger('quantity')->default(1);
                $table->decimal('unit_price', 14, 2)->default(0);
            });
        }

        if (! Schema::hasTable('booking_slot_holds')) {
            Schema::create('booking_slot_holds', function (Blueprint $table): void {
                $table->id();
                $table->string('token', 64)->unique();
                $table->foreignId('service_id')->constrained('services')->cascadeOnDelete();
                $table->foreignId('staff_id')->constrained('staff')->cascadeOnDelete();
                $table->timestamp('starts_at')->index();
                $table->timestamp('ends_at');
                $table->foreignId('contact_id')->nullable()->constrained('contacts')->nullOnDelete();
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('expires_at')->index();
                $table->timestamp('consumed_at')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('booking_waitlists')) {
            Schema::create('booking_waitlists', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('branch_id')->nullable()->constrained('branches')->nullOnDelete();
                $table->foreignId('contact_id')->constrained('contacts')->cascadeOnDelete();
                $table->foreignId('service_id')->constrained('services')->cascadeOnDelete();
                $table->foreignId('staff_id')->nullable()->constrained('staff')->nullOnDelete();
                $table->date('preferred_date')->index();
                $table->string('preferred_time_window', 64)->nullable();
                $table->string('status', 24)->default('waiting')->index(); // waiting, notified, booked, cancelled
                $table->text('notes')->nullable();
                $table->timestamp('notified_at')->nullable();
                $table->timestamps();
            });
        }

        if (Schema::hasTable('appointments')) {
            Schema::table('appointments', function (Blueprint $table): void {
                if (! Schema::hasColumn('appointments', 'checked_in_at')) {
                    $table->timestamp('checked_in_at')->nullable()->after('ends_at');
                }
                if (! Schema::hasColumn('appointments', 'checked_out_at')) {
                    $table->timestamp('checked_out_at')->nullable()->after('checked_in_at');
                }
                if (! Schema::hasColumn('appointments', 'form_responses')) {
                    $table->json('form_responses')->nullable()->after('notes');
                }
                if (! Schema::hasColumn('appointments', 'custom_status_id')) {
                    $table->unsignedBigInteger('custom_status_id')->nullable()->after('status');
                }
                if (! Schema::hasColumn('appointments', 'payment_pending_since')) {
                    $table->timestamp('payment_pending_since')->nullable()->after('payment_status');
                }
            });
        }

        if (Schema::hasTable('invoices')) {
            Schema::table('invoices', function (Blueprint $table): void {
                if (! Schema::hasColumn('invoices', 'is_proforma')) {
                    $table->boolean('is_proforma')->default(false)->after('type')->index();
                }
                if (! Schema::hasColumn('invoices', 'proforma_number')) {
                    $table->string('proforma_number', 64)->nullable()->after('invoice_number');
                }
                if (! Schema::hasColumn('invoices', 'converted_at')) {
                    $table->timestamp('converted_at')->nullable()->after('is_proforma');
                }
                if (! Schema::hasColumn('invoices', 'custom_status_id')) {
                    $table->unsignedBigInteger('custom_status_id')->nullable()->after('status');
                }
                if (! Schema::hasColumn('invoices', 'is_locked')) {
                    $table->boolean('is_locked')->default(false)->after('custom_status_id');
                }
            });
        }

        if (Schema::hasTable('payments')) {
            Schema::table('payments', function (Blueprint $table): void {
                if (! Schema::hasColumn('payments', 'bank_account_id')) {
                    $table->foreignId('bank_account_id')->nullable()->after('method')->constrained('bank_accounts')->nullOnDelete();
                }
                if (! Schema::hasColumn('payments', 'pos_terminal_id')) {
                    $table->foreignId('pos_terminal_id')->nullable()->after('bank_account_id')->constrained('pos_terminals')->nullOnDelete();
                }
            });
        }

        if (! Schema::hasTable('invoice_installments')) {
            Schema::create('invoice_installments', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('invoice_id')->constrained('invoices')->cascadeOnDelete();
                $table->unsignedInteger('installment_number');
                $table->decimal('amount', 14, 2);
                $table->date('due_date')->index();
                $table->string('status', 24)->default('pending')->index(); // pending, paid, overdue, cancelled
                $table->timestamp('paid_at')->nullable();
                $table->foreignId('payment_id')->nullable()->constrained('payments')->nullOnDelete();
                $table->foreignId('cheque_id')->nullable()->constrained('cheques')->nullOnDelete();
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }

        // =====================================================================
        // PHASE 4: Stateful Visual Node Workflow Engine & Tasks Follow-up Sync
        // =====================================================================
        if (! Schema::hasTable('workflow_nodes')) {
            Schema::create('workflow_nodes', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('workflow_id')->constrained('automation_workflows')->cascadeOnDelete();
                $table->string('node_key', 64);
                $table->string('type', 32); // START, CONDITION, ACTION, WAIT_FOR_TASK, DELAY, VOIP_CALL, END
                $table->string('label', 160);
                $table->float('position_x')->default(0);
                $table->float('position_y')->default(0);
                $table->json('config')->nullable();
                $table->timestamps();
                $table->unique(['workflow_id', 'node_key']);
            });
        }

        if (! Schema::hasTable('workflow_edges')) {
            Schema::create('workflow_edges', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('workflow_id')->constrained('automation_workflows')->cascadeOnDelete();
                $table->string('source_node_key', 64);
                $table->string('target_node_key', 64);
                $table->string('label', 80)->nullable();
                $table->string('condition', 120)->nullable(); // e.g., بله / خیر / amount>500000
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('workflow_instances')) {
            Schema::create('workflow_instances', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('workflow_id')->constrained('automation_workflows')->cascadeOnDelete();
                $table->string('subject_type', 32)->index(); // appointment, invoice, contact, call, task
                $table->unsignedBigInteger('subject_id')->index();
                $table->string('current_node_key', 64)->nullable();
                $table->string('status', 24)->default('active')->index(); // active, waiting_task, waiting_delay, completed, cancelled
                $table->json('context_payload')->nullable();
                $table->timestamp('resume_at')->nullable()->index();
                $table->timestamp('started_at')->useCurrent();
                $table->timestamp('completed_at')->nullable();
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('workflow_instance_transitions')) {
            Schema::create('workflow_instance_transitions', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('instance_id')->constrained('workflow_instances')->cascadeOnDelete();
                $table->string('from_node_key', 64)->nullable();
                $table->string('to_node_key', 64)->nullable();
                $table->string('transition_type', 24); // START, ADVANCE, BACK, COMPLETE, CANCEL
                $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
                $table->json('meta')->nullable();
                $table->timestamp('created_at')->useCurrent();
            });
        }

        if (Schema::hasTable('tasks')) {
            Schema::table('tasks', function (Blueprint $table): void {
                if (! Schema::hasColumn('tasks', 'task_type')) {
                    $table->string('task_type', 32)->default('general')->after('title')->index(); // general, follow_up, system_workflow
                }
                if (! Schema::hasColumn('tasks', 'outcome_notes')) {
                    $table->text('outcome_notes')->nullable()->after('description');
                }
                if (! Schema::hasColumn('tasks', 'workflow_instance_id')) {
                    $table->foreignId('workflow_instance_id')->nullable()->after('invoice_id')->constrained('workflow_instances')->nullOnDelete();
                }
                if (! Schema::hasColumn('tasks', 'workflow_node_key')) {
                    $table->string('workflow_node_key', 64)->nullable()->after('workflow_instance_id');
                }
                if (! Schema::hasColumn('tasks', 'auto_advance')) {
                    $table->boolean('auto_advance')->default(true)->after('workflow_node_key');
                }
            });
        }

        // =====================================================================
        // PHASE 5: Pattern SMS, Notification Preferences, Quiet Hours & Broadcasts
        // =====================================================================
        if (Schema::hasTable('message_templates')) {
            Schema::table('message_templates', function (Blueprint $table): void {
                if (! Schema::hasColumn('message_templates', 'is_pattern')) {
                    $table->boolean('is_pattern')->default(false)->after('category');
                }
                if (! Schema::hasColumn('message_templates', 'pattern_code')) {
                    $table->string('pattern_code', 80)->nullable()->after('is_pattern');
                }
                if (! Schema::hasColumn('message_templates', 'parameter_mapping')) {
                    $table->json('parameter_mapping')->nullable()->after('pattern_code');
                }
            });
        }

        if (! Schema::hasTable('notification_preferences')) {
            Schema::create('notification_preferences', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('category', 32); // tasks, calls, appointments, billing, workflows, broadcast, system
                $table->boolean('channel_in_app')->default(true);
                $table->boolean('channel_sound')->default(true);
                $table->boolean('channel_sms')->default(false);
                $table->boolean('channel_email')->default(false);
                $table->timestamps();
                $table->unique(['user_id', 'category']);
            });
        }

        if (! Schema::hasTable('notification_user_settings')) {
            Schema::create('notification_user_settings', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
                $table->boolean('quiet_hours_enabled')->default(false);
                $table->string('quiet_hours_start', 8)->default('22:00');
                $table->string('quiet_hours_end', 8)->default('08:00');
                $table->boolean('allow_urgent_during_quiet')->default(true);
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('notification_broadcasts')) {
            Schema::create('notification_broadcasts', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->string('title', 180);
                $table->text('body');
                $table->string('category', 32)->default('broadcast');
                $table->string('priority', 20)->default('normal'); // normal, high, urgent
                $table->string('severity', 20)->default('info'); // info, success, warning, danger
                $table->string('target_type', 20)->default('all'); // all, roles, branches, users
                $table->json('target_values')->nullable();
                $table->json('channels')->nullable();
                $table->string('action_url', 255)->nullable();
                $table->unsignedInteger('recipients_count')->default(0);
                $table->timestamp('sent_at')->useCurrent();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_broadcasts');
        Schema::dropIfExists('notification_user_settings');
        Schema::dropIfExists('notification_preferences');
        Schema::dropIfExists('workflow_instance_transitions');
        Schema::dropIfExists('workflow_instances');
        Schema::dropIfExists('workflow_edges');
        Schema::dropIfExists('workflow_nodes');
        Schema::dropIfExists('invoice_installments');
        Schema::dropIfExists('booking_waitlists');
        Schema::dropIfExists('booking_slot_holds');
        Schema::dropIfExists('service_package_items');
        Schema::dropIfExists('service_packages');
        Schema::dropIfExists('service_staff');
        Schema::dropIfExists('service_categories');
        Schema::dropIfExists('pos_terminals');
        Schema::dropIfExists('bank_accounts');
        Schema::dropIfExists('custom_statuses');
    }
};
