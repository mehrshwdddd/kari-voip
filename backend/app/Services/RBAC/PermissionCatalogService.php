<?php

namespace App\Services\RBAC;

use App\Models\User;

final class PermissionCatalogService
{
    public const SCOPE_ALL = 'all';

    public const SCOPE_BRANCH = 'branch';

    public const SCOPE_ASSIGNED = 'assigned';

    public const SCOPE_OWN = 'own';

    /**
     * All canonical Enterprise v4.0 permissions grouped by module with Persian labels.
     *
     * @return array<string, array{title: string, supports_scope: bool, items: array<string, string>}>
     */
    public static function catalog(): array
    {
        return [
            'contacts' => [
                'title' => 'مشتریان و مخاطبین (CRM)',
                'supports_scope' => true,
                'items' => [
                    'contacts.view' => 'مشاهده ماژول مشتریان',
                    'contacts.view.all' => 'مشاهده همه مشتریان سازمان',
                    'contacts.view.branch' => 'مشاهده مشتریان شعبه خود',
                    'contacts.view.assigned' => 'مشاهده مشتریان ارجاع‌شده به خود',
                    'contacts.view.own' => 'مشاهده مشتریان ثبت‌شده توسط خود',
                    'contacts.create' => 'ثبت مشتری جدید',
                    'contacts.update' => 'ویرایش اطلاعات مشتری',
                    'contacts.delete' => 'حذف مشتری',
                    'contacts.export' => 'خروجی اکسل/CSV مشتریان',
                    'contacts.import' => 'درون‌ریزی گروهی مشتریان',
                    'contacts.phone.unmask' => 'مشاهده کامل شماره موبایل (بدون ماسک امنیتی)',
                ],
            ],
            'leads' => [
                'title' => 'قیف فروش و سرنخ‌ها (Lead Pipeline)',
                'supports_scope' => true,
                'items' => [
                    'leads.view' => 'مشاهده قیف فروش و سرنخ‌ها',
                    'leads.view.all' => 'مشاهده همه سرنخ‌های سازمان',
                    'leads.view.branch' => 'مشاهده سرنخ‌های شعبه خود',
                    'leads.view.assigned' => 'مشاهده سرنخ‌های ارجاع‌شده به خود',
                    'leads.view.own' => 'مشاهده سرنخ‌های ثبت‌شده توسط خود',
                    'leads.manage' => 'ایجاد، ویرایش، جابه‌جایی مرحله و تبدیل سرنخ',
                    'leads.delete' => 'حذف سرنخ',
                ],
            ],
            'calls' => [
                'title' => 'مرکز تماس و تلفن نرم‌افزاری (VoIP)',
                'supports_scope' => true,
                'items' => [
                    'calls.view' => 'مشاهده تاریخچه تماس‌ها',
                    'calls.view.all' => 'مشاهده همه تماس‌های سازمان',
                    'calls.view.branch' => 'مشاهده تماس‌های شعبه خود',
                    'calls.view.assigned' => 'مشاهده تماس‌های داخلی خود',
                    'calls.make' => 'برقراری تماس خروجی و کلیک-تو-کال',
                    'calls.recording.listen' => 'گوش دادن آنلاین به صدای ضبط‌شده',
                    'calls.recording.download' => 'دانلود فایل صوتی مکالمات',
                ],
            ],
            'appointments' => [
                'title' => 'نوبت‌دهی، خدمات و شیفت کارشناسان',
                'supports_scope' => true,
                'items' => [
                    'appointments.view' => 'مشاهده نوبت‌ها',
                    'appointments.view.all' => 'مشاهده همه نوبت‌های سازمان',
                    'appointments.view.branch' => 'مشاهده نوبت‌های شعبه خود',
                    'appointments.view.assigned' => 'مشاهده نوبت‌های کارشناس/پزشک مرتبط',
                    'appointments.view.own' => 'مشاهده نوبت‌های ثبت‌شده توسط خود',
                    'appointments.manage' => 'ثبت، ویرایش و مدیریت نوبت‌ها',
                    'appointments.waitlist.manage' => 'مدیریت لیست انتظار (Waitlist)',
                    'reception.queue.manage' => 'مدیریت صف پذیرش زنده کلینیک',
                    'resources.manage' => 'مدیریت منابع درمانی (اتاق، دستگاه، تخت و اتاق عمل)',
                    'services.manage' => 'مدیریت کاتالوگ خدمات، پکیج‌ها و شیفت‌ها',
                    'appointments.settings.view' => 'مشاهده تنظیمات نوبت‌دهی',
                    'appointments.settings.manage' => 'ویرایش تنظیمات نوبت‌دهی',
                ],
            ],
            'emr' => [
                'title' => 'پرونده بالینی و ویزیت (Light EMR)',
                'supports_scope' => true,
                'items' => [
                    'emr.view' => 'مشاهده پرونده بالینی بیماران (اختصاصی کادر درمان)',
                    'emr.manage' => 'ثبت و ویرایش شرح حال، معاینه و طرح درمان',
                ],
            ],
            'invoices' => [
                'title' => 'مالی، پیش‌فاکتور، فاکتور و اقساط',
                'supports_scope' => true,
                'items' => [
                    'invoices.view' => 'مشاهده فاکتورها و پیش‌فاکتورها',
                    'invoices.view.all' => 'مشاهده همه اسناد مالی سازمان',
                    'invoices.view.branch' => 'مشاهده اسناد مالی شعبه خود',
                    'invoices.view.own' => 'مشاهده فاکتورهای صادرشده توسط خود',
                    'invoices.manage' => 'صدور و ویرایش پیش‌فاکتور و فاکتور',
                    'invoices.convert_proforma' => 'تبدیل پیش‌فاکتور به فاکتور رسمی',
                    'invoices.cancel_payment' => 'لغو یا برگشت پرداخت ثبت‌شده',
                    'invoices.discount.override' => 'اعمال تخفیف فراتر از سقف عادی',
                    'invoices.settings.view' => 'مشاهده تنظیمات مالی و قالب PDF',
                    'invoices.settings.manage' => 'ویرایش تنظیمات مالی، شماره‌گذاری و بانک‌ها',
                ],
            ],
            'tasks' => [
                'title' => 'وظایف و پیگیری‌ها (Tasks & Follow-ups)',
                'supports_scope' => true,
                'items' => [
                    'tasks.view' => 'مشاهده ماژول وظایف',
                    'tasks.view.all' => 'مشاهده همه وظایف سازمان',
                    'tasks.view.assigned' => 'مشاهده وظایف ارجاع‌شده به خود',
                    'tasks.view.own' => 'مشاهده وظایف ثبت‌شده توسط خود',
                    'tasks.manage' => 'ایجاد، ویرایش و حذف وظایف',
                ],
            ],
            'workflows' => [
                'title' => 'موتور گردش کار هوشمند (BPMS)',
                'supports_scope' => false,
                'items' => [
                    'workflows.view' => 'مشاهده گردش کارها و پرونده‌های جاری',
                    'workflows.manage' => 'طراحی گراف، ویرایش و حذف گردش کار',
                    'workflows.instances.control' => 'پیش‌برد دستی یا بازگشت مرحله (Go Back)',
                ],
            ],
            'sms' => [
                'title' => 'مرکز پیامک، پترن‌های خدماتی و کمپین',
                'supports_scope' => false,
                'items' => [
                    'sms.send' => 'ارسال پیامک تکی و گروهی',
                    'sms.templates' => 'مدیریت قالب‌ها و پترن‌های خدماتی',
                    'sms.scheduled.manage' => 'مدیریت و لغو صف پیامک‌های زمان‌بندی‌شده',
                    'sms.settings.manage' => 'تنظیمات درگاه پیامک و مشاهده موجودی',
                    'campaigns.view' => 'مشاهده کمپین‌های تماس صوتی',
                    'campaigns.manage' => 'ایجاد و مدیریت کمپین‌های تماس صوتی',
                ],
            ],
            'notifications' => [
                'title' => 'مرکز اعلان‌ها و اطلاعیه‌های همگانی',
                'supports_scope' => false,
                'items' => [
                    'notifications.view' => 'مشاهده اعلان‌های شخصی',
                    'notifications.broadcast' => 'ارسال اطلاعیه همگانی (Broadcast) به نقش‌ها و کاربران',
                ],
            ],
            'admin' => [
                'title' => 'مدیریت سیستم، شعب، نقش‌ها و گزارش‌ها',
                'supports_scope' => false,
                'items' => [
                    'company.view' => 'مشاهده مشخصات سازمان',
                    'company.update' => 'ویرایش مشخصات سازمان',
                    'branches.view' => 'مشاهده شعب',
                    'branches.create' => 'ایجاد شعبه جدید',
                    'branches.update' => 'ویرایش شعبه',
                    'branches.delete' => 'حذف شعبه',
                    'users.view' => 'مشاهده کاربران',
                    'users.create' => 'ایجاد کاربر جدید',
                    'users.update' => 'ویرایش کاربر',
                    'users.delete' => 'حذف کاربر',
                    'roles.view' => 'مشاهده نقش‌ها و ماتریس دسترسی',
                    'roles.manage' => 'ساخت، ویرایش و حذف نقش‌های سفارشی',
                    'reports.view' => 'مشاهده گزارش‌ها و تحلیل‌های مدیریتی',
                    'settings.manage' => 'مدیریت تنظیمات عمومی و وضعیت‌ساز',
                    'developer.manage' => 'دسترسی توسعه‌دهندگان، وب‌هوک‌ها و API Key',
                ],
            ],
        ];
    }

