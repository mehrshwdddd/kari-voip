<?php

namespace App\Services\Messaging;

use App\Models\Contact;
use App\Models\MessageLog;
use App\Models\MessageTemplate;
use App\Models\SmsProvider;
use App\Services\Messaging\Adapters\GhasedakAdapter;
use App\Services\Messaging\Adapters\KavenegarAdapter;
use App\Services\Messaging\Contracts\SmsAdapterInterface;

final class SmsManager
{
    public function __construct(
        private readonly MessageTemplateEngine $templateEngine,
        private readonly SmsComplianceGuard $complianceGuard
    ) {}

    /**
     * Compliance gate enforced at the single send point for every SMS.
     *
     * - DNC list is always respected (manual and automated).
     * - Automated messages additionally require consent and allowed hours.
     *
     * @param  array<string, mixed>  $meta
     * @return array{blocked: bool, reason: string|null}
     */
    private function checkCompliance(string $to, ?int $contactId, array $meta): array
    {
        $contact = $contactId ? Contact::find($contactId) : Contact::wherePhone($to)->first();
        $automated = (bool) ($meta['automated'] ?? false);

        if ($this->complianceGuard->isDncBlocked($to)) {
            return ['blocked' => true, 'reason' => 'dnc'];
        }

        if ($automated) {
            if (! $contact || ! $contact->sms_consent) {
                return ['blocked' => true, 'reason' => 'no_consent'];
            }

            if (! $this->complianceGuard->isWithinAllowedHours()) {
                return ['blocked' => true, 'reason' => 'outside_allowed_hours'];
            }
        }

        return ['blocked' => false, 'reason' => null];
    }

    /**
     * @param  array<string, mixed>  $meta
     */
    private function blockedLog(string $to, string $body, ?int $contactId, ?int $templateId, array $meta, string $reason): MessageLog
    {
        return MessageLog::create([
            'contact_id' => $contactId,
            'channel' => 'sms',
            'to_address' => $to,
            'template_id' => $templateId,
            'body' => $body,
            'status' => 'blocked',
            'provider' => '',
            'provider_response' => ['blocked_reason' => $reason],
            'sent_at' => null,
            'reference_type' => $meta['reference_type'] ?? null,
            'reference_id' => $meta['reference_id'] ?? null,
        ]);
    }

    public function adapter(?string $providerName = null, array $credentials = [], ?string $sender = null): SmsAdapterInterface
    {
        return match (strtolower((string) $providerName)) {
            'ghasedak', GhasedakAdapter::class => new GhasedakAdapter($credentials, $sender ?: '30005088'),
            default => new KavenegarAdapter($credentials, $sender ?: '10008663'),
        };
    }

    /**
     * Deliver an SMS through active providers with automatic failover.
     *
     * @return array{result: array{success: bool, provider_ref: string, status: string, response: array<string, mixed>}, provider: string, sender: string}
     */
    private function deliver(string $to, string $body): array
    {
        $providers = [];

        try {
            $providers = SmsProvider::where('is_active', true)
                ->orderBy('priority')
                ->get()
                ->all();
        } catch (\Throwable) {
            $providers = [];
        }

        if (count($providers) === 0) {
            $providers = [
                new SmsProvider([
                    'name' => 'کاوه‌نگار',
                    'adapter_class' => 'kavenegar',
                    'sender_number' => '10008663',
                ]),
            ];
        }

        $result = [
            'success' => false,
            'provider_ref' => '',
            'status' => 'failed',
            'response' => [],
        ];
        $usedProviderName = 'kavenegar';
        $usedSender = '10008663';

        foreach ($providers as $provider) {
            $adapter = $this->adapter(
                $provider->adapter_class,
                $provider->credentials ?? [],
                $provider->sender_number
            );

            $usedProviderName = $adapter->providerName();
            $usedSender = $provider->sender_number ?: '10008663';

            $result = $adapter->send($to, $body, $usedSender);
            if ($result['success']) {
                break;
            }
        }

        return [
            'result' => $result,
            'provider' => $usedProviderName,
            'sender' => $usedSender,
        ];
    }

    /**
     * Send an SMS with automatic failover across active providers and audit logging in message_logs.
     *
     * @param  array<string, mixed>  $meta
     */
    public function sendSms(
        string $to,
        string $body,
        ?int $contactId = null,
        ?int $templateId = null,
        array $meta = []
    ): MessageLog {
        $compliance = $this->checkCompliance($to, $contactId, $meta);
        if ($compliance['blocked']) {
            return $this->blockedLog($to, $body, $contactId, $templateId, $meta, (string) $compliance['reason']);
        }

        $delivery = $this->deliver($to, $body);
        $result = $delivery['result'];

        return MessageLog::create([
            'contact_id' => $contactId,
            'channel' => 'sms',
            'to_address' => $to,
            'from_address' => $delivery['sender'],
            'template_id' => $templateId,
            'body' => $body,
            'status' => $result['status'],
            'provider' => $delivery['provider'],
            'provider_ref' => $result['provider_ref'],
            'provider_response' => $result['response'],
            'sent_at' => $result['success'] ? now() : null,
            'reference_type' => $meta['reference_type'] ?? null,
            'reference_id' => $meta['reference_id'] ?? null,
        ]);
    }

    /**
     * Send a previously scheduled MessageLog row and update that same row (no duplicate log).
     */
    public function sendScheduledLog(MessageLog $log): MessageLog
    {
        if ($log->status !== 'scheduled') {
            return $log;
        }

        $compliance = $this->checkCompliance((string) $log->to_address, $log->contact_id, ['automated' => true]);
        if ($compliance['blocked']) {
            $log->update([
                'status' => 'blocked',
                'provider_response' => ['blocked_reason' => $compliance['reason']],
            ]);

            return $log->fresh() ?? $log;
        }

        $delivery = $this->deliver((string) $log->to_address, (string) $log->body);
        $result = $delivery['result'];

        $log->update([
            'from_address' => $delivery['sender'],
            'status' => $result['status'],
            'provider' => $delivery['provider'],
            'provider_ref' => $result['provider_ref'],
            'provider_response' => $result['response'],
            'sent_at' => $result['success'] ? now() : null,
        ]);

        return $log->fresh() ?? $log;
    }

    /**
     * Render a MessageTemplate with variables and send via SMS.
     *
     * @param  array<string, scalar|null>  $variables
     * @param  array<string, mixed>  $meta
     */
    public function sendFromTemplate(
        MessageTemplate $template,
        string $to,
        array $variables = [],
        ?int $contactId = null,
        array $meta = []
    ): MessageLog {
        $renderedBody = $this->templateEngine->render($template->body, $variables);

        return $this->sendSms($to, $renderedBody, $contactId, $template->id, $meta);
    }
}
