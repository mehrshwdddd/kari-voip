<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('module_settings')) {
            Schema::create('module_settings', function (Blueprint $table): void {
                $table->id();
                $table->string('module', 64);
                $table->foreignId('branch_id')->nullable()->constrained('branches')->nullOnDelete();
                $table->json('settings');
                $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();

                $table->unique(['module', 'branch_id'], 'module_settings_module_branch_unique');
                $table->index('module');
            });
        }

        if (Schema::hasTable('users') && ! Schema::hasColumn('users', 'presence_status')) {
            Schema::table('users', function (Blueprint $table): void {
                $table->string('presence_status', 20)->default('available')->after('status');
            });
        }

        if (Schema::hasTable('contacts') && ! Schema::hasColumn('contacts', 'national_id_hash')) {
            Schema::table('contacts', function (Blueprint $table): void {
                $table->string('national_id_hash', 64)->nullable()->index()->after('national_id');
            });
        }

        if (Schema::hasTable('calls')) {
            Schema::table('calls', function (Blueprint $table): void {
                if (! Schema::hasColumn('calls', 'ai_qa_score')) {
                    $table->unsignedTinyInteger('ai_qa_score')->nullable()->after('duration_seconds');
                }
                if (! Schema::hasColumn('calls', 'csat_score')) {
                    $table->unsignedTinyInteger('csat_score')->nullable()->after('ai_qa_score');
                }
                if (! Schema::hasColumn('calls', 'sentiment')) {
                    $table->string('sentiment', 24)->nullable()->after('csat_score');
                }
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('module_settings');

        if (Schema::hasTable('users') && Schema::hasColumn('users', 'presence_status')) {
            Schema::table('users', function (Blueprint $table): void {
                $table->dropColumn('presence_status');
            });
        }

        if (Schema::hasTable('contacts') && Schema::hasColumn('contacts', 'national_id_hash')) {
            Schema::table('contacts', function (Blueprint $table): void {
                $table->dropColumn('national_id_hash');
            });
        }

        if (Schema::hasTable('calls')) {
            Schema::table('calls', function (Blueprint $table): void {
                $cols = array_filter(
                    ['ai_qa_score', 'csat_score', 'sentiment'],
                    fn (string $c): bool => Schema::hasColumn('calls', $c)
                );
                if (! empty($cols)) {
                    $table->dropColumn($cols);
                }
            });
        }
    }
};