    /**
     * Flat list of all permission names.
     *
     * @return list<string>
     */
    public static function allPermissionNames(): array
    {
        $names = [];
        foreach (self::catalog() as $group) {
            foreach (array_keys($group['items']) as $perm) {
                $names[] = $perm;
            }
        }

        return $names;
    }

    /**
     * Resolve effective data visibility scope for a user on a module.
     */
    public static function resolveScope(User $user, string $module): string
    {
        if ($user->hasRole('owner')) {
            return self::SCOPE_ALL;
        }

        // Check role-level explicit data_scopes JSON first
        $priority = [self::SCOPE_ALL => 4, self::SCOPE_BRANCH => 3, self::SCOPE_ASSIGNED => 2, self::SCOPE_OWN => 1];
        $bestScope = null;
        $bestRank = 0;

        foreach ($user->roles as $role) {
            $scopes = is_array($role->data_scopes) ? $role->data_scopes : json_decode((string) $role->data_scopes, true);
            if (is_array($scopes) && isset($scopes[$module]) && isset($priority[$scopes[$module]])) {
                if ($priority[$scopes[$module]] > $bestRank) {
                    $bestScope = $scopes[$module];
                    $bestRank = $priority[$scopes[$module]];
                }
            }
        }

        if ($bestScope !== null) {
            return $bestScope;
        }

        // Fallback to Spatie permission names
        if ($user->can("{$module}.view.all")) {
            return self::SCOPE_ALL;
        }
        if ($user->can("{$module}.view.branch")) {
            return self::SCOPE_BRANCH;
        }
        if ($user->can("{$module}.view.assigned")) {
            return self::SCOPE_ASSIGNED;
        }
        if ($user->can("{$module}.view.own")) {
            return self::SCOPE_OWN;
        }

        // Backward compatibility for legacy roles without explicit scope
        return $user->branch_id ? self::SCOPE_BRANCH : self::SCOPE_ALL;
    }

    /**
     * Mask phone number unless user has `contacts.phone.unmask` or `owner` role.
     */
    public static function maskPhoneIfNeeded(?string $phone, ?User $user): ?string
    {
        if (! $phone || ! $user) {
            return $phone;
        }

        if ($user->hasRole('owner') || $user->can('contacts.phone.unmask')) {
            return $phone;
        }

        $len = strlen($phone);
        if ($len < 7) {
            return str_repeat('*', $len);
        }

        return substr($phone, 0, 4).str_repeat('*', max(3, $len - 7)).substr($phone, -3);
    }

    /**
     * Resolve maximum discount percent allowed for the user across their roles.
     */
    public static function maxDiscountPercent(User $user): float
    {
        if ($user->hasRole('owner') || $user->can('invoices.discount.override')) {
            return 100.0;
        }

        $max = 0.0;
        foreach ($user->roles as $role) {
            $cap = (float) ($role->max_discount_percent ?? 100.0);
            if ($cap > $max) {
                $max = $cap;
            }
        }

        return $max > 0 ? $max : 100.0;
    }
}
