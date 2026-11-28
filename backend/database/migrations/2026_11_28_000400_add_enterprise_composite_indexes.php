<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('calls', function (Blueprint $table) {
            $table->index(['status', 'created_at'], 'calls_status_created_idx');
            $table->index(['branch_id', 'started_at'], 'calls_branch_started_idx');
            $table->index(['contact_id', 'started_at'], 'calls_contact_started_idx');
        });

        Schema::table('appointments', function (Blueprint $table) {
            $table->index(['branch_id', 'starts_at'], 'appointments_branch_starts_idx');
            $table->index(['staff_id', 'starts_at', 'status'], 'appointments_staff_slot_idx');
        });

        Schema::table('invoices', function (Blueprint $table) {
            $table->index(['branch_id', 'status', 'created_at'], 'invoices_branch_status_idx');
            $table->index(['contact_id', 'status'], 'invoices_contact_status_idx');
        });

        Schema::table('audit_logs', function (Blueprint $table) {
            $table->index(['event_type', 'created_at'], 'audit_logs_event_created_idx');
        });
    }

    public function down(): void
    {
        Schema::table('calls', function (Blueprint $table) {
            $table->dropIndex('calls_status_created_idx');
            $table->dropIndex('calls_branch_started_idx');
            $table->dropIndex('calls_contact_started_idx');
        });

        Schema::table('appointments', function (Blueprint $table) {
            $table->dropIndex('appointments_branch_starts_idx');
            $table->dropIndex('appointments_staff_slot_idx');
        });

        Schema::table('invoices', function (Blueprint $table) {
            $table->dropIndex('invoices_branch_status_idx');
            $table->dropIndex('invoices_contact_status_idx');
        });

        Schema::table('audit_logs', function (Blueprint $table) {
            $table->dropIndex('audit_logs_event_created_idx');
        });
    }
};
