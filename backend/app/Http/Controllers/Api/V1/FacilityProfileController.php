<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\CompanyProfile;
use App\Services\Medical\FacilityProfileService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

final class FacilityProfileController extends Controller
{
    public function __construct(
        private readonly FacilityProfileService $service
    ) {}

    public function show(): JsonResponse
    {
        return response()->json(['data' => $this->service->current()]);
    }

    public function update(Request $request): JsonResponse
    {
        Gate::authorize('manage-module-settings');

        $validated = $request->validate([
            'facility_profile' => ['required', 'string', 'in:solo_doctor,clinic,polyclinic,hospital'],
            'enabled_medical_modules' => ['nullable', 'array'],
            'enabled_medical_modules.*' => ['boolean'],
        ]);

        $company = CompanyProfile::firstOrCreate(['id' => 1], [
            'name' => 'مرکز درمانی ویس‌ریچ',
            'invoice_prefix' => 'VR-',
            'invoice_counter' => 1000,
        ]);

        $company->update([
            'facility_profile' => $validated['facility_profile'],
            'enabled_medical_modules' => $validated['enabled_medical_modules'] ?? null,
        ]);

        return response()->json([
            'message' => 'پروفایل مرکز درمانی و ماژول‌های فعال با موفقیت به‌روزرسانی شد.',
            'data' => $this->service->current(),
        ]);
    }
}
