<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('staff_schedules')) {
            Schema::table('staff_schedules', function (Blueprint $table): void {
                if (! Schema::hasColumn('staff_schedules', 'slot_duration_minutes')) {
                    $table->unsignedInteger('slot_duration_minutes')->nullable()->after('is_working');
                }
                if (! Schema::hasColumn('staff_schedules', 'capacity_per_slot')) {
                    $table->unsignedInteger('capacity_per_slot')->nullable()->after('slot_duration_minutes');
                }
                if (! Schema::hasColumn('staff_schedules', 'capacity_per_day')) {
                    $table->unsignedInteger('capacity_per_day')->nullable()->after('capacity_per_slot');
                }
            });
        }

        if (Schema::hasTable('booking_waitlists') && ! Schema::hasColumn('booking_waitlists', 'priority')) {
            Schema::table('booking_waitlists', function (Blueprint $table): void {
                $table->unsignedTinyInteger('priority')->default(0)->after('status')->index();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('staff_schedules')) {
            Schema::table('staff_schedules', function (Blueprint $table): void {
                $drop = [];
                foreach (['slot_duration_minutes', 'capacity_per_slot', 'capacity_per_day'] as $column) {
                    if (Schema::hasColumn('staff_schedules', $column)) {
                        $drop[] = $column;
                    }
                }
                if ($drop !== []) {
                    $table->dropColumn($drop);
                }
            });
        }

        if (Schema::hasTable('booking_waitlists') && Schema::hasColumn('booking_waitlists', 'priority')) {
            Schema::table('booking_waitlists', function (Blueprint $table): void {
                $table->dropColumn('priority');
            });
        }
    }
};
