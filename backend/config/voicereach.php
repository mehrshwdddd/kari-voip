<?php

return [
    'license' => [
        'enforce' => (bool) env('VOICEREACH_LICENSE_ENFORCE', false),
        'public_key' => (string) env('VOICEREACH_LICENSE_PUBLIC_KEY', ''),
        'key' => (string) env('VOICEREACH_LICENSE_KEY', ''),
        'domain' => env('VOICEREACH_LICENSE_DOMAIN'),
    ],
];
