<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Call;
use App\Models\ClinicalResource;
use App\Models\Contact;
use App\Models\Invoice;
use App\Services\Medical\ClinicalSafetyGuardService;
use App\Services\Messaging\DomesticMessengerService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

final class MedicalIntelligenceController extends Controller
{
    public function __construct(
        private readonly ClinicalSafetyGuardService $safetyGuard,
        private readonly DomesticMessengerService $messenger
    ) {}

    /**
     * Compute all 8 Playbook Medical KPIs from real operational data.
     */
    public function kpis(Request $request): JsonResponse
    {
        Gate::authorize('view-reports');

        $from = $request->filled('from') ? Carbon::parse($request->string('from'))->startOfDay() : now()->subDays(30)->startOfDay();
        $to = $request->filled('to') ? Carbon::parse($request->string('to'))->endOfDay() : now()->endOfDay();

        // 1. Missed Call Rate
        $totalCalls = Call::whereBetween('created_at', [$from, $to])->count();
        $missedCalls = Call::whereBetween('created_at', [$from, $to])->where('status', 'missed')->count();
        $missedCallRate = $totalCalls > 0 ? round(($missedCalls / $totalCalls) * 100, 1) : 0.0;

        // 2. Booking Conversion (Appointments linked to a Call or Online/AI vs Total Calls)
        $appointments = Appointment::whereBetween('starts_at', [$from, $to])->get();
        $totalAppointments = $appointments->count();
        $callConvertedAppointments = $appointments->filter(fn ($a) => $a->call_id !== null || $a->source === 'call')->count();
        $bookingConversionRate = $totalCalls > 0
            ? min(100.0, round(($callConvertedAppointments / $totalCalls) * 100, 1))
            : 0.0;

        // 3. No-Show Rate
        $noShowCount = $appointments->where('status', 'no_show')->count();
        $noShowRate = $totalAppointments > 0 ? round(($noShowCount / $totalAppointments) * 100, 1) : 0.0;

        // 4. Slot & Clinical Resource Utilization
        $completedOrConfirmed = $appointments->whereIn('status', ['confirmed', 'completed'])->count();
        $resources = ClinicalResource::where('is_active', true)->get();
        $occupiedResources = $resources->where('status', 'occupied')->count();
        $slotUtilizationRate = $totalAppointments > 0 ? round(($completedOrConfirmed / $totalAppointments) * 100, 1) : 0.0;

        // 5. Patient Retention Rate (patients with >= 2 appointments)
        $distinctPatients = $appointments->pluck('contact_id')->filter()->unique()->count();
        $returningPatients = $appointments->groupBy('contact_id')->filter(fn ($g) => $g->count() >= 2)->count();
        $retentionRate = $distinctPatients > 0 ? round(($returningPatients / $distinctPatients) * 100, 1) : 0.0;

        // 6. Revenue per Patient & 8. Collection Rate (using integer rials)
        $invoices = Invoice::where('is_proforma', false)->whereBetween('created_at', [$from, $to])->get();
        $totalBilled = $invoices->sum(fn ($i) => (int) round((string) $i->total_amount));
        $totalCollected = $invoices->sum(fn ($i) => (int) round((string) $i->paid_amount));
        $totalPatientsCount = max(1, Contact::count());
        $revenuePerPatient = intdiv($totalCollected, $totalPatientsCount);
        $collectionRate = $totalBilled > 0 ? round(($totalCollected / $totalBilled) * 100, 1) : 0.0;

        // 7. Average Wait Time (minutes from wait_started_at / checked_in_at to visit_started_at)
        $waits = [];
        foreach ($appointments as $a) {
            $waitStart = $a->wait_started_at ?? $a->checked_in_at;
            if ($waitStart && $a->visit_started_at) {
                $waits[] = max(0, Carbon::parse($waitStart)->diffInMinutes(Carbon::parse($a->visit_started_at)));
            }
        }
        $avgWaitMinutes = count($waits) > 0 ? (int) round(array_sum($waits) / count($waits)) : 0;

        return response()->json([
            'period' => ['from' => $from->toDateString(), 'to' => $to->toDateString()],
            'kpis' => [
                'missed_call_rate' => $missedCallRate,
                'booking_conversion_rate' => $bookingConversionRate,
                'no_show_rate' => $noShowRate,
                'slot_utilization_rate' => $slotUtilizationRate,
                'patient_retention_rate' => $retentionRate,
                'revenue_per_patient' => $revenuePerPatient,
                'avg_wait_time_minutes' => $avgWaitMinutes,
                'collection_rate' => $collectionRate,
            ],
            'totals' => [
                'total_calls' => $totalCalls,
                'missed_calls' => $missedCalls,
                'total_appointments' => $totalAppointments,
                'total_billed' => $totalBilled,
                'total_collected' => $totalCollected,
                'resources_total' => $resources->count(),
                'resources_occupied' => $occupiedResources,
                'beds_available' => $resources->where('resource_type', 'bed')->where('status', 'available')->count(),
                'beds_total' => $resources->where('resource_type', 'bed')->count(),
                'or_available' => $resources->where('resource_type', 'operating_room')->where('status', 'available')->count(),
                'or_total' => $resources->where('resource_type', 'operating_room')->count(),
            ],
        ]);
    }

    public function aiSafetyCheck(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'max:2000'],
        ]);

        return response()->json([
            'data' => $this->safetyGuard->evaluate($validated['message']),
        ]);
    }

    public function sendDomesticMessenger(Request $request): JsonResponse
    {
        Gate::authorize('manage-messaging');

        $validated = $request->validate([
            'channel' => ['required', 'string', 'in:bale,eitaa'],
            'chat_id' => ['required', 'string', 'max:120'],
            'body' => ['required', 'string', 'max:2000'],
            'contact_id' => ['nullable', 'exists:contacts,id'],
            'bot_token' => ['nullable', 'string', 'max:255'],
        ]);

        $log = $this->messenger->send(
            $validated['channel'],
            $validated['chat_id'],
            $validated['body'],
            $validated['contact_id'] ?? null,
            $validated['bot_token'] ?? null
        );

        return response()->json([
            'message' => 'پیام از طریق پیام‌رسان داخلی ثبت و ارسال شد.',
            'data' => $log,
        ], 201);
    }
}
