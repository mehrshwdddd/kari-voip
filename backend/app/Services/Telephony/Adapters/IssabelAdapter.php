<?php

namespace App\Services\Telephony\Adapters;

/**
 * Issabel PBX is built on Asterisk and exposes the same ARI interface when enabled.
 */
final class IssabelAdapter extends AsteriskAdapter
{
    public function providerName(): string
    {
        return 'issabel';
    }

    /**
     * @param  array<string, mixed>  $config
     * @return array{connected: bool, latency_ms: int, version: string, message: string}
     */
    public function testConnection(array $config = []): array
    {
        $result = parent::testConnection($config);

        if ($result['connected']) {
            $result['version'] = 'Issabel PBX / '.$result['version'];
            $result['message'] = 'اتصال به مرکز تلفن ایزابل (Issabel) برقرار و تایید شد.';
        }

        return $result;
    }
}
