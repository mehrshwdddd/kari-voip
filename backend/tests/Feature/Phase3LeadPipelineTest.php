<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\Contact;
use App\Models\Lead;
use App\Models\LeadActivity;
use App\Models\LeadStage;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class Phase3LeadPipelineTest extends TestCase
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

    public function test_lead_create_move_stage_activity_and_convert_to_contact(): void
    {
        $stages = $this->actingAs($this->owner, 'sanctum')
            ->getJson('/api/v1/leads/stages')
            ->assertOk()
            ->json('data');

        $this->assertCount(6, $stages);
        $stageBySlug = collect($stages)->keyBy('slug');
        $this->assertTrue($stageBySlug['won']['is_won']);
        $this->assertTrue($stageBySlug['lost']['is_lost']);

        $created = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/leads', [
                'title' => 'درخواست مشاوره ایمپلنت',
                'contact_name' => 'علی رضایی',
                'phone' => '09121234567',
                'email' => 'ali@example.com',
                'source' => 'website',
                'value_amount' => 2500000,
                'priority' => 'high',
            ])
            ->assertCreated();

        $leadId = (int) $created->json('data.id');
        $this->assertSame('new', $created->json('data.stage.slug'));
        $this->assertSame('open', $created->json('data.status'));
        $this->assertDatabaseHas('lead_activities', [
            'lead_id' => $leadId,
            'type' => 'system',
        ]);

        $pipeline = $this->actingAs($this->owner, 'sanctum')
            ->getJson('/api/v1/leads/pipeline')
            ->assertOk()
            ->json();

        $newStage = collect($pipeline['stages'])->firstWhere('slug', 'new');
        $this->assertSame(1, $newStage['leads_count']);
        $this->assertSame($leadId, $newStage['leads'][0]['id']);
        $this->assertSame(1, $pipeline['stats']['open']);
        $this->assertEquals(2500000, $pipeline['stats']['open_value']);

        $contactedStageId = (int) $stageBySlug['contacted']['id'];
        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/leads/{$leadId}/stage", [
                'stage_id' => $contactedStageId,
                'note' => 'تماس اولیه انجام شد',
            ])
            ->assertOk()
            ->assertJsonPath('data.stage.id', $contactedStageId);

        $this->assertSame(1, LeadActivity::where('lead_id', $leadId)->where('type', 'stage_change')->count());

        $followUp = now()->addDays(2)->toDateTimeString();
        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/leads/{$leadId}/activities", [
                'type' => 'call',
                'title' => 'تماس پیگیری',
                'description' => 'مشتری خواستار مشاوره حضوری است.',
                'next_follow_up_at' => $followUp,
            ])
            ->assertCreated();

        $lead = Lead::findOrFail($leadId);
        $this->assertNotNull($lead->next_follow_up_at);
        $this->assertSame(2, LeadActivity::where('lead_id', $leadId)->whereIn('type', ['stage_change', 'call'])->count());

        $converted = $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/leads/{$leadId}/convert")
            ->assertOk();

        $contactId = (int) $converted->json('contact.id');
        $this->assertDatabaseHas('contacts', [
            'id' => $contactId,
            'phone_primary' => '09121234567',
            'first_name' => 'علی',
            'last_name' => 'رضایی',
        ]);

        $lead->refresh();
        $this->assertSame($contactId, $lead->converted_contact_id);
        $this->assertSame('won', $lead->status);
        $this->assertNotNull($lead->converted_at);
        $this->assertSame('won', $lead->stage->slug);
        $this->assertSame(1, LeadActivity::where('lead_id', $leadId)->where('type', 'conversion')->count());

        // Converting again must be idempotent and reuse the same contact.
        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/leads/{$leadId}/convert")
            ->assertOk()
            ->assertJsonPath('contact.id', $contactId);

        $this->assertSame(1, Contact::where('phone_primary', '09121234567')->count());
    }

    public function test_lead_branch_and_permission_boundaries(): void
    {
        $branchOne = Branch::create(['name' => 'شعبه یک', 'code' => 'BR-11', 'is_active' => true]);
        $branchTwo = Branch::create(['name' => 'شعبه دو', 'code' => 'BR-12', 'is_active' => true]);

        $receptionistOne = User::factory()->create(['status' => 'active', 'branch_id' => $branchOne->id]);
        $receptionistOne->assignRole('receptionist');

        $receptionistTwo = User::factory()->create(['status' => 'active', 'branch_id' => $branchTwo->id]);
        $receptionistTwo->assignRole('receptionist');

        $doctor = User::factory()->create(['status' => 'active']);
        $doctor->assignRole('doctor');

        $lead = Lead::create([
            'branch_id' => $branchOne->id,
            'title' => 'سرنخ شعبه یک',
            'phone' => '09130000001',
            'stage_id' => LeadStage::firstOrCreate(
                ['slug' => 'new'],
                ['name' => 'جدید', 'color' => '#3B82F6', 'sort_order' => 1]
            )->id,
            'status' => 'open',
            'source' => 'manual',
            'assigned_user_id' => $receptionistOne->id,
            'created_by' => $this->owner->id,
        ]);

        $this->actingAs($receptionistOne, 'sanctum')
            ->getJson('/api/v1/leads')
            ->assertOk()
            ->assertJsonPath('total', 1);

        $this->actingAs($receptionistTwo, 'sanctum')
            ->getJson('/api/v1/leads/pipeline')
            ->assertOk()
            ->assertJsonPath('stats.total', 0);

        $this->actingAs($receptionistTwo, 'sanctum')
            ->getJson("/api/v1/leads/{$lead->id}")
            ->assertForbidden();

        $this->actingAs($doctor, 'sanctum')
            ->getJson('/api/v1/leads')
            ->assertForbidden();

        // Converting a lead without a phone must fail validation.
        $noPhone = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/leads', ['title' => 'سرنخ بدون شماره'])
            ->assertCreated();

        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/leads/'.$noPhone->json('data.id').'/convert')
            ->assertStatus(422)
            ->assertJsonValidationErrors('phone');
    }

    public function test_sales_agent_sees_only_assigned_or_created_leads(): void
    {
        $salesAgent = User::factory()->create(['status' => 'active']);
        $salesAgent->assignRole('sales_agent');

        $otherUser = User::factory()->create(['status' => 'active']);
        $otherUser->assignRole('sales_agent');

        $stage = LeadStage::firstOrCreate(
            ['slug' => 'new'],
            ['name' => 'جدید', 'color' => '#3B82F6', 'sort_order' => 1]
        );

        Lead::create([
            'title' => 'سرنخ همکار',
            'phone' => '09131111111',
            'stage_id' => $stage->id,
            'status' => 'open',
            'source' => 'manual',
            'assigned_user_id' => $otherUser->id,
            'created_by' => $otherUser->id,
        ]);

        $this->actingAs($salesAgent, 'sanctum')
            ->postJson('/api/v1/leads', [
                'title' => 'سرنخ خودم',
                'phone' => '09132222222',
                'value_amount' => 500000,
            ])
            ->assertCreated();

        $list = $this->actingAs($salesAgent, 'sanctum')
            ->getJson('/api/v1/leads')
            ->assertOk()
            ->json();

        $this->assertSame(1, $list['total']);
        $this->assertSame('سرنخ خودم', $list['data'][0]['title']);
    }
}
