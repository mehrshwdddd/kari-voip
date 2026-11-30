<?php

namespace App\Services;

use App\Models\Branch;
use App\Models\CompanyProfile;
use App\Models\Disposition;
use App\Models\Service;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Cache;

final class CachedLookupService
{
    private const TTL_SECONDS = 1800;

    public function companyProfile(): CompanyProfile
    {
        return Cache::remember('voicereach:lookup:company_profile', self::TTL_SECONDS, function (): CompanyProfile {
            return CompanyProfile::firstOrCreate(['id' => 1], [
                'name' => config('voicereach.app_name', 'VoiceReach OS'),
                'invoice_prefix' => 'VR-',
                'invoice_counter' => 1000,
            ]);
        });
    }

    /**
     * @return Collection<int, Branch>
     */
    public function branches(): Collection
    {
        return Cache::remember('voicereach:lookup:branches', self::TTL_SECONDS, function (): Collection {
            return Branch::query()->orderBy('name')->get();
        });
    }

    /**
     * @return Collection<int, Disposition>
     */
    public function dispositions(): Collection
    {
        return Cache::remember('voicereach:lookup:dispositions', self::TTL_SECONDS, function (): Collection {
            return Disposition::query()->orderBy('name')->get();
        });
    }

    /**
     * @return Collection<int, Service>
     */
    public function services(): Collection
    {
        return Cache::remember('voicereach:lookup:services', self::TTL_SECONDS, function (): Collection {
            return Service::query()->where('is_active', true)->orderBy('name')->get();
        });
    }

    public function flush(?string $key = null): void
    {
        $keys = $key
            ? ["voicereach:lookup:{$key}"]
            : [
                'voicereach:lookup:company_profile',
                'voicereach:lookup:branches',
                'voicereach:lookup:dispositions',
                'voicereach:lookup:services',
            ];

        foreach ($keys as $cacheKey) {
            Cache::forget($cacheKey);
        }
    }
}
