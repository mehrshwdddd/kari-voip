<?php

namespace Tests\Feature;

use App\Models\Contact;
use App\Models\CreditNote;
use App\Models\Invoice;
use App\Models\JournalEntry;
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
