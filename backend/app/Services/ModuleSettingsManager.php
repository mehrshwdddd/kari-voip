<?php

namespace App\Services;

use App\Models\ModuleSetting;
use Illuminate\Support\Facades\Cache;
use InvalidArgumentException;

final class ModuleSettingsManager
{
    private const CACHE_TTL_SECONDS = 3600;

    /**
     * List all supported module keys.
     *
     * @return array<int, string>
     */
    public function supportedModules(): array
    {
        return array_keys((array) config('voicereach.module_defaults', []));
    }

    /**
     * Get merged settings for a module (config defaults <- global DB <- branch DB).
     *
     * @return array<string, mixed>
     */
    public function get(string $module, ?int $branchId = null): array
    {
        $this->assertValidModule($module);
        $cacheKey = $this->cacheKey($module, $branchId);

        return Cache::remember($cacheKey, self::CACHE_TTL_SECONDS, function () use ($module, $branchId): array {
            $defaults = (array) config("voicereach.module_defaults.{$module}", []);

            $globalRecord = ModuleSetting::query()
                ->where('module', $module)
                ->whereNull('branch_id')
                ->first();

            $merged = array_merge($defaults, is_array($globalRecord?->settings) ? $globalRecord->settings : []);

            if ($branchId !== null) {
                $branchRecord = ModuleSetting::query()
                    ->where('module', $module)
                    ->where('branch_id', $branchId)
                    ->first();

                if (is_array($branchRecord?->settings)) {
                    $merged = array_merge($merged, $branchRecord->settings);
                }
            }

            return $merged;
        });
    }

    /**
     * Retrieve a single setting key for a module.
     */
    public function value(string $module, string $key, mixed $fallback = null, ?int $branchId = null): mixed
    {
        $all = $this->get($module, $branchId);

        return $all[$key] ?? $fallback;
    }

    /**
     * Update settings for a module (globally or scoped to a branch) and invalidate cache.
     *
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function update(string $module, array $payload, ?int $branchId = null, ?int $userId = null): array
    {
        $this->assertValidModule($module);

        $allowedKeys = array_keys((array) config("voicereach.module_defaults.{$module}", []));
        $filtered = array_intersect_key($payload, array_flip($allowedKeys));

        $existing = ModuleSetting::query()
            ->where('module', $module)
            ->when(
                $branchId === null,
                fn ($q) => $q->whereNull('branch_id'),
                fn ($q) => $q->where('branch_id', $branchId)
            )
            ->first();

        $mergedToSave = array_merge(
            is_array($existing?->settings) ? $existing->settings : [],
            $filtered
        );

        ModuleSetting::query()->updateOrCreate(
            ['module' => $module, 'branch_id' => $branchId],
            [
                'settings' => $mergedToSave,
                'updated_by' => $userId,
            ]
        );

        $this->forget($module, $branchId);

        return $this->get($module, $branchId);
    }

    public function forget(string $module, ?int $branchId = null): void
    {
        Cache::forget($this->cacheKey($module, null));
        if ($branchId !== null) {
            Cache::forget($this->cacheKey($module, $branchId));
        }
    }

    private function cacheKey(string $module, ?int $branchId): string
    {
        return sprintf('voicereach:module_settings:%s:%s', $module, $branchId ?? 'global');
    }

    private function assertValidModule(string $module): void
    {
        if (! in_array($module, $this->supportedModules(), true)) {
            throw new InvalidArgumentException("ماژول «{$module}» معتبر نیست.");
        }
    }
}
