<?php

namespace App\Http\Controllers\Api\V1;

use App\Events\AppointmentChanged;
use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Service;
use App\Models\Staff;
use App\Models\StaffSchedule;
use App\Services\Appointments\ReminderScheduler;
use App\Services\Billing\Money;
use App\Services\Booking\AppointmentCancellationService;
use App\Services\Booking\BookingEngineV4Service;
use App\Services\RBAC\PermissionCatalogService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class AppointmentController extends Controller
{
    public function __construct(
        private readonly BookingEngineV4Service $bookingEngine,
        private readonly ReminderScheduler $reminderScheduler,
        private readonly AppointmentCancellationService $cancellationService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Appointment::class);

        $user = $request->user();
        $query = Appointment::with([
            'contact:id,first_name,last_name,phone_primary,is_vip',
            'service:id,name,duration_minutes,price,color',
            'staff:id,name,title',
            'branch:id,name',
        ]);

        if ($user->branch_id && ! $user->hasRole('owner')) {
            $query->where(function ($q) use ($user) {
                $q->where('branch_id', $user->branch_id)->orWhereNull('branch_id');
            });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('staff_id')) {
            $query->where('staff_id', $request->integer('staff_id'));
        }

        if ($request->filled('service_id')) {
            $query->where('service_id', $request->integer('service_id'));
        }

        if ($request->filled('contact_id')) {
            $query->where('contact_id', $request->integer('contact_id'));
        }

        if ($request->filled('date')) {
            $query->whereDate('starts_at', $request->input('date'));
        }

        $appointments = $query->orderBy('starts_at')->paginate($this->perPage($request, 30));

        return response()->json($appointments);
    }

    public function availability(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Appointment::class);

        $validated = $request->validate([
            'staff_id' => ['required', 'exists:staff,id'],
            'service_id' => ['required', 'exists:services,id'],
            'date' => ['required', 'date'],
        ]);

        $staff = Staff::findOrFail($validated['staff_id']);
        $service = Service::findOrFail($validated['service_id']);
        $availability = $this->bookingEngine->getAvailableSlots($service->id, $staff->id, $validated['date']);

        return response()->json([
            'date' => $availability['date'],
            'staff_id' => $staff->id,
            'service_id' => $service->id,
            'is_closed' => $availability['is_closed'],
            'reason' => $availability['reason'],
            'slots' => $availability['slots'],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $this->authorize('create', Appointment::class);

        $validated = $request->validate([
            'contact_id' => ['required', 'exists:contacts,id'],
            'service_id' => ['required', 'exists:services,id'],
            'staff_id' => ['required', 'exists:staff,id'],
            'starts_at' => ['required', 'date'],
            'branch_id' => ['nullable', 'exists:branches,id'],
            'notes' => ['nullable', 'string'],
            'form_responses' => ['nullable', 'array'],
            'source' => ['nullable', 'string', 'in:call,online,manual,campaign'],
            'discount' => ['nullable', 'numeric', 'min:0'],
        ]);

        $staff = Staff::findOrFail($validated['staff_id']);
        $service = Service::findOrFail($validated['service_id']);
        $startsAt = Carbon::parse($validated['starts_at'], 'Asia/Tehran');

        $requestedDiscount = max(0, (float) ($validated['discount'] ?? 0));
        $servicePrice = (float) $service->price;
        if ($servicePrice > 0 && $requestedDiscount > 0) {
            $discountPercent = ($requestedDiscount / $servicePrice) * 100;
            if ($discountPercent > PermissionCatalogService::maxDiscountPercent($request->user()) + 0.001) {
                return response()->json([
                    'success' => false,
                    'message' => 'میزان تخفیف از سقف مجاز نقش کاربری شما بیشتر است.',
                ], 403);
            }
        }

        $result = DB::transaction(function () use ($staff, $service, $startsAt, $validated, $request) {
            // Real DB row lock serializes concurrent bookings for the same staff member.
            Staff::whereKey($staff->id)->lockForUpdate()->first();

            $check = $this->bookingEngine->checkSlot($staff, $service, $startsAt);
            if (! $check['available']) {
                return [
                    'conflict' => true,
                    'reason' => $check['reason'],
                ];
            }

            $duration = max(5, (int) ($service->duration_minutes ?: 30));
            $endsAt = $startsAt->copy()->addMinutes($duration);

            $priceMinor = Money::toMinor($service->price);
            $discountMinor = min($priceMinor, Money::toMinor($validated['discount'] ?? 0));
            $taxableMinor = max(0, $priceMinor - $discountMinor);
            $taxBps = (int) round(((float) config('voicereach.tax_percent', 9)) * 100);
            $taxMinor = intdiv($taxableMinor * $taxBps + 5000, 10000);
            $totalMinor = $taxableMinor + $taxMinor;

            $appointment = Appointment::create([
                'branch_id' => $validated['branch_id'] ?? $request->user()->branch_id,
                'contact_id' => $validated['contact_id'],
                'service_id' => $service->id,
                'staff_id' => $staff->id,
                'status' => 'confirmed',
                'starts_at' => $startsAt,
                'ends_at' => $endsAt,
                'duration_minutes' => $duration,
                'price' => Money::format($priceMinor),
                'discount' => Money::format($discountMinor),
                'tax' => Money::format($taxMinor),
                'total_amount' => Money::format($totalMinor),
                'paid_amount' => '0.00',
                'payment_status' => 'unpaid',
                'source' => $validated['source'] ?? 'manual',
                'created_by' => $request->user()->id,
                'notes' => $validated['notes'] ?? null,
                'form_responses' => $validated['form_responses'] ?? null,
            ]);

            $this->reminderScheduler->scheduleForAppointment($appointment);

            return [
                'conflict' => false,
                'appointment' => $appointment,
            ];
        });

        if ($result['conflict']) {
            return response()->json([
                'success' => false,
                'message' => $result['reason'],
            ], 422);
        }

        AppointmentChanged::dispatch($result['appointment']->id, $result['appointment']->branch_id, 'created');

        return response()->json([
            'success' => true,
            'message' => 'نوبت با موفقیت رزرو شد و یادآور پیامکی زمان‌بندی گردید.',
            'appointment' => $result['appointment']->load(['contact', 'service', 'staff', 'reminders']),
        ], 201);
    }

    public function show(Appointment $appointment): JsonResponse
    {
        $this->authorize('view', $appointment);

        return response()->json([
            'appointment' => $appointment->load(['contact', 'service', 'staff', 'branch', 'reminders']),
        ]);
    }

    public function update(Request $request, Appointment $appointment): JsonResponse
    {
        $this->authorize('update', $appointment);

        $validated = $request->validate([
            'starts_at' => ['sometimes', 'date'],
            'status' => ['sometimes', 'string', 'in:pending,confirmed,completed,cancelled,no_show,rescheduled'],
            'notes' => ['nullable', 'string'],
        ]);

        if (($validated['status'] ?? null) === 'cancelled') {
            $this->cancellationService->cancel($appointment, $validated['notes'] ?? null);
            AppointmentChanged::dispatch($appointment->id, $appointment->branch_id, 'cancelled');

            return response()->json([
                'success' => true,
                'message' => 'نوبت لغو شد و لیست انتظار اطلاع‌رسانی گردید.',
                'appointment' => $appointment->fresh()->load(['contact', 'service', 'staff']),
            ]);
        }

        $rescheduled = ! empty($validated['starts_at']);

        // Serialize the slot re-check and write in one transaction so two reschedules cannot claim the same slot.
        $outcome = DB::transaction(function () use ($appointment, $validated, $rescheduled) {
            $locked = Appointment::whereKey($appointment->id)->lockForUpdate()->firstOrFail();

            if ($rescheduled) {
                $newStartsAt = Carbon::parse($validated['starts_at'], 'Asia/Tehran');
                $staff = Staff::findOrFail($locked->staff_id);
                $service = Service::findOrFail($locked->service_id);
                Staff::whereKey($staff->id)->lockForUpdate()->first();

                $check = $this->bookingEngine->checkSlot($staff, $service, $newStartsAt, $locked->id);
                if (! $check['available']) {
                    return ['conflict' => true, 'reason' => $check['reason']];
                }

                $validated['starts_at'] = $newStartsAt;
                $validated['ends_at'] = $newStartsAt->copy()->addMinutes($locked->duration_minutes);
                $validated['status'] = $validated['status'] ?? 'rescheduled';
            }

            $locked->update($validated);

            if ($rescheduled) {
                $this->reminderScheduler->scheduleForAppointment($locked->fresh());
            }

            return ['conflict' => false, 'appointment' => $locked->fresh()];
        });

        if (! $outcome['conflict']) {
            AppointmentChanged::dispatch($outcome['appointment']->id, $outcome['appointment']->branch_id, $rescheduled ? 'rescheduled' : 'updated');
        }

        if ($outcome['conflict']) {
            return response()->json([
                'success' => false,
                'message' => $outcome['reason'],
            ], 422);
        }

        $appointment = $outcome['appointment'];

        return response()->json([
            'success' => true,
            'message' => 'اطلاعات نوبت به‌روزرسانی شد.',
            'appointment' => $appointment->load(['contact', 'service', 'staff']),
        ]);
    }

    public function destroy(Appointment $appointment): JsonResponse
    {
        $this->authorize('delete', $appointment);

        $this->cancellationService->cancel($appointment, null, true);

        return response()->json([
            'success' => true,
            'message' => 'نوبت لغو شد و لیست انتظار اطلاع‌رسانی گردید.',
        ]);
    }

    public function confirm(Appointment $appointment): JsonResponse
    {
        $this->authorize('update', $appointment);

        $appointment->update(['status' => 'confirmed']);
        AppointmentChanged::dispatch($appointment->id, $appointment->branch_id, 'confirmed');

        return response()->json([
            'success' => true,
            'message' => 'نوبت تایید شد.',
            'appointment' => $appointment,
        ]);
    }

    public function complete(Appointment $appointment): JsonResponse
    {
        $this->authorize('update', $appointment);

        $appointment->update(['status' => 'completed']);
        AppointmentChanged::dispatch($appointment->id, $appointment->branch_id, 'completed');

        return response()->json([
            'success' => true,
            'message' => 'نوبت با موفقیت انجام و تکمیل شد.',
            'appointment' => $appointment,
        ]);
    }

    public function noShow(Appointment $appointment): JsonResponse
    {
        $this->authorize('update', $appointment);

        $appointment->update(['status' => 'no_show']);
        AppointmentChanged::dispatch($appointment->id, $appointment->branch_id, 'no_show');

        return response()->json([
            'success' => true,
            'message' => 'وضعیت عدم حضور مراجع ثبت گردید.',
            'appointment' => $appointment,
        ]);
    }

    public function services(): JsonResponse
    {
        return response()->json([
            'services' => Service::where('is_active', true)->orderBy('id')->get(),
        ]);
    }

    public function storeService(Request $request): JsonResponse
    {
        $this->authorize('create', Appointment::class);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'duration_minutes' => ['required', 'integer', 'min:5', 'max:480'],
            'buffer_minutes' => ['nullable', 'integer', 'min:0', 'max:120'],
            'buffer_before_minutes' => ['nullable', 'integer', 'min:0', 'max:120'],
            'buffer_after_minutes' => ['nullable', 'integer', 'min:0', 'max:120'],
            'capacity_per_slot' => ['nullable', 'integer', 'min:1', 'max:100'],
            'capacity_per_day' => ['nullable', 'integer', 'min:1', 'max:500'],
            'booking_form_schema' => ['nullable', 'array', 'max:20'],
            'booking_form_schema.*.label' => ['required', 'string', 'max:120'],
            'booking_form_schema.*.type' => ['required', 'string', 'in:text,textarea,number,select,checkbox'],
            'booking_form_schema.*.required' => ['nullable', 'boolean'],
            'booking_form_schema.*.options' => ['nullable', 'array'],
            'price' => ['required', 'numeric', 'min:0'],
            'color' => ['nullable', 'string', 'max:20'],
        ]);

        $service = Service::create([
            'branch_id' => $request->user()->branch_id,
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'duration_minutes' => $validated['duration_minutes'],
            'buffer_minutes' => $validated['buffer_minutes'] ?? 10,
            'buffer_before_minutes' => $validated['buffer_before_minutes'] ?? 0,
            'buffer_after_minutes' => $validated['buffer_after_minutes'] ?? ($validated['buffer_minutes'] ?? 10),
            'capacity_per_slot' => $validated['capacity_per_slot'] ?? 1,
            'capacity_per_day' => $validated['capacity_per_day'] ?? null,
            'booking_form_schema' => $validated['booking_form_schema'] ?? null,
            'price' => $validated['price'],
            'color' => $validated['color'] ?? '#3B82F6',
            'is_active' => true,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'خدمت جدید با موفقیت تعریف شد.',
            'service' => $service,
        ], 201);
    }

    public function staff(): JsonResponse
    {
        return response()->json([
            'staff' => Staff::with('schedules')->where('is_active', true)->orderBy('id')->get(),
        ]);
    }

    public function storeStaff(Request $request): JsonResponse
    {
        $this->authorize('create', Appointment::class);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'title' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email'],
        ]);

        $staff = Staff::create([
            'branch_id' => $request->user()->branch_id,
            'name' => $validated['name'],
            'title' => $validated['title'] ?? 'کارشناس / پزشک',
            'phone' => $validated['phone'] ?? null,
            'email' => $validated['email'] ?? null,
            'is_active' => true,
        ]);

        $days = ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday'];
        foreach ($days as $day) {
            StaffSchedule::create([
                'staff_id' => $staff->id,
                'day_of_week' => $day,
                'start_time' => '09:00',
                'end_time' => '17:00',
                'is_working' => true,
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => 'کارشناس جدید همراه با برنامه کاری هفتگی ثبت شد.',
            'staff' => $staff->load('schedules'),
        ], 201);
    }

    public function staffSchedule(Staff $staff): JsonResponse
    {
        return response()->json([
            'staff' => $staff,
            'schedules' => $staff->schedules,
            'breaks' => $staff->breaks,
        ]);
    }

    public function updateStaffSchedule(Request $request, Staff $staff): JsonResponse
    {
        $this->authorize('create', Appointment::class);

        $validated = $request->validate([
            'schedules' => ['required', 'array'],
            'schedules.*.day_of_week' => ['required', 'string'],
            'schedules.*.start_time' => ['required', 'string'],
            'schedules.*.end_time' => ['required', 'string'],
            'schedules.*.is_working' => ['required', 'boolean'],
        ]);

        foreach ($validated['schedules'] as $sched) {
            StaffSchedule::updateOrCreate(
                [
                    'staff_id' => $staff->id,
                    'day_of_week' => strtolower($sched['day_of_week']),
                ],
                [
                    'start_time' => $sched['start_time'],
                    'end_time' => $sched['end_time'],
                    'is_working' => $sched['is_working'],
                ]
            );
        }

        return response()->json([
            'success' => true,
            'message' => 'برنامه کاری کارشناس ذخیره شد.',
            'schedules' => $staff->schedules()->get(),
        ]);
    }
}
