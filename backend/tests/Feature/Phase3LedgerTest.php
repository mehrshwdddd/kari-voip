<?php

namespace Tests\Feature;

use App\Models\Contact;
use App\Models\Invoice;
use App\Models\JournalEntry;
use App\Models\Payment;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class Phase3LedgerTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    private Contact $contact;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);

        $this->owner = User::factory()->create(['status' => 'active']);
        $this->owner->assignRole('owner');

        $this->contact = Contact::create([
            'first_name' => 'مریم',
            'last_name' => 'کریمی',
            'phone_primary' => '09123334455',
        ]);
    }

    public function test_invoice_payment_and_cancel_post_balanced_double_entry_entries(): void
    {
        $invoiceResponse = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/invoices', [
                'contact_id' => $this->contact->id,
                'items' => [[
                    'name' => 'مشاوره تخصصی',
                    'quantity' => 1,
                    'unit_price' => 500000,
                    'discount_percent' => 10,
                    'tax_percent' => 9,
                ]],
            ])
            ->assertCreated();

        $invoiceId = (int) $invoiceResponse->json('invoice.id');
        $invoice = Invoice::findOrFail($invoiceId);

        $this->assertSame('490500.00', $invoice->total_amount);
        $this->assertSame('50000.00', $invoice->discount_amount);
        $this->assertSame('40500.00', $invoice->tax_amount);

        $issued = JournalEntry::with('lines.account')
            ->where('reference_type', 'invoice')
            ->where('reference_id', $invoiceId)
            ->firstOrFail();

        $this->assertSame('posted', $issued->status);
        $this->assertSame(4, $issued->lines->count());

        $byCode = $issued->lines->keyBy(fn ($line) => $line->account->code);
        $this->assertSame('490500.00', $byCode['1100']->debit);
        $this->assertSame('50000.00', $byCode['4900']->debit);
        $this->assertSame('500000.00', $byCode['4000']->credit);
        $this->assertSame('40500.00', $byCode['2200']->credit);

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/payment", [
                'amount' => 200000,
                'method' => 'card',
            ])
            ->assertCreated();

        $payment = Payment::where('invoice_id', $invoiceId)->firstOrFail();
        $paymentEntry = JournalEntry::with('lines.account')
            ->where('reference_type', 'payment')
            ->where('reference_id', $payment->id)
            ->firstOrFail();

        $paymentLines = $paymentEntry->lines->keyBy(fn ($line) => $line->account->code);
        $this->assertSame('200000.00', $paymentLines['1010']->debit);
        $this->assertSame('200000.00', $paymentLines['1100']->credit);

        $this->actingAs($this->owner, 'sanctum')
            ->deleteJson("/api/v1/invoices/{$invoiceId}")
            ->assertOk();

        $cancelEntry = JournalEntry::with('lines.account')
            ->where('reference_type', 'invoice_cancel')
            ->where('reference_id', $invoiceId)
            ->firstOrFail();

        $cancelLines = $cancelEntry->lines->keyBy(fn ($line) => $line->account->code);
        $this->assertSame('500000.00', $cancelLines['4000']->debit);
        $this->assertSame('40500.00', $cancelLines['2200']->debit);
        $this->assertSame('490500.00', $cancelLines['1100']->credit);
        $this->assertSame('50000.00', $cancelLines['4900']->credit);

        $trial = $this->actingAs($this->owner, 'sanctum')
            ->getJson('/api/v1/accounting/trial-balance')
            ->assertOk()
            ->json();

        $this->assertTrue($trial['balanced']);
        $this->assertEquals($trial['total_debit'], $trial['total_credit']);

        $balances = collect($trial['accounts'])->keyBy('code');
        $this->assertEquals(0, $balances['4000']['balance']);
        $this->assertEquals(0, $balances['2200']['balance']);
        $this->assertEquals(0, $balances['4900']['balance']);
        $this->assertEquals(200000, $balances['1010']['balance']);
        $this->assertEquals(-200000, $balances['1100']['balance']);

        // Repeated cancel must not create duplicate ledger entries.
        $this->actingAs($this->owner, 'sanctum')
            ->deleteJson("/api/v1/invoices/{$invoiceId}")
            ->assertOk();

        $this->assertSame(1, JournalEntry::where('reference_type', 'invoice_cancel')->where('reference_id', $invoiceId)->count());
        $this->assertSame(1, JournalEntry::where('reference_type', 'invoice')->where('reference_id', $invoiceId)->count());
    }

    public function test_manual_journal_entry_reversal_and_permissions(): void
    {
        $accounts = $this->actingAs($this->owner, 'sanctum')
            ->getJson('/api/v1/accounting/accounts')
            ->assertOk()
            ->json('data');

        $this->assertNotEmpty($accounts);

        $unbalanced = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/accounting/journal-entries', [
                'description' => 'سند نامتوازن',
                'lines' => [
                    ['code' => '1010', 'debit' => 100000, 'credit' => 0],
                    ['code' => '4000', 'debit' => 0, 'credit' => 90000],
                ],
            ])
            ->assertStatus(422);

        $this->assertArrayHasKey('lines', $unbalanced->json('errors'));

        $created = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/accounting/journal-entries', [
                'description' => 'واریز سرمایه اولیه',
                'lines' => [
                    ['code' => '1010', 'debit' => 100000, 'credit' => 0],
                    ['code' => '4000', 'debit' => 0, 'credit' => 100000],
                ],
            ])
            ->assertCreated();

        $entryId = (int) $created->json('data.id');

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/accounting/journal-entries/{$entryId}/reverse", [
                'reason' => 'اصلاح اشتباه ثبت',
            ])
            ->assertCreated();

        $this->assertSame('reversed', JournalEntry::findOrFail($entryId)->status);
        $this->assertSame(1, JournalEntry::where('reversal_of_id', $entryId)->count());

        $trial = $this->actingAs($this->owner, 'sanctum')
            ->getJson('/api/v1/accounting/trial-balance')
            ->assertOk()
            ->json();

        $this->assertTrue($trial['balanced']);
        $balances = collect($trial['accounts'])->keyBy('code');
        $this->assertEquals(0, $balances['1010']['balance']);
        $this->assertEquals(0, $balances['4000']['balance']);

        $receptionist = User::factory()->create(['status' => 'active']);
        $receptionist->assignRole('receptionist');

        $this->actingAs($receptionist, 'sanctum')
            ->postJson('/api/v1/accounting/journal-entries', [
                'description' => 'تلاش غیرمجاز',
                'lines' => [
                    ['code' => '1010', 'debit' => 1000, 'credit' => 0],
                    ['code' => '4000', 'debit' => 0, 'credit' => 1000],
                ],
            ])
            ->assertForbidden();
    }

    public function test_wallet_topup_posts_cash_and_wallet_liability_entry(): void
    {
        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/contacts/{$this->contact->id}/wallet/topup", [
                'amount' => 150000,
                'description' => 'شارژ کیف پول',
            ])
            ->assertOk();

        $entry = JournalEntry::with('lines.account')
            ->where('reference_type', 'wallet_topup')
            ->where('reference_id', $this->contact->id)
            ->firstOrFail();

        $lines = $entry->lines->keyBy(fn ($line) => $line->account->code);
        $this->assertSame('150000.00', $lines['1010']->debit);
        $this->assertSame('150000.00', $lines['2100']->credit);

        $trial = $this->actingAs($this->owner, 'sanctum')
            ->getJson('/api/v1/accounting/trial-balance')
            ->assertOk()
            ->json();

        $this->assertTrue($trial['balanced']);
        $balances = collect($trial['accounts'])->keyBy('code');
        $this->assertEquals(150000, $balances['1010']['balance']);
        $this->assertEquals(150000, $balances['2100']['balance']);
    }
}
