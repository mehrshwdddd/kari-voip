<?php

namespace App\Services\Medical;

use App\Models\CompanyProfile;

final class FacilityProfileService
{
    public const PROFILE_SOLO = 'solo_doctor';

    public const PROFILE_CLINIC = 'clinic';

    public const PROFILE_POLYCLINIC = 'polyclinic';

    public const PROFILE_HOSPITAL = 'hospital';

    /**
     * Canonical feature flags for each healthcare facility profile.
     *
     * @return array<string, array{label: string, description: string, modules: array<string, bool>}>
     */
    public static function profiles(): array
    {
        return [
            self::PROFILE_SOLO => [
                'label' => 'مطب تک‌پزشک (Solo Practice)',
                'description' => 'رابط کاربری ساده و سریع مخصوص مطب یک پزشک بدون شلوغی شعب، تخت یا اتاق عمل.',
                'modules' => [
                    'emr_enabled' => true,
                    'reception_queue_enabled' => false,
                    'clinical_resources_enabled' => false,
                    'beds_and_or_enabled' => false,
                    'packages_enabled' => false,
                    'multi_branch_enabled' => false,
                    'ai_receptionist_enabled' => false,
                    'developer_portal_enabled' => false,
                ],
            ],
            self::PROFILE_CLINIC => [
                'label' => 'کلینیک زیبایی، پوست و دندانپزشکی',
                'description' => 'بهینه‌شده برای کلینیک‌ها با پکیج جلسات، دستگاه/یونیت، صف پذیرش، لیست انتظار و منشی AI.',
                'modules' => [
                    'emr_enabled' => true,
                    'reception_queue_enabled' => true,
                    'clinical_resources_enabled' => true,
                    'beds_and_or_enabled' => false,
                    'packages_enabled' => true,
                    'multi_branch_enabled' => false,
                    'ai_receptionist_enabled' => true,
                    'developer_portal_enabled' => false,
                ],
            ],
            self::PROFILE_POLYCLINIC => [
                'label' => 'درمانگاه و کلینیک چندتخصصی',
                'description' => 'مناسب مراکز چندپزشکی و چندشعبه‌ای با صف پذیرش زنده، اتاق‌های معاینه و ارجاع بین پزشکان.',
                'modules' => [
                    'emr_enabled' => true,
                    'reception_queue_enabled' => true,
                    'clinical_resources_enabled' => true,
                    'beds_and_or_enabled' => false,
                    'packages_enabled' => true,
                    'multi_branch_enabled' => true,
                    'ai_receptionist_enabled' => true,
                    'developer_portal_enabled' => false,
                ],
            ],
            self::PROFILE_HOSPITAL => [
                'label' => 'مرکز جراحی و بیمارستان (Enterprise)',
                'description' => 'پشتیبانی کامل از تخت‌های خالی، بخش‌های بستری، اتاق عمل (OR)، چندشعبه‌ای و API سازمانی.',
                'modules' => [
                    'emr_enabled' => true,
                    'reception_queue_enabled' => true,
                    'clinical_resources_enabled' => true,
                    'beds_and_or_enabled' => true,
                    'packages_enabled' => true,
                    'multi_branch_enabled' => true,
                    'ai_receptionist_enabled' => true,
                    'developer_portal_enabled' => true,
                ],
            ],
        ];
    }

    /**
     * Resolve effective profile and merged module flags for the current installation.
     *
     * @return array{facility_profile: string, label: string, modules: array<string, bool>, available_profiles: array<string, mixed>}
     */
    public function current(): array
    {
        $company = CompanyProfile::query()->first();
        $profileKey = $company?->facility_profile ?: self::PROFILE_CLINIC;
        $profiles = self::profiles();
        $base = $profiles[$profileKey] ?? $profiles[self::PROFILE_CLINIC];

        $overrides = is_array($company?->enabled_medical_modules)
            ? $company->enabled_medical_modules
            : (json_decode((string) ($company?->enabled_medical_modules ?? ''), true) ?: []);

        $merged = array_merge($base['modules'], array_map(fn ($v) => (bool) $v, $overrides));

        return [
            'facility_profile' => $profileKey,
            'label' => $base['label'],
            'modules' => $merged,
            'available_profiles' => $profiles,
        ];
    }
}
