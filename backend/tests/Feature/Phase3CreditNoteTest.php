<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\Cheque;
use App\Models\Contact;
use App\Models\CreditNote;
use App\Models\Invoice;
use App\Models\JournalEntry;
use App\Models\Payment;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class Phase3CreditNoteTest extends TestCase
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
            'first_name' => 'نگار',
            'last_name' => 'موسوی',
            'phone_primary' => '09127778899',
        ]);
    }

    public function test_credit_note_refunds_paid_amount_to_wallet_and_posts_balanced_ledger_entry(): void
    {
        $invoiceId = $this->createPaidInvoice(500000, 300000);

        $response = $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/credit-notes", [
                'amount' => 100000,
                'reason' => 'رضایت مشتری از خدمات',
                'refund_method' => 'wallet',
            ])
            ->assertCreated();

        $creditNote = CreditNote::findOrFail((int) $response->json('credit_note.id'));
        $this->assertStringStartsWith('CN-', (string) $creditNote->credit_note_number);
        $this->assertSame('active', $creditNote->status);
        $this->assertSame('wallet', $creditNote->refund_method);
        $this->assertNotNull($creditNote->refunded_at);
        $this->assertEquals(100000, (float) $creditNote->amount);

        $this->assertEquals(100000, (float) $this->contact->fresh()->credit_balance);

        $invoice = Invoice::findOrFail($invoiceId);
        $this->assertEquals(300000, (float) $invoice->paid_amount);
        $this->assertEquals(200000, (float) $invoice->remaining_amount);

        $entry = JournalEntry::with('lines.account')
            ->where('reference_type', 'credit_note')
            ->where('reference_id', $creditNote->id)
            ->firstOrFail();

        $lines = $entry->lines->keyBy(fn ($line) => $line->account->code);
        $this->assertSame('100000.00', $lines['4910']->debit);
        $this->assertSame('100000.00', $lines['2100']->credit);

        $trial = $this->actingAs($this->owner, 'sanctum')
            ->getJson('/api/v1/accounting/trial-balance')
            ->assertOk()
            ->json();
        $this->assertTrue($trial['balanced']);
    }

    public function test_cash_refund_credit_note_limits_listing_and_permissions(): void
    {
        $invoiceId = $this->createPaidInvoice(500000, 300000);

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/credit-notes", [
                'amount' => 100000,
                'reason' => 'بازپرداخت اول',
                'refund_method' => 'wallet',
            ])
            ->assertCreated();

        // Only 200000 of the paid amount is still refundable.
        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/credit-notes", [
                'amount' => 250000,
                'reason' => 'بیش از مبلغ قابل بازپرداخت',
                'refund_method' => 'cash',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('amount');

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/credit-notes", [
                'amount' => 0,
                'refund_method' => 'cash',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('amount');

        $cashResponse = $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/credit-notes", [
                'amount' => 50000,
                'reason' => 'بازپرداخت نقدی',
                'refund_method' => 'cash',
            ])
            ->assertCreated();

        $cashNoteId = (int) $cashResponse->json('credit_note.id');

        // Wallet balance only changed for the wallet refund, not the cash refund.
        $this->assertEquals(100000, (float) $this->contact->fresh()->credit_balance);

        $cashEntry = JournalEntry::with('lines.account')
            ->where('reference_type', 'credit_note')
            ->where('reference_id', $cashNoteId)
            ->firstOrFail();
        $cashLines = $cashEntry->lines->keyBy(fn ($line) => $line->account->code);
        $this->assertSame('50000.00', $cashLines['4910']->debit);
        $this->assertSame('50000.00', $cashLines['1010']->credit);

        $list = $this->actingAs($this->owner, 'sanctum')
            ->getJson("/api/v1/invoices/{$invoiceId}/credit-notes")
            ->assertOk()
            ->json();
        $this->assertSame(2, $list['total']);

        $all = $this->actingAs($this->owner, 'sanctum')
            ->getJson('/api/v1/credit-notes?contact_id='.$this->contact->id)
            ->assertOk()
            ->json();
        $this->assertSame(2, $all['total']);

        $receptionist = User::factory()->create(['status' => 'active']);
        $receptionist->assignRole('receptionist');

        $this->actingAs($receptionist, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/credit-notes", [
                'amount' => 1000,
                'refund_method' => 'wallet',
            ])
            ->assertForbidden();

        $trial = $this->actingAs($this->owner, 'sanctum')
            ->getJson('/api/v1/accounting/trial-balance')
            ->assertOk()
            ->json();
        $this->assertTrue($trial['balanced']);
    }

    public function test_only_users_with_manage_or_refund_permission_can_issue_credit_notes(): void
    {
        $invoiceId = $this->createPaidInvoice(500000, 300000);

        // View-only invoice access (branch_manager role has invoices.view, not invoices.manage).
        $branchManager = User::factory()->create(['status' => 'active']);
        $branchManager->assignRole('branch_manager');

        $this->actingAs($branchManager, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/credit-notes", [
                'amount' => 10000,
                'refund_method' => 'wallet',
            ])
            ->assertForbidden();

        // Direct invoices.view permission alone must also be rejected.
        $viewer = User::factory()->create(['status' => 'active']);
        $viewer->givePermissionTo('invoices.view');

        $this->actingAs($viewer, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/credit-notes", [
                'amount' => 10000,
                'refund_method' => 'wallet',
            ])
            ->assertForbidden();

        // Accountant has invoices.manage and can issue the refund.
        $accountant = User::factory()->create(['status' => 'active']);
        $accountant->assignRole('accountant');

        $this->actingAs($accountant, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/credit-notes", [
                'amount' => 10000,
                'refund_method' => 'wallet',
            ])
            ->assertCreated();

        $this->assertSame(1, CreditNote::where('invoice_id', $invoiceId)->count());
        $this->assertEquals(10000, (float) $this->contact->fresh()->credit_balance);

        // Branch boundary is still enforced.
        $branchOne = Branch::create(['name' => 'شعبه الف', 'code' => 'BR-CN-1', 'is_active' => true]);
        $branchTwo = Branch::create(['name' => 'شعبه ب', 'code' => 'BR-CN-2', 'is_active' => true]);
        $invoice = Invoice::findOrFail($invoiceId);
        $invoice->update(['branch_id' => $branchOne->id]);

        $otherBranchAccountant = User::factory()->create(['status' => 'active', 'branch_id' => $branchTwo->id]);
        $otherBranchAccountant->assignRole('accountant');

        $this->actingAs($otherBranchAccountant, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/credit-notes", [
                'amount' => 1000,
                'refund_method' => 'wallet',
            ])
            ->assertForbidden();
    }

    public function test_credit_note_requires_settled_payments_and_rolls_back_on_rejection(): void
    {
        // Paid amount without any real completed payment must be rejected.
        $invoiceResponse = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/invoices', [
                'contact_id' => $this->contact->id,
                'items' => [[
                    'name' => 'خدمت بدون پرداخت',
                    'quantity' => 1,
                    'unit_price' => 500000,
                    'tax_percent' => 0,
                    'discount_percent' => 0,
                ]],
            ])
            ->assertCreated();
        $invoiceId = (int) $invoiceResponse->json('invoice.id');
        Invoice::whereKey($invoiceId)->update([
            'paid_amount' => '300000.00',
            'remaining_amount' => '200000.00',
            'status' => 'partial',
        ]);

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/credit-notes", [
                'amount' => 100000,
                'refund_method' => 'wallet',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('amount');

        $this->assertSame(0, CreditNote::where('invoice_id', $invoiceId)->count());
        $this->assertSame(0, JournalEntry::where('reference_type', 'credit_note')->count());
        $this->assertEquals(0, (float) $this->contact->fresh()->credit_balance);

        // A pending gateway payment is not settled either.
        Payment::create([
            'invoice_id' => $invoiceId,
            'contact_id' => $this->contact->id,
            'amount' => '300000.00',
            'method' => 'gateway',
            'gateway_name' => 'zarinpal',
            'status' => 'pending',
            'paid_at' => null,
        ]);

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/credit-notes", [
                'amount' => 100000,
                'refund_method' => 'wallet',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('amount');

        // An uncleared cheque is not settled; marking it cleared makes it refundable.
        Payment::where('invoice_id', $invoiceId)->update(['status' => 'failed']);
        $chequePayment = Payment::create([
            'invoice_id' => $invoiceId,
            'contact_id' => $this->contact->id,
            'amount' => '300000.00',
            'method' => 'cheque',
            'status' => 'completed',
        ]);
        Cheque::create([
            'payment_id' => $chequePayment->id,
            'contact_id' => $this->contact->id,
            'cheque_number' => 'CHK-1001',
            'bank_name' => 'بانک ملت',
            'amount' => '300000.00',
            'due_date' => now()->addDays(10)->toDateString(),
            'status' => 'pending',
        ]);

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/credit-notes", [
                'amount' => 100000,
                'refund_method' => 'wallet',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('amount');

        Cheque::where('payment_id', $chequePayment->id)->update([
            'status' => 'cleared',
            'cleared_at' => now(),
        ]);

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/credit-notes", [
                'amount' => 100000,
                'refund_method' => 'wallet',
            ])
            ->assertCreated();

        $this->assertSame(1, CreditNote::where('invoice_id', $invoiceId)->count());
        $this->assertEquals(100000, (float) $this->contact->fresh()->credit_balance);
    }

    private function createPaidInvoice(float $total, float $payment): int
    {
        $invoiceResponse = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/invoices', [
                'contact_id' => $this->contact->id,
                'items' => [[
                    'name' => 'خدمت درمانی',
                    'quantity' => 1,
                    'unit_price' => $total,
                    'tax_percent' => 0,
                    'discount_percent' => 0,
                ]],
            ])
            ->assertCreated();

        $invoiceId = (int) $invoiceResponse->json('invoice.id');

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoiceId}/payment", [
                'amount' => $payment,
                'method' => 'card',
            ])
            ->assertCreated();

        return $invoiceId;
    }
}
