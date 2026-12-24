<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\BookingWaitlist;
use App\Models\Contact;
use App\Models\Invoice;
use App\Models\InvoiceInstallment;
use App\Models\Service;
use App\Models\ServiceCategory;
use App\Models\ServicePackage;
use App\Models\Staff;
use App\Services\Billing\InvoiceService;
use App\Services\Booking\BookingEngineV4Service;
use App\Support\DataScope;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use RuntimeException;

final class BookingV4Controller extends Controller
{
    public function __construct(
        private readonly BookingEngineV4Service $engine,
        private readonly InvoiceService $invoiceService
    ) {}

    public function slots(Request $request): JsonResponse
    {
        abort_unless($request->user()?->can('appointments.view'), 403, 'شما مجوز مشاهده نوبت‌ها را ندارید.');

        $validated = $request->validate([
            'service_id' => ['required', 'integer', 'exists:services,id'],
            'staff_id' => ['required', 'integer', 'exists:staff,id'],
            'date' => ['required', 'date'],
        ]);

        $service = Service::findOrFail($validated['service_id']);
        $staff = Staff::findOrFail($validated['staff_id']);
        DataScope::requireBranch($request->user(), $service->branch_id, 'appointments');
        DataScope::requireBranch($request->user(), $staff->branch_id, 'appointments');

        return response()->json(
            $this->engine->getAvailableSlots(
                (int) $validated['service_id'],
                (int) $validated['staff_id'],
                $validated['date']
            )
        );
    }

    public function policy(Request $request): JsonResponse
    {
        abort_unless($request->user()?->can('appointments.view'), 403, 'شما مجوز مشاهده نوبت‌ها را ندارید.');

        $validated = $request->validate([
            'service_id' => ['required', 'integer', 'exists:services,id'],
            'staff_id' => ['required', 'integer', 'exists:staff,id'],
            'date' => ['required', 'date'],
        ]);

        $service = Service::findOrFail($validated['service_id']);
        $staff = Staff::findOrFail($validated['staff_id']);
        DataScope::requireBranch($request->user(), $service->branch_id, 'appointments');
        DataScope::requireBranch($request->user(), $staff->branch_id, 'appointments');

        return response()->json(
            $this->engine->getPolicy((int) $validated['service_id'], (int) $validated['staff_id'], $validated['date'])
        );
    }

