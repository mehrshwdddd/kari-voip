<?php

namespace App\Services\Telephony\Adapters;

use App\Services\Telephony\Contracts\TelephonyAdapterInterface;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Real Asterisk ARI adapter.
 *
 * All operations call the configured ARI endpoint and throw a RuntimeException
 * when the PBX is unreachable or rejects the request. There is no fake success.
 */
class AsteriskAdapter implements TelephonyAdapterInterface
{
    /**
     * @param  array<string, mixed>  $config
     */
    public function __construct(
        protected readonly array $config = []
    ) {}

    public function providerName(): string
    {
        return 'asterisk';
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    protected function setting(string $key, mixed $default = null, array $overrides = []): mixed
    {
        return $overrides[$key] ?? $this->config[$key] ?? config("services.voip.{$key}", $default);
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    protected function baseUrl(array $overrides = []): string
    {
        $ariUrl = trim((string) $this->setting('ari_url', '', $overrides));
        if ($ariUrl !== '') {
            return rtrim($ariUrl, '/');
        }

        $host = trim((string) $this->setting('host', '127.0.0.1', $overrides));
        $port = (int) $this->setting('port', 8088, $overrides);
        $scheme = (bool) $this->setting('https', false, $overrides) ? 'https' : 'http';

        return rtrim($scheme.'://'.$host.':'.$port, '/');
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    protected function client(array $overrides = []): PendingRequest
    {
        return Http::timeout((int) $this->setting('timeout', 5, $overrides))
            ->withBasicAuth(
                (string) $this->setting('ari_user', '', $overrides),
                (string) $this->setting('ari_secret', '', $overrides),
            );
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    protected function assertConfigured(array $overrides = []): void
    {
        if ((string) $this->setting('ari_user', '', $overrides) === ''
            || (string) $this->setting('ari_secret', '', $overrides) === '') {
            throw new RuntimeException('اتصال به سانترال ممکن نیست: اطلاعات ورود ARI پیکربندی نشده است.');
        }
    }

    /**
     * @param  array<string, mixed>  $options
     * @return array{voip_call_id: string, channel: string, status: string}
     */
    public function originateCall(string $callerNumber, string $calleeNumber, array $options = []): array
    {
        $this->assertConfigured();

        $context = (string) $this->setting('context', 'from-internal');

        try {
            $response = $this->client()->asJson()->post($this->baseUrl().'/ari/channels', [
                'endpoint' => 'PJSIP/'.$calleeNumber,
                'extension' => $callerNumber,
                'context' => $context,
                'priority' => 1,
                'callerId' => $callerNumber,
                'app' => $options['app'] ?? 'voicereach',
                'appArgs' => $options['app_args'] ?? 'outbound',
            ]);
        } catch (\Throwable $e) {
            throw new RuntimeException('ارتباط با سانترال برقرار نشد: '.$e->getMessage(), 0, $e);
        }

        if (! $response->successful()) {
            throw new RuntimeException('سانترال تماس خروجی را نپذیرفت (HTTP '.$response->status().').');
        }

        $data = $response->json();
        $id = (string) ($data['id'] ?? '');
        if ($id === '') {
            throw new RuntimeException('سانترال شناسه کانال تماس را برنگرداند.');
        }

        return [
            'voip_call_id' => $id,
            'channel' => (string) ($data['name'] ?? 'PJSIP/'.$calleeNumber),
            'status' => 'ringing',
        ];
    }

    public function answerCall(string $voipCallId): bool
    {
        return $this->ari('POST', '/ari/channels/'.rawurlencode($voipCallId).'/answer');
    }

    public function rejectCall(string $voipCallId): bool
    {
        return $this->ari('DELETE', '/ari/channels/'.rawurlencode($voipCallId), ['reason' => 'busy']);
    }

    public function hangupCall(string $voipCallId): bool
    {
        return $this->ari('DELETE', '/ari/channels/'.rawurlencode($voipCallId), ['reason' => 'normal']);
    }

    public function holdCall(string $voipCallId, bool $hold = true): bool
    {
        $path = '/ari/channels/'.rawurlencode($voipCallId).'/hold';

        return $hold ? $this->ari('POST', $path) : $this->ari('DELETE', $path);
    }

    public function muteCall(string $voipCallId, bool $mute = true): bool
    {
        $path = '/ari/channels/'.rawurlencode($voipCallId).'/mute';

        return $mute ? $this->ari('POST', $path, ['direction' => 'in']) : $this->ari('DELETE', $path);
    }

    public function transferCall(string $voipCallId, string $targetExtension): bool
    {
        $endpoint = str_contains($targetExtension, '/') ? $targetExtension : 'PJSIP/'.$targetExtension;

        return $this->ari('POST', '/ari/channels/'.rawurlencode($voipCallId).'/redirect', [
            'endpoint' => $endpoint,
        ]);
    }

    public function startRecording(string $voipCallId): string
    {
        $recordingName = 'rec_'.$voipCallId.'_'.now()->format('Ymd_His');

        $this->ari('POST', '/ari/channels/'.rawurlencode($voipCallId).'/record', [
            'name' => $recordingName,
            'format' => 'wav',
            'beep' => false,
            'ifExists' => 'overwrite',
        ]);

        return "recordings/{$recordingName}.wav";
    }

    public function stopRecording(string $voipCallId): bool
    {
        return $this->ari('POST', '/ari/recordings/live/'.rawurlencode($voipCallId).'/stop');
    }

    /**
     * Supervisor live call monitoring via Asterisk ChanSpy (listen, whisper, barge).
     *
     * @return array{active: bool, mode: string, supervisor_extension: string, chan_spy_options: string}
     */
    public function monitorCall(string $voipCallId, string $supervisorExtension, string $mode = 'listen'): array
    {
        $chanSpyOptions = match ($mode) {
            'whisper' => 'qw',
            'barge' => 'qB',
            default => 'q',
        };

        $this->ari('POST', '/ari/channels', [
            'endpoint' => 'PJSIP/'.$supervisorExtension,
            'app' => 'voicereach-chanspy',
            'appArgs' => $chanSpyOptions,
            'variables' => [
                'SPY_TARGET_CHANNEL' => $voipCallId,
                'SPY_OPTIONS' => $chanSpyOptions,
            ],
        ]);

        return [
            'active' => true,
            'mode' => $mode,
            'supervisor_extension' => $supervisorExtension,
            'chan_spy_options' => $chanSpyOptions,
        ];
    }

    /**
     * Real connectivity probe against Asterisk ARI.
     *
     * @param  array<string, mixed>  $config
     * @return array{connected: bool, latency_ms: int, version: string, message: string}
     */
    public function testConnection(array $config = []): array
    {
        $merged = array_merge($this->config, $config);
        $host = trim((string) ($merged['host'] ?? $this->config['host'] ?? ''));
        $ariUrl = trim((string) ($merged['ari_url'] ?? $this->config['ari_url'] ?? ''));

        if ($host === '' && $ariUrl === '') {
            return [
                'connected' => false,
                'latency_ms' => 0,
                'version' => 'Unknown',
                'message' => 'آدرس سرور Asterisk/PBX وارد نشده است.',
            ];
        }

        $user = (string) ($merged['ari_user'] ?? $merged['username'] ?? $this->config['ari_user'] ?? config('services.voip.ari_user', ''));
        $secret = (string) ($merged['ari_secret'] ?? $merged['secret'] ?? $this->config['ari_secret'] ?? config('services.voip.ari_secret', ''));

        if ($user === '' || $secret === '') {
            return [
                'connected' => false,
                'latency_ms' => 0,
                'version' => 'Unknown',
                'message' => 'اطلاعات ورود ARI (نام کاربری/رمز) پیکربندی نشده است.',
            ];
        }

        $url = $this->baseUrl($merged).'/ari/asterisk/info';
        $startedAt = microtime(true);

        try {
            $response = Http::timeout((int) ($merged['timeout'] ?? 5))
                ->withBasicAuth($user, $secret)
                ->get($url);

            $latency = (int) round((microtime(true) - $startedAt) * 1000);

            if (! $response->successful()) {
                return [
                    'connected' => false,
                    'latency_ms' => $latency,
                    'version' => 'Unknown',
                    'message' => 'سانترال به درخواست تست اتصال پاسخ ناموفق داد (HTTP '.$response->status().').',
                ];
            }

            $version = (string) (data_get($response->json(), 'system.version') ?? 'Unknown');

            return [
                'connected' => true,
                'latency_ms' => $latency,
                'version' => $version,
                'message' => 'اتصال به هسته تلفنی Asterisk برقرار و تایید شد.',
            ];
        } catch (\Throwable $e) {
            return [
                'connected' => false,
                'latency_ms' => 0,
                'version' => 'Unknown',
                'message' => 'اتصال به سانترال برقرار نشد: '.$e->getMessage(),
            ];
        }
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    protected function ari(string $method, string $path, array $payload = []): bool
    {
        $this->assertConfigured();

        try {
            $request = $this->client();
            $response = $method === 'DELETE'
                ? $request->delete($this->baseUrl().$path, $payload)
                : $request->asJson()->post($this->baseUrl().$path, $payload);
        } catch (\Throwable $e) {
            throw new RuntimeException('ارتباط با سانترال برقرار نشد: '.$e->getMessage(), 0, $e);
        }

        if (! $response->successful()) {
            throw new RuntimeException('عملیات سانترال ناموفق بود (HTTP '.$response->status().').');
        }

        return true;
    }
}
