<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // PII encryption at rest: additional encrypted columns for compliance.
        // Plain columns (phone_primary, national_id) are retained for query performance
        // since they are used in WHERE clauses throughout the application.
        // Encrypted columns serve as the authoritative PII store for compliance audits.
        if (Schema::hasTable('contacts')) {
            Schema::table('contacts', function (Blueprint $table): void {
                if (! Schema::hasColumn('contacts', 'national_id_encrypted')) {
                    $table->text('national_id_encrypted')->nullable()->after('national_id');
                }
                if (! Schema::hasColumn('contacts', 'phone_primary_encrypted')) {
                    $table->text('phone_primary_encrypted')->nullable()->after('phone_primary');
                }
            });
        }

        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table): void {
                if (! Schema::hasColumn('users', 'phone_encrypted')) {
                    $table->text('phone_encrypted')->nullable()->after('phone');
                }
            });
        }

        // Enterprise composite covering indexes for hot query paths
        if (Schema::hasTable('contacts')) {
            Schema::table('contacts', function (Blueprint $table): void {
                $table->index(['branch_id', 'status', 'created_at'], 'idx_contacts_branch_status_created');
                $table->index(['branch_id', 'is_vip', 'created_at'], 'idx_contacts_branch_vip_created');
            });
        }

        if (Schema::hasTable('appointments')) {
            Schema::table('appointments', function (Blueprint $table): void {
                $table->index(['branch_id', 'status', 'starts_at'], 'idx_appointments_branch_status_start');
                $table->index(['staff_id', 'status', 'starts_at'], 'idx_appointments_staff_status_start');
                $table->index(['contact_id', 'status', 'starts_at'], 'idx_appointments_contact_status_start');
            });
        }

        if (Schema::hasTable('invoices')) {
            Schema::table('invoices', function (Blueprint $table): void {
                $table->index(['branch_id', 'status', 'issue_date'], 'idx_invoices_branch_status_date');
                $table->index(['contact_id', 'status', 'issue_date'], 'idx_invoices_contact_status_date');
            });
        }

        if (Schema::hasTable('calls')) {
            Schema::table('calls', function (Blueprint $table): void {
                $table->index(['branch_id', 'status', 'started_at'], 'idx_calls_branch_status_started');
                $table->index(['user_id', 'status', 'started_at'], 'idx_calls_user_status_started');
                $table->index(['contact_id', 'started_at'], 'idx_calls_contact_started');
            });
        }

        if (Schema::hasTable('payments')) {
            Schema::table('payments', function (Blueprint $table): void {
                $table->index(['contact_id', 'status', 'paid_at'], 'idx_payments_contact_status_paid');
                $table->index(['invoice_id', 'status'], 'idx_payments_invoice_status');
            });
        }

        if (Schema::hasTable('tasks')) {
            Schema::table('tasks', function (Blueprint $table): void {
                $table->index(['branch_id', 'status', 'due_at'], 'idx_tasks_branch_status_due');
                $table->index(['assigned_to', 'status', 'due_at'], 'idx_tasks_assigned_status_due');
            });
        }

        if (Schema::hasTable('campaigns')) {
            Schema::table('campaigns', function (Blueprint $table): void {
                $table->index(['branch_id', 'status', 'created_at'], 'idx_campaigns_branch_status_created');
            });
        }

        if (Schema::hasTable('leads')) {
            Schema::table('leads', function (Blueprint $table): void {
                $table->index(['branch_id', 'stage_id', 'created_at'], 'idx_leads_branch_stage_created');
                $table->index(['assigned_user_id', 'stage_id', 'created_at'], 'idx_leads_assigned_stage_created');
            });
        }

        if (Schema::hasTable('audit_logs')) {
            Schema::table('audit_logs', function (Blueprint $table): void {
                $table->index(['user_id', 'created_at'], 'idx_audit_logs_user_created');
                $table->index(['model_type', 'model_id', 'created_at'], 'idx_audit_logs_model_created');
            });
        }

        if (Schema::hasTable('webhook_deliveries')) {
            Schema::table('webhook_deliveries', function (Blueprint $table): void {
                $table->index(['webhook_id', 'created_at'], 'idx_webhook_deliveries_webhook_created');
                $table->index(['event_type', 'delivered_at'], 'idx_webhook_deliveries_event_delivered');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('contacts')) {
            Schema::table('contacts', function (Blueprint $table): void {
                $columns = array_values(array_filter(
                    ['national_id_encrypted', 'phone_primary_encrypted'],
                    fn (string $column): bool => Schema::hasColumn('contacts', $column)
                ));
                if ($columns !== []) {
                    $table->dropColumn($columns);
                }
                $table->dropIndex('idx_contacts_branch_status_created');
                $table->dropIndex('idx_contacts_branch_vip_created');
            });
        }

        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table): void {
                if (Schema::hasColumn('users', 'phone_encrypted')) {
                    $table->dropColumn('phone_encrypted');
                }
            });
        }

        if (Schema::hasTable('appointments')) {
            Schema::table('appointments', function (Blueprint $table): void {
                $table->dropIndex('idx_appointments_branch_status_start');
                $table->dropIndex('idx_appointments_staff_status_start');
                $table->dropIndex('idx_appointments_contact_status_start');
            });
        }

        if (Schema::hasTable('invoices')) {
            Schema::table('invoices', function (Blueprint $table): void {
                $table->dropIndex('idx_invoices_branch_status_date');
                $table->dropIndex('idx_invoices_contact_status_date');
            });
        }

        if (Schema::hasTable('calls')) {
            Schema::table('calls', function (Blueprint $table): void {
                $table->dropIndex('idx_calls_branch_status_started');
                $table->dropIndex('idx_calls_user_status_started');
                $table->dropIndex('idx_calls_contact_started');
            });
        }

        if (Schema::hasTable('payments')) {
            Schema::table('payments', function (Blueprint $table): void {
                $table->dropIndex('idx_payments_contact_status_paid');
                $table->dropIndex('idx_payments_invoice_status');
            });
        }

        if (Schema::hasTable('tasks')) {
            Schema::table('tasks', function (Blueprint $table): void {
                $table->dropIndex('idx_tasks_branch_status_due');
                $table->dropIndex('idx_tasks_assigned_status_due');
            });
        }

        if (Schema::hasTable('campaigns')) {
            Schema::table('campaigns', function (Blueprint $table): void {
                $table->dropIndex('idx_campaigns_branch_status_created');
            });
        }

        if (Schema::hasTable('leads')) {
            Schema::table('leads', function (Blueprint $table): void {
                $table->dropIndex('idx_leads_branch_stage_created');
                $table->dropIndex('idx_leads_assigned_stage_created');
            });
        }

        if (Schema::hasTable('audit_logs')) {
            Schema::table('audit_logs', function (Blueprint $table): void {
                $table->dropIndex('idx_audit_logs_user_created');
                $table->dropIndex('idx_audit_logs_model_created');
            });
        }

        if (Schema::hasTable('webhook_deliveries')) {
            Schema::table('webhook_deliveries', function (Blueprint $table): void {
                $table->dropIndex('idx_webhook_deliveries_webhook_created');
                $table->dropIndex('idx_webhook_deliveries_event_delivered');
            });
        }
    }
};
