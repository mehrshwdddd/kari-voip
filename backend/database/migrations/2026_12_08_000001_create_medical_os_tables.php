<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Modular Medical Facility Profile on company_profile
        if (Schema::hasTable('company_profile')) {
            Schema::table('company_profile', function (Blueprint $table): void {
                if (! Schema::hasColumn('company_profile', 'facility_profile')) {
                    $table->string('facility_profile', 32)->default('clinic')->after('name');
                }
                if (! Schema::hasColumn('company_profile', 'enabled_medical_modules')) {
                    $table->json('enabled_medical_modules')->nullable()->after('facility_profile');
                }
            });
        }

        // 2. Patient Medical Code & No-Show Policy columns on contacts
        if (Schema::hasTable('contacts')) {
            Schema::table('contacts', function (Blueprint $table): void {
                if (! Schema::hasColumn('contacts', 'patient_code')) {
                    $table->string('patient_code', 32)->nullable()->unique()->after('id');
                }
                if (! Schema::hasColumn('contacts', 'no_show_count')) {
                    $table->unsignedSmallInteger('no_show_count')->default(0)->after('status');
                }
                if (! Schema::hasColumn('contacts', 'booking_restricted_until')) {
                    $table->timestamp('booking_restricted_until')->nullable()->after('no_show_count');
                }
            });
        }

        // 3. Sensitive Patient Access Audit Log
        if (! Schema::hasTable('patient_access_logs')) {
            Schema::create('patient_access_logs', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('contact_id')->constrained('contacts')->cascadeOnDelete();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('action', 32)->index(); // view, edit, export, download, delete, clinical_view
                $table->string('resource_type', 64)->default('patient');
                $table->unsignedBigInteger('resource_id')->nullable();
                $table->string('ip_address', 45)->nullable();
                $table->string('user_agent', 255)->nullable();
                $table->timestamp('created_at')->useCurrent()->index();
            });
        }

        // 4. Light EMR (Clinical Visits — strictly isolated for clinical roles)
        if (! Schema::hasTable('clinical_visits')) {
            Schema::create('clinical_visits', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('branch_id')->nullable()->constrained('branches')->nullOnDelete();
                $table->foreignId('contact_id')->constrained('contacts')->cascadeOnDelete();
                $table->foreignId('appointment_id')->nullable()->constrained('appointments')->nullOnDelete();
                $table->foreignId('doctor_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('visit_type', 32)->default('consultation'); // first_visit, follow_up, consultation, procedure
                $table->text('chief_complaint');
                $table->text('history')->nullable();
                $table->text('examination')->nullable();
                $table->text('diagnosis')->nullable();
                $table->text('treatment_plan')->nullable();
                $table->text('follow_up_instructions')->nullable();
                $table->json('attachments')->nullable();
                $table->unsignedInteger('version')->default(1);
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
                $table->softDeletes();
            });
        }

        // 5. Unified Clinical Resources (Exam Rooms, Dental Chairs, Laser Devices, Hospital Beds & Operating Rooms)
        if (! Schema::hasTable('clinical_resources')) {
            Schema::create('clinical_resources', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('branch_id')->nullable()->constrained('branches')->nullOnDelete();
                $table->string('name', 120);
                $table->string('resource_type', 32)->default('exam_room')->index(); // exam_room, chair, device, bed, operating_room
                $table->string('department', 80)->nullable();
                $table->string('status', 24)->default('available')->index(); // available, occupied, cleaning, maintenance
                $table->unsignedInteger('capacity')->default(1);
                $table->unsignedBigInteger('current_appointment_id')->nullable();
                $table->string('notes', 255)->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        // 6. Appointments: Visit Type, Clinical Resource, Reception Queue Status, Wait Timestamps & Atomic Hold Token
        if (Schema::hasTable('appointments')) {
            Schema::table('appointments', function (Blueprint $table): void {
                if (! Schema::hasColumn('appointments', 'visit_type')) {
                    $table->string('visit_type', 32)->default('consultation')->after('service_id');
                }
                if (! Schema::hasColumn('appointments', 'clinical_resource_id')) {
                    $table->foreignId('clinical_resource_id')->nullable()->after('staff_id')->constrained('clinical_resources')->nullOnDelete();
                }
                if (! Schema::hasColumn('appointments', 'queue_status')) {
                    $table->string('queue_status', 32)->default('scheduled')->after('status')->index(); // scheduled, waiting, in_visit, ready_for_payment, completed, cancelled
                }
                if (! Schema::hasColumn('appointments', 'wait_started_at')) {
                    $table->timestamp('wait_started_at')->nullable()->after('checked_in_at');
                }
                if (! Schema::hasColumn('appointments', 'visit_started_at')) {
                    $table->timestamp('visit_started_at')->nullable()->after('wait_started_at');
                }
                if (! Schema::hasColumn('appointments', 'hold_token')) {
                    $table->string('hold_token', 64)->nullable()->after('booking_number');
                }
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('clinical_visits');
        Schema::dropIfExists('patient_access_logs');
        Schema::dropIfExists('clinical_resources');
    }
};
