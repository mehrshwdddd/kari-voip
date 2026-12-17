<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\Contact;
use App\Models\Invoice;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class SecurityAuthorizationAuditTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);
    }

    public function test_view_only_invoice_roles_cannot_mutate_invoices_payments_or_refunds(): void
    {
        $branchManager = User::factory()->create(['status' => 'active']);
        $branchManager->assignRole('branch_manager');

        $contact = Contact::create([
            'first_name' => 'مریم',
            'last_name' => 'کریمی',
            'phone_primary' => '09120001122',
        ]);

        $invoice = Invoice::create([
            'invoice_number' => 'INV-AUDIT-1',
            'contact_id' => $contact->id,
            'status' => 'sent',
            'is_proforma' => false,
            'issue_date' => now()->toDateString(),
            'due_date' => now()->addDays(10)->toDateString(),
            'total_amount' => '300000.00',
            'paid_amount' => '100000.00',
            'remaining_amount' => '200000.00',
        ]);

        $this->actingAs($branchManager, 'sanctum')
            ->getJson('/api/v1/invoices')
            ->assertOk();

        $this->actingAs($branchManager, 'sanctum')
            ->postJson('/api/v1/invoices', [
                'contact_id' => $contact->id,
                'items' => [['name' => 'خدمت', 'quantity' => 1, 'unit_price' => 100000]],
            ])
            ->assertForbidden();

        $this->actingAs($branchManager, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoice->id}/payment", [
                'amount' => 50000,
                'method' => 'card',
            ])
            ->assertForbidden();

        $this->actingAs($branchManager, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoice->id}/credit-notes", [
                'amount' => 50000,
                'refund_method' => 'wallet',
            ])
            ->assertForbidden();

        $this->actingAs($branchManager, 'sanctum')
            ->putJson("/api/v1/invoices/{$invoice->id}", [
                'status' => 'cancelled',
            ])
            ->assertForbidden();
    }

    public function test_roles_without_invoice_or_ledger_permissions_are_blocked(): void
    {
        $receptionist = User::factory()->create(['status' => 'active']);
        $receptionist->assignRole('receptionist');

        $this->actingAs($receptionist, 'sanctum')->getJson('/api/v1/invoices')->assertForbidden();
        $this->actingAs($receptionist, 'sanctum')->getJson('/api/v1/accounting/accounts')->assertForbidden();
        $this->actingAs($receptionist, 'sanctum')->getJson('/api/v1/accounting/journal-entries')->assertForbidden();
        $this->actingAs($receptionist, 'sanctum')->postJson('/api/v1/accounting/journal-entries', [
            'description' => 'سند غیرمجاز',
            'lines' => [],
        ])->assertForbidden();

        $doctor = User::factory()->create(['status' => 'active']);
        $doctor->assignRole('doctor');
        $this->actingAs($doctor, 'sanctum')->getJson('/api/v1/invoices')->assertForbidden();
        $this->actingAs($doctor, 'sanctum')->getJson('/api/v1/accounting/trial-balance')->assertForbidden();
    }

    public function test_branch_users_cannot_read_or_merge_contacts_from_another_branch(): void
    {
        $branchA = Branch::create(['name' => 'شعبه الف', 'code' => 'AUD-A']);
        $branchB = Branch::create(['name' => 'شعبه ب', 'code' => 'AUD-B']);

        $managerA = User::factory()->create(['status' => 'active', 'branch_id' => $branchA->id]);
        $managerA->assignRole('branch_manager');

        $contactA = Contact::create([
            'branch_id' => $branchA->id,
            'first_name' => 'علی',
            'last_name' => 'رضایی',
            'phone_primary' => '09121110000',
        ]);
        $contactB = Contact::create([
            'branch_id' => $branchB->id,
            'first_name' => 'حسن',
            'last_name' => 'محمدی',
            'phone_primary' => '09121110000',
        ]);
        $contactSameBranch = Contact::create([
            'branch_id' => $branchA->id,
            'first_name' => 'رضا',
            'last_name' => 'احمدی',
            'phone_primary' => '09121110000',
        ]);
        $contactNoBranch = Contact::create([
            'branch_id' => null,
            'first_name' => 'نرگس',
            'last_name' => 'قاسمی',
            'phone_primary' => '09121110000',
        ]);

        // Duplicate suggestions must stay inside the user's visible branches.
        $duplicateResponse = $this->actingAs($managerA, 'sanctum')
            ->getJson("/api/v1/contacts/{$contactA->id}/duplicates")
            ->assertOk()
            ->json('duplicates');
        $duplicateIds = array_map(static fn (array $item): int => (int) $item['id'], $duplicateResponse);
        $this->assertContains($contactSameBranch->id, $duplicateIds);
        $this->assertContains($contactNoBranch->id, $duplicateIds);
        $this->assertNotContains($contactB->id, $duplicateIds);

        $this->actingAs($managerA, 'sanctum')->getJson("/api/v1/contacts/{$contactB->id}")->assertForbidden();
        $this->actingAs($managerA, 'sanctum')->putJson("/api/v1/contacts/{$contactB->id}", [
            'first_name' => 'تغییر',
            'phone_primary' => '09121110000',
        ])->assertForbidden();
        $this->actingAs($managerA, 'sanctum')->postJson("/api/v1/contacts/{$contactA->id}/merge", [
            'duplicate_contact_id' => $contactB->id,
        ])->assertForbidden();
        $this->assertDatabaseCount('contact_merges', 0);
        $this->assertDatabaseHas('contacts', ['id' => $contactB->id, 'deleted_at' => null]);
    }

    public function test_unauthenticated_access_to_protected_modules_is_rejected(): void
    {
        $this->getJson('/api/v1/contacts')->assertUnauthorized();
        $this->getJson('/api/v1/invoices')->assertUnauthorized();
        $this->getJson('/api/v1/inbox/conversations')->assertUnauthorized();
        $this->getJson('/api/v1/feedback-summary')->assertUnauthorized();
    }
}
