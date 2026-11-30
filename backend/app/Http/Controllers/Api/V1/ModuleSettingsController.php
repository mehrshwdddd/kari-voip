<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateModuleSettingsRequest;
use App\Services\ModuleSettingsManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use InvalidArgumentException;

final class ModuleSettingsController extends Controller
{
    public function __construct(
        private readonly ModuleSettingsManager $settings
    ) {}

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('view-module-settings');

        $branchId = $request->integer('branch_id') ?: null;
        $all = [];

        foreach ($this->settings->supportedModules() as $module) {
            $all[$module] = $this->settings->get($module, $branchId);
        }

        return response()->json([
            'data' => $all,
            'modules' => $this->settings->supportedModules(),
        ]);
    }

    public function show(Request $request, string $module): JsonResponse
    {
        Gate::authorize('view-module-settings');

        $branchId = $request->integer('branch_id') ?: null;

        try {
            $data = $this->settings->get($module, $branchId);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 404);
        }

        return response()->json([
            'module' => $module,
            'branch_id' => $branchId,
            'data' => $data,
        ]);
    }

    public function update(UpdateModuleSettingsRequest $request, string $module): JsonResponse
    {
        Gate::authorize('manage-module-settings');

        $validated = $request->validated();
        $branchId = isset($validated['branch_id']) ? (int) $validated['branch_id'] : null;

        try {
            $updated = $this->settings->update(
                $module,
                $validated['settings'],
                $branchId,
                $request->user()?->id
            );
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 404);
        }

        return response()->json([
            'message' => 'تنظیمات ماژول با موفقیت ذخیره شد.',
            'module' => $module,
            'branch_id' => $branchId,
            'data' => $updated,
        ]);
    }
}