    public function createHold(Request $request): JsonResponse
    {
        abort_unless($request->user()?->can('appointments.manage'), 403, 'شما مجوز مدیریت نوبت‌ها را ندارید.');

        $validated = $request->validate([
            'service_id' => ['required', 'integer', 'exists:services,id'],
            'staff_id' => ['required', 'integer', 'exists:staff,id'],
            'starts_at' => ['required', 'date'],
            'contact_id' => ['nullable', 'integer', 'exists:contacts,id'],
            'ttl_minutes' => ['nullable', 'integer', 'min:1', 'max:30'],
        ]);

        $service = Service::findOrFail($validated['service_id']);
        $staff = Staff::findOrFail($validated['staff_id']);
        DataScope::requireBranch($request->user(), $service->branch_id, 'appointments');
        DataScope::requireBranch($request->user(), $staff->branch_id, 'appointments');
        if (! empty($validated['contact_id'])) {
            $contact = Contact::findOrFail($validated['contact_id']);
            DataScope::requireBranch($request->user(), $contact->branch_id, 'contacts');
        }

        try {
            $hold = $this->engine->createSlotHold(
                (int) $validated['service_id'],
                (int) $validated['staff_id'],
                $validated['starts_at'],
                $validated['contact_id'] ?? null,
                $request->user()?->id,
                (int) ($validated['ttl_minutes'] ?? 5)
            );

            return response()->json([
                'message' => 'اسلات زمانی به‌صورت موقت قفل (Hold) شد.',
                'data' => $hold,
            ], 201);
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 409);
        }
    }

    public function checkIn(Request $request, Appointment $appointment): JsonResponse
    {
        abort_unless(
            $request->user()?->can('appointments.manage') || $request->user()?->can('reception.queue.manage'),
            403,
            'شما مجوز ثبت ورود مراجع را ندارید.'
        );

        $this->authorize('update', $appointment);

        $appointment->update([
            'checked_in_at' => now(),
            'status' => $appointment->status === 'pending' ? 'confirmed' : $appointment->status,
        ]);

        return response()->json([
            'message' => 'ساعت ورود مراجع در پذیرش ثبت شد.',
            'data' => $appointment->fresh(),
        ]);
    }

    public function checkOut(Request $request, Appointment $appointment): JsonResponse
    {
        abort_unless(
            $request->user()?->can('appointments.manage') || $request->user()?->can('reception.queue.manage'),
            403,
            'شما مجوز ثبت خروج مراجع را ندارید.'
        );

        $this->authorize('update', $appointment);

        $appointment->update([
            'checked_out_at' => now(),
            'status' => 'completed',
        ]);

        return response()->json([
            'message' => 'ساعت خروج مراجع ثبت و نوبت تکمیل شد.',
            'data' => $appointment->fresh(),
        ]);
    }

    public function waitlists(Request $request): JsonResponse
    {
        abort_unless($request->user()?->can('appointments.view'), 403, 'شما مجوز مشاهده لیست انتظار را ندارید.');

        $query = BookingWaitlist::with([
            'contact:id,first_name,last_name,phone_primary',
            'service:id,name',
            'staff:id,name',
        ])->orderByDesc('priority')->orderBy('preferred_date')->latest();
        DataScope::constrainQuery($query, $request->user(), 'appointments');

        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }

        return response()->json(['data' => $query->get()]);
    }

    public function storeWaitlist(Request $request): JsonResponse
    {
        abort_unless(
            $request->user()?->can('appointments.waitlist.manage') || $request->user()?->can('appointments.manage'),
            403,
            'شما مجوز مدیریت لیست انتظار را ندارید.'
        );

        $validated = $request->validate([
            'contact_id' => ['required', 'exists:contacts,id'],
            'service_id' => ['required', 'exists:services,id'],
            'staff_id' => ['nullable', 'exists:staff,id'],
            'preferred_date' => ['required', 'date'],
            'preferred_time_window' => ['nullable', 'string', 'max:64'],
            'priority' => ['nullable', 'integer', 'min:0', 'max:10'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $contact = Contact::findOrFail($validated['contact_id']);
        DataScope::requireBranch($request->user(), $contact->branch_id, 'contacts');

        $service = Service::findOrFail($validated['service_id']);
        DataScope::requireBranch($request->user(), $service->branch_id, 'appointments');

        if (! empty($validated['staff_id'])) {
            $staff = Staff::findOrFail($validated['staff_id']);
            DataScope::requireBranch($request->user(), $staff->branch_id, 'appointments');
        }

        $entry = BookingWaitlist::create([
            ...$validated,
            'priority' => $validated['priority'] ?? 0,
            'branch_id' => $service->branch_id ?? $request->user()->branch_id,
            'status' => 'waiting',
        ]);

        return response()->json([
            'message' => 'مشتری با موفقیت در لیست انتظار ثبت شد.',
            'data' => $entry->load(['contact:id,first_name,last_name,phone_primary', 'service:id,name']),
        ], 201);
    }

    public function updateWaitlist(Request $request, BookingWaitlist $waitlist): JsonResponse
    {
        abort_unless(
            $request->user()?->can('appointments.waitlist.manage') || $request->user()?->can('appointments.manage'),
            403,
            'شما مجوز مدیریت لیست انتظار را ندارید.'
        );

        DataScope::requireBranch($request->user(), $waitlist->branch_id, 'appointments');

        $validated = $request->validate([
            'status' => ['required', 'in:waiting,notified,booked,cancelled'],
        ]);

        $waitlist->update([
            'status' => $validated['status'],
            'notified_at' => $validated['status'] === 'notified' ? now() : $waitlist->notified_at,
        ]);

        return response()->json(['message' => 'وضعیت لیست انتظار به‌روزرسانی شد.', 'data' => $waitlist->fresh()]);
    }

    public function categories(): JsonResponse
    {
        return response()->json([
            'data' => ServiceCategory::orderBy('sort_order')->get(),
        ]);
    }

    public function storeCategory(Request $request): JsonResponse
    {
        abort_unless(
            $request->user()?->can('services.manage') || $request->user()?->can('settings.manage'),
            403,
            'شما مجوز مدیریت دسته‌بندی خدمات را ندارید.'
        );

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'color' => ['nullable', 'string', 'max:24'],
        ]);

        $cat = ServiceCategory::create([
            'branch_id' => DataScope::enforceBranchInput($request->user(), $request->user()->branch_id, 'appointments'),
            'name' => $validated['name'],
            'color' => $validated['color'] ?? '#2563eb',
        ]);

        return response()->json(['message' => 'دسته‌بندی خدمت ایجاد شد.', 'data' => $cat], 201);
    }

    public function packages(): JsonResponse
    {
        $packagesQuery = ServicePackage::latest();
        DataScope::constrainQuery($packagesQuery, request()->user(), 'appointments');
        $packages = $packagesQuery->get()->map(fn (ServicePackage $p) => [
            ...$p->toArray(),
            'items' => $p->items(),
        ]);

        return response()->json(['data' => $packages]);
    }

    public function storePackage(Request $request): JsonResponse
    {
        abort_unless(
            $request->user()?->can('services.manage') || $request->user()?->can('settings.manage'),
            403,
            'شما مجوز مدیریت پکیج‌های خدمات را ندارید.'
        );

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string'],
            'discount_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.service_id' => ['required', 'exists:services,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0'],
        ]);

        $pkg = DB::transaction(function () use ($validated, $request): ServicePackage {
            // Exact integer-rial arithmetic (zero float drift)
            $subtotalMinor = 0;
            foreach ($validated['items'] as $item) {
                $unitMinor = (int) round((string) $item['unit_price']);
                $subtotalMinor += $unitMinor * ((int) $item['quantity']);
            }
            $discBasisPoints = (int) round(((float) ($validated['discount_percent'] ?? 0)) * 100);
            $discountMinor = intdiv($subtotalMinor * $discBasisPoints, 10000);
            $totalMinor = max(0, $subtotalMinor - $discountMinor);

            $package = ServicePackage::create([
                'branch_id' => DataScope::enforceBranchInput($request->user(), $request->user()->branch_id, 'appointments'),
                'name' => $validated['name'],
                'description' => $validated['description'] ?? null,
                'discount_percent' => number_format($discBasisPoints / 100, 2, '.', ''),
                'total_price' => number_format($totalMinor, 2, '.', ''),
            ]);

            foreach ($validated['items'] as $item) {
                DB::table('service_package_items')->insert([
                    'package_id' => $package->id,
                    'service_id' => $item['service_id'],
                    'quantity' => $item['quantity'],
                    'unit_price' => number_format((int) round((string) $item['unit_price']), 2, '.', ''),
                ]);
            }

            return $package;
        });

        return response()->json(['message' => 'پکیج خدمات با موفقیت ثبت شد.', 'data' => $pkg], 201);
    }

    /**
     * Convert a Proforma Invoice into an Official Finalized Invoice.
     */
    public function convertProforma(Request $request, Invoice $invoice): JsonResponse
    {
        abort_unless(
            $request->user()?->can('invoices.manage') || $request->user()?->can('invoices.convert_proforma'),
            403,
            'شما مجوز تبدیل پیش‌فاکتور را ندارید.'
        );

        $this->authorize('update', $invoice);

        if (! $invoice->is_proforma) {
            return response()->json(['message' => 'این سند از قبل فاکتور رسمی است.'], 422);
        }

        $converted = $this->invoiceService->convertProformaToOfficial($invoice, $request->user()?->id);

        return response()->json([
            'message' => "پیش‌فاکتور با موفقیت به فاکتور رسمی شماره {$converted->invoice_number} تبدیل شد.",
            'data' => $converted,
        ]);
    }

    /**
     * Generate an automated installment plan for an invoice's remaining amount.
     */
    public function generateInstallments(Request $request, Invoice $invoice): JsonResponse
    {
        abort_unless($request->user()?->can('invoices.manage'), 403, 'شما مجوز ایجاد اقساط را ندارید.');
        $this->authorize('update', $invoice);

        $validated = $request->validate([
            'count' => ['required', 'integer', 'min:2', 'max:36'],
            'first_due_date' => ['required', 'date'],
            'interval_days' => ['nullable', 'integer', 'min:7', 'max:90'],
        ]);

        // Exact integer-rial arithmetic (zero float drift)
        $remainingRaw = $invoice->remaining_amount > 0 ? $invoice->remaining_amount : $invoice->total_amount;
        $remainingMinor = (int) round((string) $remainingRaw);
        if ($remainingMinor <= 0) {
            return response()->json(['message' => 'مبلغ مانده برای تقسیط وجود ندارد.'], 422);
        }

        $count = (int) $validated['count'];
        $interval = (int) ($validated['interval_days'] ?? 30);
        $baseMinor = intdiv($remainingMinor, $count);
        $remainderMinor = $remainingMinor - ($baseMinor * $count);

        $created = DB::transaction(function () use ($invoice, $count, $interval, $baseMinor, $remainderMinor, $validated): array {
            InvoiceInstallment::where('invoice_id', $invoice->id)->where('status', 'pending')->delete();

            $rows = [];
            $due = Carbon::parse($validated['first_due_date']);
            for ($i = 1; $i <= $count; $i++) {
                $amountMinor = $i === $count ? ($baseMinor + $remainderMinor) : $baseMinor;
                $rows[] = InvoiceInstallment::create([
                    'invoice_id' => $invoice->id,
                    'installment_number' => $i,
                    'amount' => number_format($amountMinor, 2, '.', ''),
                    'due_date' => $due->toDateString(),
                    'status' => 'pending',
                ]);
                $due->addDays($interval);
            }

            return $rows;
        });

        return response()->json([
            'message' => "برنامه {$count} قسط برای فاکتور ایجاد شد.",
            'data' => $created,
        ], 201);
    }

    public function listInstallments(Request $request, Invoice $invoice): JsonResponse
    {
        abort_unless($request->user()?->can('invoices.view'), 403, 'شما مجوز مشاهده اقساط را ندارید.');
        $this->authorize('view', $invoice);

        return response()->json([
            'data' => InvoiceInstallment::where('invoice_id', $invoice->id)
                ->orderBy('installment_number')
                ->get(),
        ]);
    }
}
