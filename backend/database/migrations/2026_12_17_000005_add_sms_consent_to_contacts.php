<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('contacts', function (Blueprint $table): void {
            if (! Schema::hasColumn('contacts', 'sms_consent')) {
                $table->boolean('sms_consent')->default(false)->after('is_vip');
            }
        });
    }

    public function down(): void
    {
        Schema::table('contacts', function (Blueprint $table): void {
            if (Schema::hasColumn('contacts', 'sms_consent')) {
                $table->dropColumn('sms_consent');
            }
        });
    }
};
