<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('credit_notes', function (Blueprint $table): void {
            if (! Schema::hasColumn('credit_notes', 'credit_note_number')) {
                $table->string('credit_note_number', 64)->nullable()->index()->after('id');
            }
            if (! Schema::hasColumn('credit_notes', 'refund_method')) {
                $table->string('refund_method', 16)->default('wallet')->after('status');
            }
            if (! Schema::hasColumn('credit_notes', 'refunded_at')) {
                $table->timestamp('refunded_at')->nullable()->after('refund_method');
            }
        });
    }

    public function down(): void
    {
        Schema::table('credit_notes', function (Blueprint $table): void {
            foreach (['credit_note_number', 'refund_method', 'refunded_at'] as $column) {
                if (Schema::hasColumn('credit_notes', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
