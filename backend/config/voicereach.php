<?php

return [
    'app_name' => env('VOICEREACH_APP_NAME', 'VoiceReach OS'),
    'default_timezone' => env('APP_TIMEZONE', 'Asia/Tehran'),

    'setup' => [
        'install_token' => env('VOICEREACH_INSTALL_TOKEN', ''),
    ],

    'seed' => [
        // Superadmin password for InitialSystemSeeder. Empty = generate a random one.
        'admin_password' => (string) env('VOICEREACH_SEED_ADMIN_PASSWORD', ''),
    ],

    'tax_percent' => (float) env('VOICEREACH_TAX_PERCENT', 9),

    'plan' => [
        'max_users' => env('VOICEREACH_PLAN_MAX_USERS'),
    ],

    'security' => [
        'webhook_replay_window_seconds' => (int) env('VOICEREACH_WEBHOOK_REPLAY_WINDOW', 300),
        'portal_otp_ttl_seconds' => (int) env('VOICEREACH_PORTAL_OTP_TTL', 300),
        'idempotency_ttl_seconds' => (int) env('VOICEREACH_IDEMPOTENCY_TTL', 86400),
        'max_sessions_per_user' => (int) env('VOICEREACH_MAX_SESSIONS_PER_USER', 5),
    ],

    'rate_limits' => [
        'api_per_minute' => (int) env('VOICEREACH_RATE_API', 120),
        'auth_per_minute' => (int) env('VOICEREACH_RATE_AUTH', 5),
        'otp_per_minute' => (int) env('VOICEREACH_RATE_OTP', 3),
        'webhook_per_minute' => (int) env('VOICEREACH_RATE_WEBHOOK', 300),
    ],

    'presence_statuses' => ['available', 'busy', 'break', 'dnd', 'offline'],

    'license' => [
        'enforce' => (bool) env('VOICEREACH_LICENSE_ENFORCE', false),
        'public_key' => env('VOICEREACH_LICENSE_PUBLIC_KEY', ''),
        'key' => env('VOICEREACH_LICENSE_KEY', ''),
        'domain' => env('VOICEREACH_LICENSE_DOMAIN'),
    ],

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
            'pdf_orientation' => 'portrait',
            'pdf_paper_size' => 'a4',
            'pdf_template' => 'official_iran',
            'pdf_header_color' => '#0f172a',
            'company_logo_data' => null,
            'company_stamp_data' => null,
            'company_economic_code' => '',
            'company_national_id' => '',
            'company_registration_no' => '',
            'company_postal_code' => '',
            'company_address' => '',
            'show_amount_in_words' => true,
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
            'allowed_hours_start' => '09:00',
            'allowed_hours_end' => '20:00',
        ],
        'portal' => [
            'enabled' => true,
            'otp_length' => 6,
            'allow_invoice_download' => true,
            'allow_callback_request' => true,
            'welcome_message' => 'به پورتال هوشمند مشتریان خوش آمدید.',
        ],
        'scheduler' => [
            'appointment_reminders_enabled' => true,
            'appointment_reminders_interval' => 1,
            'scheduled_sms_enabled' => true,
            'scheduled_sms_interval' => 1,
            'campaign_dispatch_enabled' => true,
            'campaign_dispatch_interval' => 1,
            'workflow_delays_enabled' => true,
            'workflow_delays_interval' => 1,
        ],
        'otp' => [
            'login_enabled' => true,
            'otp_ttl_seconds' => 120,
            'dev_debug_enabled' => true,
            'dev_skip_sms' => true,
        ],
        'whitelabel' => [
            'brand_name' => 'VoiceReach OS',
            'brand_subtitle' => 'سیستم‌عامل هوشمند ارتباطات و مرکز تماس',
            'primary_color' => '#2563eb',
            'logo_url' => null,
            'support_phone' => '021-91000000',
            'hide_powered_by' => false,
        ],
        'ai' => [
            'provider_preset' => env('VOICEREACH_AI_PRESET', 'avalai'),
            'api_url' => env('VOICEREACH_AI_URL', 'https://api.avalai.ir'),
            'api_key' => env('VOICEREACH_AI_KEY', ''),
            'model' => env('VOICEREACH_AI_MODEL', 'gpt-4o-mini'),
            'temperature' => 0.2,
            'stt_provider' => 'whisper_compatible',
            'tts_voice' => 'fa-IR-DilaraNeural',
            'system_prompt' => 'شما منشی تلفنی هوشمند، محترمانه و دقیق فارسی در سامانه VoiceReach OS هستید. پاسخ‌ها باید کوتاه، طبیعی، محاوره‌ای محترمانه و مناسب خوانش صوتی تلفنی (حداکثر ۲ جمله) باشد.',
        ],
    ],
];
