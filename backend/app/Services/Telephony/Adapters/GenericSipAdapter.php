<?php

namespace App\Services\Telephony\Adapters;

use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Generic SIP/WebRTC PBX adapter.
 *
 * Control operations require a configured SIP/ARI-compatible API endpoint
 * (`api_url` in integration config). Without it, operations fail loudly instead
 * of pretending to succeed. Connectivity is checked with a real HTTP probe
 * against `api_url` or `http(s)://host:port/health`.
 */
final class GenericSipAdapter extends AsteriskAdapter
{
    public function providerName(): string
    {
        return 'sip_webrtc';
    }

    /**
     * @param  array<string, mixed>  $config
     * @return array{connected: bool, latency_ms: int, version: string, message: string}
     */
    public function testConnection(array $config = []): array
    {
        $merged = array_merge($this->config, $config);
        $host = trim((string) ($merged['host'] ?? $this->config['host'] ?? ''));
        $apiUrl = trim((string) ($merged['api_url'] ?? $this->config['api_url'] ?? ''));

        if ($host === '' && $apiUrl === '') {
            return [
                'connected' => false,
                'latency_ms' => 0,
                'version' => 'Unknown',
                'message' => 'آدرس سرور SIP وارد نشده است.',
            ];
        }

        $url = $apiUrl !== ''
            ? rtrim($apiUrl, '/').'/health'
            : 'http://'.$host.':'.(int) ($merged['port'] ?? $this->config['port'] ?? 5060).'/health';

        $startedAt = microtime(true);

        try {
            $response = Http::timeout((int) ($merged['timeout'] ?? 5))->get($url);
            $latency = (int) round((microtime(true) - $startedAt) * 1000);

            if (! $response->successful()) {
                return [
                    'connected' => false,
                    'latency_ms' => $latency,
                    'version' => 'Unknown',
                    'message' => 'سرور SIP پاسخ ناموفق داد (HTTP '.$response->status().').',
                ];
            }

            return [
                'connected' => true,
                'latency_ms' => $latency,
                'version' => (string) (data_get($response->json(), 'version') ?? 'SIP'),
                'message' => 'اتصال به سرور SIP/WebRTC برقرار و تایید شد.',
            ];
        } catch (\Throwable $e) {
            return [
                'connected' => false,
                'latency_ms' => 0,
                'version' => 'Unknown',
                'message' => 'اتصال به سرور SIP برقرار نشد: '.$e->getMessage(),
            ];
        }
    }

    /**
     * @param  array<string, mixed>  $options
     * @return array{voip_call_id: string, channel: string, status: string}
     */
    public function originateCall(string $callerNumber, string $calleeNumber, array $options = []): array
    {
        $apiUrl = trim((string) ($this->config['api_url'] ?? ''));
        if ($apiUrl === '') {
            throw new RuntimeException('آداپتور SIP عمومی برای برقراری تماس نیاز به api_url پیکربندی‌شده دارد.');
        }

        try {
            $response = Http::timeout((int) ($this->config['timeout'] ?? 5))
                ->asJson()
                ->post(rtrim($apiUrl, '/').'/calls', [
                    'caller' => $callerNumber,
                    'callee' => $calleeNumber,
                ]);
        } catch (\Throwable $e) {
            throw new RuntimeException('ارتباط با سرور SIP برقرار نشد: '.$e->getMessage(), 0, $e);
        }

        if (! $response->successful()) {
            throw new RuntimeException('سرور SIP تماس را نپذیرفت (HTTP '.$response->status().').');
        }

        $data = $response->json();
        $id = (string) ($data['id'] ?? '');
        if ($id === '') {
            throw new RuntimeException('سرور SIP شناسه تماس را برنگرداند.');
        }

        return [
            'voip_call_id' => $id,
            'channel' => (string) ($data['channel'] ?? 'WebRTC/'.$callerNumber),
            'status' => 'ringing',
        ];
    }
}
