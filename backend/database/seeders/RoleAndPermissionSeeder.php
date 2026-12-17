<?php

namespace Database\Seeders;

use App\Enums\RoleEnum;
use App\Services\RBAC\PermissionCatalogService;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

final class RoleAndPermissionSeeder extends Seeder
{
    public function run(): void
    {
        // Reset cached roles and permissions
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        $permissions = PermissionCatalogService::allPermissionNames();

        foreach ($permissions as $permission) {
            Permission::findOrCreate($permission, 'sanctum');
        }

        // 1. Owner
        $ownerRole = Role::findOrCreate(RoleEnum::OWNER->value, 'sanctum');
        $ownerRole->syncPermissions(Permission::where('guard_name', 'sanctum')->get());

        // 2. Branch Manager
        $branchManagerRole = Role::findOrCreate(RoleEnum::BRANCH_MANAGER->value, 'sanctum');
        $branchManagerRole->syncPermissions([
            'branches.view',
            'users.view',
            'contacts.view',
            'contacts.view.branch',
            'contacts.phone.unmask',
            'contacts.create',
            'contacts.update',
            'contacts.export',
            'leads.view',
            'leads.view.branch',
            'leads.manage',
            'calls.view',
            'calls.make',
            'calls.recording.listen',
            'appointments.view',
            'appointments.manage',
            'invoices.view',
            'reports.view',
            'tasks.view',
            'tasks.manage',
            'notifications.view',
        ]);

        // 3. Receptionist
        $receptionistRole = Role::findOrCreate(RoleEnum::RECEPTIONIST->value, 'sanctum');
        $receptionistRole->syncPermissions([
            'contacts.view',
            'contacts.view.branch',
            'contacts.phone.unmask',
            'contacts.create',
            'contacts.update',
            'leads.view',
            'leads.view.branch',
            'leads.manage',
            'calls.view',
            'calls.make',
            'appointments.view',
            'appointments.manage',
            'appointments.waitlist.manage',
            'sms.send',
            'tasks.view',
            'tasks.manage',
            'notifications.view',
        ]);

        // 4. Call Agent
        $callAgentRole = Role::findOrCreate(RoleEnum::CALL_AGENT->value, 'sanctum');
        $callAgentRole->syncPermissions([
            'contacts.view',
            'contacts.create',
            'contacts.update',
            'leads.view',
            'leads.view.own',
            'leads.manage',
            'calls.view',
            'calls.make',
        ]);

        // 5. Sales Agent
        $salesAgentRole = Role::findOrCreate(RoleEnum::SALES_AGENT->value, 'sanctum');
        $salesAgentRole->syncPermissions([
            'contacts.view',
            'contacts.create',
            'contacts.update',
            'leads.view',
            'leads.view.assigned',
            'leads.manage',
            'invoices.view',
            'invoices.manage',
            'appointments.view',
            'appointments.manage',
            'calls.make',
        ]);

        // 6. Accountant
        $accountantRole = Role::findOrCreate(RoleEnum::ACCOUNTANT->value, 'sanctum');
        $accountantRole->syncPermissions([
            'invoices.view',
            'invoices.manage',
            'reports.view',
            'contacts.view',
        ]);

        // 7. Marketing
        $marketingRole = Role::findOrCreate(RoleEnum::MARKETING->value, 'sanctum');
        $marketingRole->syncPermissions([
            'campaigns.view',
            'campaigns.manage',
            'sms.send',
            'sms.templates',
            'contacts.view',
            'leads.view',
            'leads.view.all',
            'reports.view',
        ]);

        // 8. Developer
        $developerRole = Role::findOrCreate(RoleEnum::DEVELOPER->value, 'sanctum');
        $developerRole->syncPermissions([
            'company.view',
            'settings.manage',
            'reports.view',
        ]);

        // 9. Doctor / Specialist (Clinical EMR Access)
        $doctorRole = Role::findOrCreate('doctor', 'sanctum');
        $doctorRole->syncPermissions([
            'contacts.view',
            'contacts.view.assigned',
            'contacts.phone.unmask',
            'appointments.view',
            'appointments.view.assigned',
            'emr.view',
            'emr.manage',
            'tasks.view',
            'tasks.manage',
            'notifications.view',
        ]);

        // 10. Nurse / Clinical Assistant
        $nurseRole = Role::findOrCreate('nurse', 'sanctum');
        $nurseRole->syncPermissions([
            'contacts.view',
            'contacts.view.branch',
            'appointments.view',
            'reception.queue.manage',
            'emr.view',
            'tasks.view',
            'tasks.manage',
            'notifications.view',
        ]);
    }
}
