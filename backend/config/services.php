<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'ai_qa' => [
        'endpoint' => env('AI_QA_ENDPOINT', ''),
        'api_key' => env('AI_QA_API_KEY', ''),
    ],

    'voip' => [
        'webhook_secret' => env('VOIP_WEBHOOK_SECRET'),
    ],

    'inbox' => [
        'webhook_secret' => env('INBOX_WEBHOOK_SECRET'),
    ],

    'bale' => [
        'bot_token' => env('BALE_BOT_TOKEN'),
    ],

    'eitaa' => [
        'bot_token' => env('EITAA_BOT_TOKEN'),
    ],

    'payment_gateways' => [
        'zarinpal' => [
            'merchant_id' => env('ZARINPAL_MERCHANT_ID', ''),
            'sandbox' => (bool) env('ZARINPAL_SANDBOX', true),
            'callback_url' => env('ZARINPAL_CALLBACK_URL', ''),
        ],
        'idpay' => [
            'api_key' => env('IDPAY_API_KEY', ''),
            'sandbox' => (bool) env('IDPAY_SANDBOX', true),
            'callback_url' => env('IDPAY_CALLBACK_URL', ''),
        ],
    ],

];
