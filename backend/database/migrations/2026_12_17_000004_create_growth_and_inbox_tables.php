<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('invoices', function (Blueprint $table): void {
            if (! Schema::hasColumn('invoices', 'dunning_level')) {
                $table->unsignedTinyInteger('dunning_level')->default(0)->after('remaining_amount');
            }
            if (! Schema::hasColumn('invoices', 'last_dunning_at')) {
                $table->timestamp('last_dunning_at')->nullable()->after('dunning_level');
            }
        });

        Schema::table('contacts', function (Blueprint $table): void {
            if (! Schema::hasColumn('contacts', 'last_recall_at')) {
                $table->timestamp('last_recall_at')->nullable()->after('last_contact_at');
            }
        });

        if (! Schema::hasTable('nps_responses')) {
            Schema::create('nps_responses', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('contact_id')->constrained('contacts')->cascadeOnDelete();
                $table->foreignId('appointment_id')->nullable()->constrained('appointments')->nullOnDelete();
                $table->string('token', 64)->unique();
                $table->unsignedTinyInteger('score')->nullable();
                $table->text('comment')->nullable();
                $table->string('status', 16)->default('pending')->index(); // pending, sent, responded, expired
                $table->string('channel', 16)->default('sms');
                $table->timestamp('sent_at')->nullable();
                $table->timestamp('responded_at')->nullable();
                $table->timestamps();

                $table->index(['contact_id', 'status']);
            });
        }

        if (! Schema::hasTable('conversations')) {
            Schema::create('conversations', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('branch_id')->nullable()->constrained('branches')->nullOnDelete();
                $table->foreignId('contact_id')->nullable()->constrained('contacts')->nullOnDelete();
                $table->string('channel', 16)->index(); // sms, bale, eitaa, web_chat
                $table->string('subject', 200)->nullable();
                $table->string('external_id', 120)->nullable();
                $table->string('status', 16)->default('open')->index(); // open, closed
                $table->unsignedInteger('unread_count')->default(0);
                $table->timestamp('last_message_at')->nullable();
                $table->timestamps();

                $table->index(['channel', 'external_id']);
                $table->index('contact_id');
            });
        }

        if (! Schema::hasTable('conversation_messages')) {
            Schema::create('conversation_messages', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('conversation_id')->constrained('conversations')->cascadeOnDelete();
                $table->string('sender_type', 16)->default('contact'); // contact, user, bot, system
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('contact_id')->nullable()->constrained('contacts')->nullOnDelete();
                $table->string('channel', 16);
                $table->text('body');
                $table->string('status', 16)->default('sent'); // sent, queued, failed
                $table->foreignId('message_log_id')->nullable()->constrained('message_logs')->nullOnDelete();
                $table->json('metadata')->nullable();
                $table->timestamps();

                $table->index(['conversation_id', 'created_at']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('conversation_messages');
        Schema::dropIfExists('conversations');
        Schema::dropIfExists('nps_responses');

        Schema::table('contacts', function (Blueprint $table): void {
            if (Schema::hasColumn('contacts', 'last_recall_at')) {
                $table->dropColumn('last_recall_at');
            }
        });

        Schema::table('invoices', function (Blueprint $table): void {
            foreach (['dunning_level', 'last_dunning_at'] as $column) {
                if (Schema::hasColumn('invoices', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
