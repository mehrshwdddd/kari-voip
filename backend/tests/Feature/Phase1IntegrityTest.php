<?php

namespace Tests\Feature;

use App\Models\AccountingLog;
use App\Models\Appointment;
use App\Models\Contact;
use App\Models\Invoice;
use App\Models\MessageLog;
use App\Models\Payment;
use App\Models\Service;
use App\Models\Staff;
use App\Models\StaffSchedule;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

final class Phase1IntegrityTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);

        $this->owner = User::factory()->create(['status' => 'active']);
        $this->owner->assignRole('owner');
    }

    public function test_appointment_availability_and_booking_share_one_engine_and_block_active_holds(): void
    {
        $contact = Contact::create([
            'first_name' => 'مریم',
            'last_name' => 'کریمی',
            'phone_primary' => '09120001111',
        ]);

        $service = Service::create([
            'name' => 'ویزیت عمومی',
            'duration_minutes' => 30,
            'buffer_minutes' => 10,
            'price' => 500000,
            'is_active' => true,
        ]);

        $staff = Staff::create(['name' => 'دکتر رضایی', 'title' => 'پزشک', 'is_active' => true]);

        StaffSchedule::create([
            'staff_id' => $staff->id,
            'day_of_week' => 'saturday',
            'start_time' => '09:00',
            'end_time' => '17:00',
            'is_working' => true,
        ]);

        $date = '2026-11-21';

        $legacySlots = $this->actingAs($this->owner, 'sanctum')
            ->getJson("/api/v1/appointments/availability?staff_id={$staff->id}&service_id={$service->id}&date={$date}")
            ->assertOk()
            ->json('slots');

        $v4Slots = $this->actingAs($this->owner, 'sanctum')
            ->getJson("/api/v1/booking-v4/slots?service_id={$service->id}&staff_id={$staff->id}&date={$date}")
            ->assertOk()
            ->json('slots');

        $this->assertNotEmpty($legacySlots);
        $this->assertSame(
            array_column($v4Slots, 'starts_at'),
            array_column($legacySlots, 'starts_at')
        );
        $this->assertSame(
            array_column($v4Slots, 'available'),
            array_column($legacySlots, 'available')
        );

        $firstSlot = $v4Slots[0]['starts_at'];

        // Hold the first slot via Booking v4.
        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/booking-v4/holds', [
                'service_id' => $service->id,
                'staff_id' => $staff->id,
                'starts_at' => $firstSlot,
                'contact_id' => $contact->id,
            ])
            ->assertCreated();

        // Regular appointment endpoint must see the same hold and reject booking it.
        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/appointments', [
                'contact_id' => $contact->id,
                'service_id' => $service->id,
                'staff_id' => $staff->id,
                'starts_at' => $firstSlot,
            ])
            ->assertStatus(422);

        $this->assertSame(0, Appointment::count());
    }

    public function test_payments_use_integer_math_block_overpayment_and_cancelled_invoices_reverse_ledger(): void
    {
        $contact = Contact::create([
            'first_name' => 'کیان',
            'last_name' => 'افشار',
            'phone_primary' => '09125550101',
            'credit_balance' => 0,
            'total_debt' => 0,
        ]);

        $createRes = $this->actingAs($this->owner, 'sanctum')->postJson('/api/v1/invoices', [
            'contact_id' => $contact->id,
            'items' => [
                [
                    'name' => 'خدمت تست',
                    'quantity' => 1,
                    'unit_price' => 1000000,
                    'discount_percent' => 0,
                    'tax_percent' => 0,
                ],
            ],
        ])->assertCreated();

        $invoiceId = (int) $createRes->json('invoice.id');
        $this->assertSame('IRT', $createRes->json('invoice.currency'));
        $this->assertEquals(1000000.0, (float) $createRes->json('invoice.total_amount'));

        // Overpayment is rejected without changing balances.
        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/payment", [
                'amount' => 1100000,
                'method' => 'card',
            ])
            ->assertStatus(422);

        $this->assertEquals(1000000.0, (float) $contact->fresh()->total_debt);
        $this->assertSame(0, Payment::count());

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/payment", [
                'amount' => 400000,
                'method' => 'card',
            ])
            ->assertCreated()
            ->assertJsonPath('invoice.status', 'partial');

        // Another overpayment beyond remaining 600,000 is rejected.
        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/payment", [
                'amount' => 600000.01,
                'method' => 'card',
            ])
            ->assertStatus(422);

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/payment", [
                'amount' => 600000,
                'method' => 'card',
            ])
            ->assertCreated()
            ->assertJsonPath('invoice.status', 'paid');

        $this->assertEquals(0.0, (float) $contact->fresh()->total_debt);

        // Extra payment on a paid invoice is rejected.
        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/payment", [
                'amount' => 1,
                'method' => 'cash',
            ])
            ->assertStatus(422);

        // Cancelled invoice reverses the unpaid balance in the ledger and rejects new payments.
        $contact2 = Contact::create([
            'first_name' => 'نگار',
            'last_name' => 'حسینی',
            'phone_primary' => '09125550102',
            'credit_balance' => 0,
            'total_debt' => 0,
        ]);

        $create2 = $this->actingAs($this->owner, 'sanctum')->postJson('/api/v1/invoices', [
            'contact_id' => $contact2->id,
            'items' => [
                [
                    'name' => 'خدمت لغوشدنی',
                    'quantity' => 1,
                    'unit_price' => 500000,
                    'discount_percent' => 0,
                    'tax_percent' => 0,
                ],
            ],
        ])->assertCreated();

        $invoice2Id = (int) $create2->json('invoice.id');
        $this->assertEquals(500000.0, (float) $contact2->fresh()->total_debt);

        $this->actingAs($this->owner, 'sanctum')
            ->deleteJson("/api/v1/invoices/{$invoice2Id}")
            ->assertOk()
            ->assertJsonPath('invoice.status', 'cancelled');

        $this->assertEquals(0.0, (float) $contact2->fresh()->total_debt);
        $this->assertDatabaseHas('accounting_logs', [
            'reference_type' => 'invoice_cancel',
            'reference_id' => $invoice2Id,
            'debit' => 0,
            'credit' => 500000,
        ]);

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoice2Id}/payment", [
                'amount' => 100000,
                'method' => 'cash',
            ])
            ->assertStatus(422);

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoice2Id}/payment-link", ['gateway' => 'zarinpal'])
            ->assertStatus(422);
    }

    public function test_proforma_conversion_records_ledger_debit(): void
    {
        $contact = Contact::create([
            'first_name' => 'سارا',
            'last_name' => 'کاظمی',
            'phone_primary' => '09125550103',
            'total_debt' => 0,
        ]);

        $proforma = Invoice::create([
            'invoice_number' => 'PRF-P1-0001',
            'proforma_number' => 'PRF-P1-0001',
            'contact_id' => $contact->id,
            'status' => 'draft',
            'type' => 'service',
            'is_proforma' => true,
            'issue_date' => now()->toDateString(),
            'total_amount' => 3000000,
            'remaining_amount' => 3000000,
        ]);

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$proforma->id}/convert-proforma")
            ->assertOk()
            ->assertJsonPath('data.is_proforma', false);

        $this->assertEquals(3000000.0, (float) $contact->fresh()->total_debt);
        $this->assertDatabaseHas('accounting_logs', [
            'reference_type' => 'invoice',
            'reference_id' => $proforma->id,
            'debit' => 3000000,
        ]);
    }

    public function test_zarinpal_payment_link_and_callback_verification_is_idempotent(): void
    {
        config()->set('services.payment_gateways.zarinpal.merchant_id', 'merchant-test');
        config()->set('services.payment_gateways.zarinpal.sandbox', true);

        Http::fake([
            'https://sandbox.zarinpal.com/pg/v4/payment/request.json' => Http::response([
                'data' => ['code' => 100, 'message' => 'Success', 'authority' => 'A00000000000000000000000000000123456'],
                'errors' => [],
            ], 200),
            'https://sandbox.zarinpal.com/pg/v4/payment/verify.json' => Http::response([
                'data' => ['code' => 100, 'ref_id' => 987654321, 'card_pan' => '6037****1234'],
                'errors' => [],
            ], 200),
        ]);

        $contact = Contact::create([
            'first_name' => 'علی',
            'last_name' => 'رضایی',
            'phone_primary' => '09125550104',
            'total_debt' => 0,
        ]);

        $invoiceRes = $this->actingAs($this->owner, 'sanctum')->postJson('/api/v1/invoices', [
            'contact_id' => $contact->id,
            'items' => [
                [
                    'name' => 'پرداخت آنلاین',
                    'quantity' => 1,
                    'unit_price' => 100000,
                    'discount_percent' => 0,
                    'tax_percent' => 0,
                ],
            ],
        ])->assertCreated();

        $invoiceId = (int) $invoiceRes->json('invoice.id');

        $linkRes = $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/payment-link", ['gateway' => 'zarinpal'])
            ->assertOk()
            ->assertJsonPath('payment_link.gateway', 'zarinpal')
            ->assertJsonPath('payment_link.authority', 'A00000000000000000000000000000123456')
            ->assertJsonPath('payment_link.amount_rial', 1000000);

        $this->assertStringContainsString(
            'A00000000000000000000000000000123456',
            (string) $linkRes->json('payment_link.payment_url')
        );
        $this->assertDatabaseHas('payments', [
            'invoice_id' => $invoiceId,
            'method' => 'gateway',
            'gateway_name' => 'zarinpal',
            'gateway_ref' => 'A00000000000000000000000000000123456',
            'status' => 'pending',
        ]);

        $callback = $this->postJson('/api/v1/payments/gateway/zarinpal/callback', [
            'Authority' => 'A00000000000000000000000000000123456',
            'Status' => 'OK',
        ])->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('already_verified', false);

        $paymentId = (int) $callback->json('payment.id');

        $this->assertSame('paid', Invoice::find($invoiceId)->status);
        $this->assertEquals(0.0, (float) $contact->fresh()->total_debt);
        $this->assertDatabaseHas('payments', [
            'id' => $paymentId,
            'status' => 'completed',
        ]);
        $this->assertSame(1, AccountingLog::where('reference_type', 'payment')->where('reference_id', $paymentId)->count());

        // Replaying the callback must not create another payment or ledger line.
        $this->postJson('/api/v1/payments/gateway/zarinpal/callback', [
            'Authority' => 'A00000000000000000000000000000123456',
            'Status' => 'OK',
        ])->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('already_verified', true);

        $this->assertSame(1, Payment::where('invoice_id', $invoiceId)->count());
        $this->assertSame(1, AccountingLog::where('reference_type', 'payment')->where('reference_id', $paymentId)->count());
    }

    public function test_idpay_payment_link_and_callback_verification(): void
    {
        config()->set('services.payment_gateways.idpay.api_key', 'idpay-test-key');
        config()->set('services.payment_gateways.idpay.sandbox', true);

        Http::fake([
            'https://api.idpay.ir/v1.1/payment' => Http::response([
                'id' => 'idpay-order-123',
                'link' => 'https://idpay.ir/p/ws/idpay-order-123',
            ], 201),
            'https://api.idpay.ir/v1.1/payment/verify' => Http::response([
                'status' => 100,
                'track_id' => 555444,
                'amount' => 500000,
                'card_no' => '603799******1234',
            ], 200),
        ]);

        $contact = Contact::create([
            'first_name' => 'هدی',
            'last_name' => 'نوری',
            'phone_primary' => '09125550105',
            'total_debt' => 0,
        ]);

        $invoiceRes = $this->actingAs($this->owner, 'sanctum')->postJson('/api/v1/invoices', [
            'contact_id' => $contact->id,
            'items' => [
                [
                    'name' => 'پرداخت آیدی‌پی',
                    'quantity' => 1,
                    'unit_price' => 50000,
                    'discount_percent' => 0,
                    'tax_percent' => 0,
                ],
            ],
        ])->assertCreated();

        $invoiceId = (int) $invoiceRes->json('invoice.id');

        $payment = Payment::create([
            'invoice_id' => $invoiceId,
            'contact_id' => $contact->id,
            'amount' => '50000.00',
            'method' => 'gateway',
            'gateway_name' => 'idpay',
            'gateway_ref' => 'idpay-order-123',
            'status' => 'pending',
        ]);

        $this->postJson('/api/v1/payments/gateway/idpay/callback', [
            'id' => 'idpay-order-123',
            'order_id' => $payment->uuid,
            'status' => 10,
        ])->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('already_verified', false);

        $this->assertSame('paid', Invoice::find($invoiceId)->status);
        $this->assertSame('completed', $payment->fresh()->status);
        $this->assertEquals(0.0, (float) $contact->fresh()->total_debt);
    }

    public function test_portal_otp_finds_contact_by_secondary_phone_json(): void
    {
        Queue::fake();

        Contact::create([
            'first_name' => 'مهدی',
            'last_name' => 'اکبری',
            'phone_primary' => '09121110000',
            'phone_secondary' => ['09123334455', '02188990011'],
        ]);

        $res = $this->postJson('/api/v1/portal/otp/request', [
            'phone' => '09123334455',
        ])->assertOk();

        $code = (string) $res->json('debug_otp');
        $this->assertSame(6, strlen($code));

        $this->postJson('/api/v1/portal/otp/verify', [
            'phone' => '09123334455',
            'code' => $code,
        ])->assertOk()
            ->assertJsonPath('contact.phone_primary', '09121110000');
    }

    public function test_ivr_enforces_clinical_safety_guard_and_financial_otp_verification(): void
    {
        $contact = Contact::create([
            'first_name' => 'رضا',
            'last_name' => 'محمدی',
            'phone_primary' => '09125556677',
            'total_debt' => 450000,
            'credit_balance' => 12000,
        ]);

        // Emergency symptom -> immediate human handoff, no appointment created.
        $emergency = $this->actingAs($this->owner, 'sanctum')->postJson('/api/v1/ivr/simulate', [
            'caller_number' => '09125556677',
            'utterance' => 'درد قفسه سینه و تنگی نفس شدید دارم',
        ])->assertOk();

        $emergency->assertJsonPath('simulation.intent', 'emergency_handoff')
            ->assertJsonPath('simulation.safety_guard.safe_for_ai', false);
        $this->assertStringContainsString('۱۱۵', (string) $emergency->json('simulation.reply_text'));
        $this->assertSame(0, Appointment::count());

        // Medical advice request must be blocked.
        $this->actingAs($this->owner, 'sanctum')->postJson('/api/v1/ivr/simulate', [
            'caller_number' => '09125556677',
            'utterance' => 'چه دارویی بخورم برای عفونت؟',
        ])->assertOk()
            ->assertJsonPath('simulation.intent', 'clinical_advice_blocked')
            ->assertJsonPath('simulation.safety_guard.safe_for_ai', false);

        // Financial inquiry must not disclose debt before OTP verification.
        $first = $this->actingAs($this->owner, 'sanctum')->postJson('/api/v1/ivr/simulate', [
            'caller_number' => '09125556677',
            'utterance' => 'مانده بدهی من چقدر است؟',
        ])->assertOk();

        $first->assertJsonPath('simulation.intent', 'billing_inquiry')
            ->assertJsonPath('simulation.otp_required', true);
        $this->assertStringNotContainsString('450,000', (string) $first->json('simulation.reply_text'));

        $log = MessageLog::where('to_address', '09125556677')
            ->where('reference_type', 'ivr_finance_otp')
            ->latest('id')
            ->firstOrFail();
        $this->assertSame(1, preg_match('/(\d{6})/', (string) $log->body, $matches));
        $otp = $matches[1];

        // Wrong code does not reveal financial data.
        $wrong = $this->actingAs($this->owner, 'sanctum')->postJson('/api/v1/ivr/simulate', [
            'caller_number' => '09125556677',
            'utterance' => 'مانده بدهی من چقدر است؟',
            'session_key' => (string) $first->json('simulation.session_key'),
            'verified_pin' => '000000',
        ])->assertOk();
        $this->assertStringNotContainsString('450,000', (string) $wrong->json('simulation.reply_text'));

        // Correct OTP reveals the financial data.
        $verified = $this->actingAs($this->owner, 'sanctum')->postJson('/api/v1/ivr/simulate', [
            'caller_number' => '09125556677',
            'utterance' => 'مانده بدهی من چقدر است؟',
            'session_key' => (string) $first->json('simulation.session_key'),
            'verified_pin' => $otp,
        ])->assertOk();

        $this->assertStringContainsString('450,000', (string) $verified->json('simulation.reply_text'));
        $this->assertStringContainsString('12,000', (string) $verified->json('simulation.reply_text'));
    }
}
