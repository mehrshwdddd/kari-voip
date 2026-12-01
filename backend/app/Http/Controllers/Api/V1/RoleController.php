<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\RoleEnum;
use App\Http\Controllers\Controller;
use App\Services\RBAC\PermissionCatalogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

final class RoleController extends Controller
{
    public function roles(): JsonResponse
    {
        $pivotTable = config('permission.table_names.model_has_roles', 'model_has_roles');
        $userCounts = DB::table($pivotTable)
            ->select('role_id', DB::raw('COUNT(*) as total'))
            ->groupBy('role_id')
            ->pluck('total', 'role_id');

        $roles = Role::where('guard_name', 'sanctum')
            ->with('permissions')
            ->orderBy('id')
            ->get()
            ->map(function (Role $role) use ($userCounts): array {
                $enum = RoleEnum::tryFrom($role->name);
                $isSystem = (bool) ($role->is_system ?? false) || $role->name === RoleEnum::OWNER->value;

                return [
                    'id' => $role->id,
                    'name' => $role->name,
                    'label' => $role->display_name ?: ($enum ? $enum->label() : $role->name),
                    'description' => $role->description,
                    'is_system' => $isSystem,
                    'max_discount_percent' => (float) ($role->max_discount_percent ?? 100),
                    'data_scopes' => is_array($role->data_scopes) ? $role->data_scopes : (json_decode((string) $role->data_scopes, true) ?: []),
                    'hidden_menus' => is_array($role->hidden_menus) ? $role->hidden_menus : (json_decode((string) $role->hidden_menus, true) ?: []),
                    'users_count' => (int) ($userCounts[$role->id] ?? 0),
                    'permissions' => $role->permissions->pluck('name')->values()->all(),
                ];
            });

        return response()->json([
            'roles' => $roles,
        ]);
    }

    public function permissions(): JsonResponse
    {
        $permissions = Permission::where('guard_name', 'sanctum')
            ->orderBy('name')
            ->pluck('name')
            ->values()
            ->all();

        $grouped = [];
        foreach ($permissions as $perm) {
            $parts = explode('.', (string) $perm, 2);
            $module = count($parts) === 2 ? $parts[0] : 'general';
            $grouped[$module][] = $perm;
        }

        return response()->json([
            'permissions' => $permissions,
            'grouped' => $grouped,
            'catalog' => PermissionCatalogService::catalog(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['nullable', 'string', 'max:64', 'regex:/^[a-z0-9_-]+$/', Rule::unique('roles', 'name')->where('guard_name', 'sanctum')],
            'display_name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:255'],
            'max_discount_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'data_scopes' => ['nullable', 'array'],
            'hidden_menus' => ['nullable', 'array'],
            'permissions' => ['required', 'array'],
            'permissions.*' => ['string'],
        ]);

        $slug = $validated['name'] ?? ('custom_'.Str::lower(Str::random(6)));

        $role = Role::create([
            'name' => $slug,
            'guard_name' => 'sanctum',
            'display_name' => $validated['display_name'],
            'description' => $validated['description'] ?? null,
            'is_system' => false,
            'max_discount_percent' => $validated['max_discount_percent'] ?? 100,
            'data_scopes' => ! empty($validated['data_scopes']) ? json_encode($validated['data_scopes']) : null,
            'hidden_menus' => ! empty($validated['hidden_menus']) ? json_encode($validated['hidden_menus']) : null,
        ]);

        $validPermissions = Permission::where('guard_name', 'sanctum')
            ->whereIn('name', $validated['permissions'])
            ->pluck('name')
            ->all();

        $role->syncPermissions($validPermissions);

        return response()->json([
            'message' => "نقش «{$role->display_name}» با موفقیت ایجاد شد.",
            'role' => [
                'id' => $role->id,
                'name' => $role->name,
                'label' => $role->display_name,
                'description' => $role->description,
                'is_system' => false,
                'max_discount_percent' => (float) ($role->max_discount_percent ?? 100),
                'data_scopes' => $validated['data_scopes'] ?? [],
                'hidden_menus' => $validated['hidden_menus'] ?? [],
                'permissions' => $validPermissions,
            ],
        ], 201);
    }

    public function update(Request $request, Role $role): JsonResponse
    {
        if ($role->name === RoleEnum::OWNER->value) {
            return response()->json(['message' => 'نقش مدیر ارشد (مالک) غیرقابل ویرایش است.'], 422);
        }

        $validated = $request->validate([
            'display_name' => ['sometimes', 'required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:255'],
            'max_discount_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'data_scopes' => ['nullable', 'array'],
            'hidden_menus' => ['nullable', 'array'],
            'permissions' => ['sometimes', 'array'],
            'permissions.*' => ['string'],
        ]);

        if (isset($validated['display_name'])) {
            $role->display_name = $validated['display_name'];
        }
        if (array_key_exists('description', $validated)) {
            $role->description = $validated['description'];
        }
        if (array_key_exists('max_discount_percent', $validated)) {
            $role->max_discount_percent = $validated['max_discount_percent'];
        }
        if (array_key_exists('data_scopes', $validated)) {
            $role->data_scopes = json_encode($validated['data_scopes']);
        }
        if (array_key_exists('hidden_menus', $validated)) {
            $role->hidden_menus = json_encode($validated['hidden_menus']);
        }
        $role->save();

        if (isset($validated['permissions'])) {
            $validPermissions = Permission::where('guard_name', 'sanctum')
                ->whereIn('name', $validated['permissions'])
                ->pluck('name')
                ->all();
            $role->syncPermissions($validPermissions);
        }

        return response()->json([
            'message' => 'نقش و مجوزهای دسترسی با موفقیت به‌روزرسانی شد.',
            'role' => [
                'id' => $role->id,
                'name' => $role->name,
                'label' => $role->display_name ?: $role->name,
                'description' => $role->description,
                'permissions' => $role->permissions()->pluck('name')->values()->all(),
            ],
        ]);
    }

    public function destroy(Role $role): JsonResponse
    {
        if ($role->name === RoleEnum::OWNER->value || (bool) ($role->is_system ?? false)) {
            return response()->json(['message' => 'حذف نقش‌های سیستمی مجاز نیست.'], 422);
        }

        $pivotTable = config('permission.table_names.model_has_roles', 'model_has_roles');
        if (DB::table($pivotTable)->where('role_id', $role->id)->exists()) {
            return response()->json(['message' => 'ابتدا کاربران متصل به این نقش را به نقش دیگری منتقل کنید.'], 422);
        }

        $rolePermTable = config('permission.table_names.role_has_permissions', 'role_has_permissions');
        DB::transaction(function () use ($role, $rolePermTable): void {
            DB::table($rolePermTable)->where('role_id', $role->id)->delete();
            Role::whereKey($role->id)->delete();
        });
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        return response()->json(['message' => 'نقش دلخواه با موفقیت حذف شد.']);
    }
}
