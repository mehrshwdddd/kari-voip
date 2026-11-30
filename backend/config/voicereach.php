<?php

return [
    'app_name' => env('VOICEREACH_APP_NAME', 'VoiceReach OS'),
    'default_timezone' => env('APP_TIMEZONE', 'Asia/Tehran'),

    'security' => [
        'webhook_replay_window_seconds' => (int) env('VOICEREACH_WEBHOOK_REPLAY_WINDOW', 300),
        'portal_otp_ttl_seconds' => (int) env('VOICEREACH_PORTAL_OTP_TTL', 300),
        'idempotency_ttl_seconds' => (int) env('VOICEREACH_IDEMPOTENCY_TTL', 86400),
    ],

    'rate_limits' => [
        'api_per_minute' => (int) env('VOICEREACH_RATE_API', 120),
        'auth_per_minute' => (int) env('VOICEREACH_RATE_AUTH', 5),
        'otp_per_minute' => (int) env('VOICEREACH_RATE_OTP', 3),
        'webhook_per_minute' => (int) env('VOICEREACH_RATE_WEBHOOK', 300),
    ],

    'presence_statuses' => ['available', 'busy', 'break', 'dnd', 'offline'],

    'license_features' => [
        'starter' => ['crm', 'appointments', 'billing', 'telephony', 'portal'],
        'pro' => ['crm', 'appointments', 'billing', 'telephony', 'portal', 'ai_receptionist', 'campaigns', 'missed_call_recovery', 'wallboard'],
        'enterprise' => ['crm', 'appointments', 'billing', 'telephony', 'portal', 'ai_receptionist', 'campaigns', 'missed_call_recovery', 'wallboard', 'whitelabel', 'ai_qa', 'multi_branch', 'custom_webhooks'],
    ],

    /**
     * Default per-module settings merged with DB overrides (global + per-branch).
     */
    'module_defaults' => [
        'billing' => [
            'vat_rate' => 9.0,
            'invoice_prefix' => 'VR-',
            'default_due_days' => 7,
            'currency' => 'IRT',
            'auto_send_sms_on_issue' => true,
            'footer_text' => 'با تشکر از اعتماد شما — این فاکتور به صورت سیستمی صادر شده است.',
            'show_official_stamp' => true,
        ],
        'appointments' => [
            'slot_duration_minutes' => 30,
            'buffer_minutes' => 10,
            'working_hours_start' => '09:00',
            'working_hours_end' => '20:00',
            'reminder_hours_before' => 24,
            'allow_portal_booking' => true,
            'max_daily_per_staff' => 24,
        ],
        'telephony' => [
            'auto_record_all' => true,
            'missed_call_auto_sms' => true,
            'missed_call_sms_template' => 'سلام، تماس شما بی‌پاسخ ماند. برای رزرو آنلاین نوبت یا درخواست تماس مجدد از پورتال مشتریان اقدام کنید.',
            'post_call_csat_enabled' => true,
            'ai_qa_auto_score' => true,
            'ring_timeout_seconds' => 25,
            'sip_wss_port' => 8089,
        ],
        'campaigns' => [
            'allowed_start_hour' => '09:00',
            'allowed_end_hour' => '20:00',
            'max_retries' => 2,
            'retry_delay_minutes' => 30,
            'respect_dnc_list' => true,
            'max_concurrent_calls' => 10,
        ],
        'messaging' => [
            'default_provider' => 'kavenegar',
            'sms_signature' => 'VoiceReach OS',
            'auto_normalize_persian' => true,
            'rate_limit_per_contact_daily' => 5,
        ],
        'portal' => [
            'enabled' => true,
            'otp_length' => 6,
            'allow_invoice_download' => true,
            'allow_callback_request' => true,
            'welcome_message' => 'به پورتال هوشمند مشتریان خوش آمدید.',
        ],
        'whitelabel' => [
            'brand_name' => 'VoiceReach OS',
            'brand_subtitle' => 'سیستم‌عامل هوشمند ارتباطات و مرکز تماس',
            'primary_color' => '#2563eb',
            'logo_url' => null,
            'support_phone' => '021-91000000',
            'hide_powered_by' => false,
        ],
    ],
];
