<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\BookingSlotHold;
use App\Models\ClinicalResource;
use App\Models\Contact;
use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\Staff;
use App\Services\Appointments\ReminderScheduler;
use App\Support\DataScope;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class ReceptionQueueController extends Controller
{
    public function __construct(
        private readonly ReminderScheduler $reminderScheduler
    ) {}

    public function index(Request $request): JsonResponse
    {
        abort_unless(
            $request->user()?->can('appointments.view') || $request->user()?->can('reception.queue.manage'),
            403,
            'شما مجوز مشاهده صف پذیرش را ندارید.'
        );

        $date = $request->input('date', now()->toDateString());
        $user = $request->user();

        $appointmentQuery = Appointment::with([
            'contact:id,first_name,last_name,phone_primary,patient_code,total_debt,credit_balance',
            'service:id,name,price,duration_minutes',
            'staff:id,name,title',
        ])
            ->whereDate('starts_at', $date)
            ->whereNotIn('status', ['cancelled', 'no_show'])
            ->orderBy('starts_at');
        DataScope::constrainQuery($appointmentQuery, $user, 'appointments');
        $appointments = $appointmentQuery->get();

        $waitMinutes = [];
        foreach ($appointments as $a) {
            if ($a->wait_started_at && $a->visit_started_at) {
                $waitMinutes[] = max(0, Carbon::parse($a->wait_started_at)->diffInMinutes(Carbon::parse($a->visit_started_at)));
            }
        }

        $resourceQuery = ClinicalResource::where('is_active', true);
        DataScope::constrainQuery($resourceQuery, $user, 'appointments');
        $resources = $resourceQuery->get();

        return response()->json([
            'date' => $date,
            'columns' => [
                'waiting' => $appointments->whereIn('queue_status', ['scheduled', 'waiting'])->values(),
                'in_visit' => $appointments->where('queue_status', 'in_visit')->values(),
                'ready_for_payment' => $appointments->where('queue_status', 'ready_for_payment')->values(),
                'completed' => $appointments->where('queue_status', 'completed')->values(),
            ],
            'stats' => [
                'total_today' => $appointments->count(),
                'avg_wait_minutes' => count($waitMinutes) > 0 ? (int) round(array_sum($waitMinutes) / count($waitMinutes)) : 0,
                'available_resources' => $resources->where('status', 'available')->count(),
                'occupied_resources' => $resources->where('status', 'occupied')->count(),
                'beds_available' => $resources->where('resource_type', 'bed')->where('status', 'available')->count(),
                'or_available' => $resources->where('resource_type', 'operating_room')->where('status', 'available')->count(),
            ],
        ]);
    }

    /**
     * Transition patient through live reception stages and auto-generate Proforma Invoice on `ready_for_payment`.
     */
    public function transition(Request $request, Appointment $appointment): JsonResponse
    {
        abort_unless(
            $request->user()?->can('reception.queue.manage') || $request->user()?->can('appointments.manage'),
            403,
            'شما مجوز تغییر وضعیت صف پذیرش را ندارید.'
        );

        DataScope::requireBranch($request->user(), $appointment->branch_id, 'appointments');

        $validated = $request->validate([
            'queue_status' => ['required', 'string', 'in:waiting,in_visit,ready_for_payment,completed'],
            'clinical_resource_id' => ['nullable', 'exists:clinical_resources,id'],
            'auto_create_proforma' => ['nullable', 'boolean'],
        ]);

        $target = $validated['queue_status'];
        $createdProforma = null;

        DB::transaction(function () use ($request, $appointment, $validated, $target, &$createdProforma): void {
            $updates = ['queue_status' => $target];

            if (! empty($validated['clinical_resource_id'])) {
                $resource = ClinicalResource::findOrFail($validated['clinical_resource_id']);
                DataScope::requireBranch($request->user(), $resource->branch_id, 'appointments', 'شما به منبع درمانی شعبه دیگر دسترسی ندارید.');
                $updates['clinical_resource_id'] = $validated['clinical_resource_id'];
            }

            if ($target === 'waiting') {
                $updates['checked_in_at'] = $appointment->checked_in_at ?? now();
                $updates['wait_started_at'] = $appointment->wait_started_at ?? now();
                $updates['status'] = 'confirmed';
            } elseif ($target === 'in_visit') {
                $updates['wait_started_at'] = $appointment->wait_started_at ?? now();
                $updates['visit_started_at'] = now();
                $resId = $updates['clinical_resource_id'] ?? $appointment->clinical_resource_id;
                if ($resId) {
                    ClinicalResource::whereKey($resId)->update([
                        'status' => 'occupied',
                        'current_appointment_id' => $appointment->id,
                    ]);
                }
            } elseif ($target === 'ready_for_payment') {
                if ($appointment->clinical_resource_id) {
                    ClinicalResource::whereKey($appointment->clinical_resource_id)->update([
                        'status' => 'cleaning',
                        'current_appointment_id' => null,
                    ]);
                }

                // Auto-create Proforma Invoice if none exists yet
                $shouldCreate = $validated['auto_create_proforma'] ?? true;
                if ($shouldCreate && ! Invoice::where('appointment_id', $appointment->id)->exists()) {
                    $service = $appointment->service;
                    $unitPrice = (int) round((string) ($appointment->price ?: ($service?->price ?? 0)));
                    $invNumber = 'PRF-'.now()->format('Ymd').'-'.str_pad((string) $appointment->id, 4, '0', STR_PAD_LEFT);

                    $createdProforma = Invoice::create([
                        'branch_id' => $appointment->branch_id ?? $request->user()->branch_id,
                        'invoice_number' => $invNumber,
                        'proforma_number' => $invNumber,
                        'contact_id' => $appointment->contact_id,
                        'appointment_id' => $appointment->id,
                        'status' => 'draft',
                        'type' => 'service',
                        'is_proforma' => true,
                        'issue_date' => now()->toDateString(),
                        'subtotal' => number_format($unitPrice, 2, '.', ''),
                        'discount_amount' => '0.00',
                        'tax_amount' => '0.00',
                        'total_amount' => number_format($unitPrice, 2, '.', ''),
                        'paid_amount' => '0.00',
                        'remaining_amount' => number_format($unitPrice, 2, '.', ''),
                        'currency' => (string) config('voicereach.module_defaults.billing.currency', 'IRT'),
                        'created_by' => $request->user()->id,
                    ]);

                    InvoiceItem::create([
                        'invoice_id' => $createdProforma->id,
                        'service_id' => $appointment->service_id,
                        'name' => $service?->name ?? 'خدمات ویزیت و درمان',
                        'quantity' => 1,
                        'unit_price' => number_format($unitPrice, 2, '.', ''),
                        'discount_percent' => 0,
                        'discount_amount' => 0,
                        'tax_percent' => 0,
                        'tax_amount' => 0,
                        'total_amount' => number_format($unitPrice, 2, '.', ''),
                    ]);
                }
            } elseif ($target === 'completed') {
                $updates['checked_out_at'] = now();
                $updates['status'] = 'completed';
                if ($appointment->clinical_resource_id) {
                    ClinicalResource::whereKey($appointment->clinical_resource_id)->update([
                        'status' => 'available',
                        'current_appointment_id' => null,
                    ]);
                }
            }

            $appointment->update($updates);
        });

        return response()->json([
            'message' => 'وضعیت صف پذیرش بیمار به‌روزرسانی شد.',
            'data' => $appointment->fresh(['contact:id,first_name,last_name', 'service:id,name', 'staff:id,name']),
            'proforma_invoice' => $createdProforma,
        ]);
    }

    /**
     * Atomically confirm an Appointment from a valid BookingSlotHold token (prevents overbooking & checks No-Show policy).
     */
    public function confirmFromHold(Request $request): JsonResponse
    {
        abort_unless(
            $request->user()?->can('appointments.manage') || $request->user()?->can('appointments.waitlist.manage'),
            403,
            'شما مجوز تایید نوبت از قفل موقت را ندارید.'
        );

        $validated = $request->validate([
            'hold_token' => ['required', 'string', 'max:64'],
            'contact_id' => ['required', 'exists:contacts,id'],
            'visit_type' => ['nullable', 'string', 'in:first_visit,follow_up,consultation,procedure'],
            'clinical_resource_id' => ['nullable', 'exists:clinical_resources,id'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $contact = Contact::findOrFail($validated['contact_id']);
        DataScope::requireBranch($request->user(), $contact->branch_id, 'contacts', 'شما به این مشتری دسترسی ندارید.');
        if ($contact->booking_restricted_until && Carbon::parse($contact->booking_restricted_until)->isFuture()) {
            return response()->json([
                'message' => 'به دلیل عدم حضورهای مکرر، رزرو جدید برای این بیمار به‌طور موقت محدود شده است (نیاز به بیعانه یا تایید مدیر).',
            ], 422);
        }

        $appointment = DB::transaction(function () use ($request, $validated): ?Appointment {
            $hold = BookingSlotHold::where('token', $validated['hold_token'])
                ->whereNull('consumed_at')
                ->where('expires_at', '>', now())
                ->lockForUpdate()
                ->first();

            if (! $hold) {
                return null;
            }

            // Verify the hold belongs to a staff member in the caller's branch
            $holdStaff = $hold->staff_id ? Staff::find($hold->staff_id) : null;
            $staffBranch = $holdStaff ? $holdStaff->user()->value('branch_id') : null;
            DataScope::requireBranch($request->user(), is_numeric($staffBranch) ? (int) $staffBranch : null, 'appointments');

            if (! empty($validated['clinical_resource_id'])) {
                $resource = ClinicalResource::findOrFail($validated['clinical_resource_id']);
                DataScope::requireBranch($request->user(), $resource->branch_id, 'appointments');

                $resourceBusy = Appointment::where('clinical_resource_id', $validated['clinical_resource_id'])
                    ->whereNotIn('status', ['cancelled', 'no_show'])
                    ->where('starts_at', '<', $hold->ends_at)
                    ->where('ends_at', '>', $hold->starts_at)
                    ->exists();
                if ($resourceBusy) {
                    abort(409, 'منبع درمانی انتخاب‌شده (اتاق/دستگاه/تخت/اتاق عمل) در این بازه اشغال است.');
                }
            }

            $hold->update(['consumed_at' => now()]);

            return Appointment::create([
                'branch_id' => DataScope::enforceBranchInput($request->user(), is_numeric($staffBranch) ? (int) $staffBranch : $request->user()->branch_id, 'appointments'),
                'contact_id' => $validated['contact_id'],
                'service_id' => $hold->service_id,
                'staff_id' => $hold->staff_id,
                'clinical_resource_id' => $validated['clinical_resource_id'] ?? null,
                'visit_type' => $validated['visit_type'] ?? 'consultation',
                'hold_token' => $hold->token,
                'starts_at' => $hold->starts_at,
                'ends_at' => $hold->ends_at,
                'duration_minutes' => max(10, Carbon::parse($hold->starts_at)->diffInMinutes(Carbon::parse($hold->ends_at))),
                'price' => $hold->service?->price ?? 0,
                'total_amount' => $hold->service?->price ?? 0,
                'status' => 'confirmed',
                'queue_status' => 'scheduled',
                'source' => 'online',
                'notes' => $validated['notes'] ?? null,
                'created_by' => $request->user()->id,
            ]);
        });

        if (! $appointment) {
            return response()->json([
                'message' => 'قفل موقت اسلات (SlotHold) منقضی شده یا قبلاً مصرف شده است.',
            ], 409);
        }

        $this->reminderScheduler->scheduleForAppointment($appointment);

        return response()->json([
            'message' => 'نوبت با موفقیت از قفل موقت اسلات تایید و ثبت شد.',
            'data' => $appointment->load(['contact:id,first_name,last_name', 'service:id,name', 'staff:id,name']),
        ], 201);
    }
}
