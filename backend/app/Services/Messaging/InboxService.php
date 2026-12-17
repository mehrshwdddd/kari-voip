<?php

namespace App\Services\Messaging;

use App\Models\Contact;
use App\Models\Conversation;
use App\Models\ConversationMessage;
use App\Models\User;
use Illuminate\Validation\ValidationException;

final class InboxService
{
    public function __construct(
        private readonly SmsManager $smsManager,
        private readonly DomesticMessengerService $domesticMessenger
    ) {}

    /**
     * @param  array{branch_id?: int|null, contact_id?: int|null, channel: string, subject?: string|null, external_id?: string|null}  $data
     */
    public function findOrCreateConversation(array $data): Conversation
    {
        $channel = $this->normalizeChannel($data['channel']);
        $externalId = $data['external_id'] ?? null;
        $contactId = $data['contact_id'] ?? null;
        $branchId = $data['branch_id'] ?? null;

        if ($contactId && ! $branchId) {
            $branchId = Contact::whereKey($contactId)->value('branch_id');
        }

        if ($externalId) {
            $lookup = ['channel' => $channel, 'external_id' => $externalId];
            if ($branchId) {
                $lookup['branch_id'] = $branchId;
            }

            $conversation = Conversation::firstOrCreate(
                $lookup,
                [
                    'contact_id' => $contactId,
                    'branch_id' => $branchId,
                    'subject' => $data['subject'] ?? null,
                    'status' => 'open',
                ]
            );

            if (! $conversation->contact_id && $contactId) {
                $conversation->update(['contact_id' => $contactId]);
            }

            return $conversation;
        }

        return Conversation::create([
            'channel' => $channel,
            'contact_id' => $contactId,
            'branch_id' => $branchId,
            'subject' => $data['subject'] ?? null,
            'status' => 'open',
        ]);
    }

    /**
     * @param  array{sender_type?: string, user_id?: int|null, contact_id?: int|null, body: string, status?: string, message_log_id?: int|null, metadata?: array<string, mixed>|null}  $data
     */
    public function addMessage(Conversation $conversation, array $data): ConversationMessage
    {
        $message = ConversationMessage::create([
            'conversation_id' => $conversation->id,
            'sender_type' => $data['sender_type'] ?? 'user',
            'user_id' => $data['user_id'] ?? null,
            'contact_id' => $data['contact_id'] ?? $conversation->contact_id,
            'channel' => $conversation->channel,
            'body' => $data['body'],
            'status' => $data['status'] ?? 'sent',
            'message_log_id' => $data['message_log_id'] ?? null,
            'metadata' => $data['metadata'] ?? null,
        ]);

        $conversation->forceFill([
            'last_message_at' => now(),
            'status' => $conversation->status === 'closed' ? 'open' : $conversation->status,
            'unread_count' => ($data['sender_type'] ?? 'user') === 'contact'
                ? $conversation->unread_count + 1
                : 0,
        ])->save();

        return $message;
    }

    public function sendReply(Conversation $conversation, string $body, ?User $user = null): ConversationMessage
    {
        $conversation->loadMissing('contact');
        $externalId = $conversation->external_id;
        $contactId = $conversation->contact_id;
        $logId = null;
        $status = 'sent';

        if ($conversation->channel === 'sms') {
            $contact = $conversation->contact;
            $contactPhone = $contact instanceof Contact ? $contact->phone_primary : null;
            $recipient = $externalId ?: $contactPhone;
            if (! $recipient) {
                throw ValidationException::withMessages(['body' => ['گیرنده پیامک مشخص نیست.']]);
            }
            $log = $this->smsManager->sendSms($recipient, $body, $contactId, null, [
                'reference_type' => 'conversation',
                'reference_id' => $conversation->id,
            ]);
            $logId = $log->id;
            $status = $log->status ?: 'sent';
        } elseif (in_array($conversation->channel, ['bale', 'eitaa'], true)) {
            if (! $externalId) {
                throw ValidationException::withMessages(['body' => ['شناسه گفت‌وگوی پیام‌رسان مشخص نیست.']]);
            }
            $token = $conversation->channel === 'bale'
                ? config('services.bale.bot_token')
                : config('services.eitaa.bot_token');
            $log = $this->domesticMessenger->send($conversation->channel, $externalId, $body, $contactId, is_string($token) ? $token : null);
            $logId = $log->id;
            $status = $log->status ?: 'sent';
        }

        return $this->addMessage($conversation, [
            'sender_type' => 'user',
            'user_id' => $user?->id,
            'body' => $body,
            'status' => $status,
            'message_log_id' => $logId,
        ]);
    }

    /**
     * @param  array{external_id: string, body: string, contact_id?: int|null, subject?: string|null}  $data
     * @return array{conversation: Conversation, message: ConversationMessage}
     */
    public function receiveInbound(string $channel, array $data): array
    {
        $channel = $this->normalizeChannel($channel);
        $contactId = $data['contact_id'] ?? null;

        if (! $contactId) {
            $contact = Contact::wherePhone($data['external_id'])->first();
            $contactId = $contact?->id;
        }

        $conversation = $this->findOrCreateConversation([
            'channel' => $channel,
            'external_id' => $data['external_id'],
            'contact_id' => $contactId,
            'subject' => $data['subject'] ?? null,
        ]);

        $message = $this->addMessage($conversation, [
            'sender_type' => 'contact',
            'contact_id' => $contactId,
            'body' => $data['body'],
        ]);

        return ['conversation' => $conversation->fresh(), 'message' => $message];
    }

    private function normalizeChannel(string $channel): string
    {
        $channel = strtolower(trim($channel));
        if (! in_array($channel, ['sms', 'bale', 'eitaa', 'web_chat'], true)) {
            throw ValidationException::withMessages(['channel' => ['کانال پیام پشتیبانی نمی‌شود.']]);
        }

        return $channel;
    }
}
