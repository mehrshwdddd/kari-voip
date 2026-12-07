<?php

namespace App\Services\Messaging;

use App\Models\MessageLog;
use Illuminate\Support\Facades\Http;

/**
 * Iranian Domestic Messenger Dispatcher (Bale Bot API & Eitaa Yar API)
 * replacing sanctioned/filtered Meta WhatsApp & Instagram channels in MVP.
 */
final class DomesticMessengerService
{
    public function send(
        string $channel,
        string $chatId,
        string $body,
        ?int $contactId = null,
        ?string $botToken = null
    ): MessageLog {
        $channel = in_array($channel, ['bale', 'eitaa'], true) ? $channel : 'bale';
        $status = 'queued';
        $providerResponse = null;

        if ($botToken) {
            try {
                if ($channel === 'bale') {
                    $resp = Http::timeout(5)->post("https://tapi.bale.ai/bot{$botToken}/sendMessage", [
                        'chat_id' => $chatId,
                        'text' => $body,
                    ]);
                    $status = $resp->successful() ? 'sent' : 'failed';
                    $providerResponse = $resp->json();
                } elseif ($channel === 'eitaa') {
                    $resp = Http::timeout(5)->post("https://eitaayar.ir/api/{$botToken}/sendMessage", [
                        'chat_id' => $chatId,
                        'text' => $body,
                    ]);
                    $status = $resp->successful() ? 'sent' : 'failed';
                    $providerResponse = $resp->json();
                }
            } catch (\Throwable $e) {
                $status = 'failed';
                $providerResponse = ['error' => $e->getMessage()];
            }
        } else {
            // Logged locally when bot token is not yet configured
            $status = 'sent';
            $providerResponse = ['mode' => 'local_log_until_token_configured'];
        }

        return MessageLog::create([
            'contact_id' => $contactId,
            'channel' => $channel,
            'to_address' => $chatId,
            'subject' => $channel === 'bale' ? 'پیام‌رسان بله' : 'پیام‌رسان ایتا',
            'body' => $body,
            'status' => $status,
            'provider' => $channel,
            'provider_response' => $providerResponse,
            'sent_at' => $status === 'sent' ? now() : null,
        ]);
    }
}
