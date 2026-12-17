<?php

namespace App\Services\Growth;

use App\Models\Appointment;
use App\Models\Contact;
use App\Models\NpsResponse;
use App\Services\Messaging\SmsComplianceGuard;
use App\Services\Messaging\SmsManager;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class PatientEngagementService
{
    public function __construct(
        private readonly SmsManager $smsManager,
        private readonly SmsComplianceGuard $compliance
    ) {}

    /**
     * Send NPS survey SMS for recently completed appointments.
     *
     * @return array{surveys_sent: int}
     */
    public function sendNpsSurveys(): array
    {
        $sent = 0;
        $baseUrl = rtrim((string) config('app.url', 'http://localhost'), '/');

        Appointment::query()
            ->with('contact:id,first_name,last_name,phone_primary,sms_consent')
            ->where('status', 'completed')
            ->whereNotNull('contact_id')
            ->whereNotNull('ends_at')
            ->whereBetween('ends_at', [now()->subDays(2), now()->subMinutes(30)])
            ->whereNotExists(function ($query): void {
                $query->selectRaw('1')
                    ->from('nps_responses')
                    ->whereColumn('nps_responses.appointment_id', 'appointments.id');
            })
            ->orderBy('id')
            ->limit(200)
            ->get()
            ->each(function (Appointment $appointment) use (&$sent, $baseUrl): void {
                $contact = $appointment->contact;
                $phone = $contact instanceof Contact ? $contact->phone_primary : null;
                if (! $contact instanceof Contact || ! $phone || ! $this->compliance->canSend($contact, $phone)) {
                    return;
                }

                $survey = NpsResponse::create([
                    'contact_id' => $appointment->contact_id,
                    'appointment_id' => $appointment->id,
                    'token' => Str::random(48),
                    'status' => 'sent',
                    'channel' => 'sms',
                    'sent_at' => now(),
                ]);

                $this->smsManager->sendSms(
                    $phone,
                    "از مراجعه شما سپاسگزاریم. لطفاً به کیفیت خدمات ما از ۰ تا ۱۰ امتیاز دهید: {$baseUrl}/feedback/{$survey->token}",
                    $appointment->contact_id,
                    null,
                    [
                        'reference_type' => 'nps_survey',
                        'reference_id' => $survey->id,
                    ]
                );

                $sent++;
            });

        return ['surveys_sent' => $sent];
    }

    public function submitNps(string $token, int $score, ?string $comment = null): NpsResponse
    {
        $survey = NpsResponse::where('token', $token)->first();
        if (! $survey) {
            throw ValidationException::withMessages(['token' => ['لینک نظرسنجی معتبر نیست.']]);
        }
        if ($survey->status === 'responded') {
            throw ValidationException::withMessages(['token' => ['نظر شما قبلاً ثبت شده است.']]);
        }
        if ($score < 0 || $score > 10) {
            throw ValidationException::withMessages(['score' => ['امتیاز باید بین ۰ تا ۱۰ باشد.']]);
        }

        $survey->update([
            'score' => $score,
            'comment' => $comment,
            'status' => 'responded',
            'responded_at' => now(),
        ]);

        return $survey;
    }

    /**
     * Send a recall SMS to inactive patients with no upcoming appointment.
     *
     * @return array{recalls_sent: int}
     */
    public function sendRetentionRecalls(int $days = 90, int $limit = 50): array
    {
        $days = max(1, $days);
        $limit = max(1, min(500, $limit));
        $cutoff = now()->subDays($days);
        $sent = 0;

        Contact::query()
            ->whereIn('status', ['active', 'vip'])
            ->whereNotNull('phone_primary')
            ->where(function ($query) use ($cutoff): void {
                $query->whereNull('last_recall_at')->orWhere('last_recall_at', '<=', $cutoff);
            })
            ->whereHas('appointments', function ($query) use ($cutoff): void {
                $query->where('status', 'completed')->where('ends_at', '<=', $cutoff);
            })
            ->whereDoesntHave('appointments', function ($query): void {
                $query->where('starts_at', '>=', now())
                    ->whereNotIn('status', ['cancelled', 'no_show']);
            })
            ->orderBy('id')
            ->limit($limit)
            ->get()
            ->each(function (Contact $contact) use (&$sent): void {
                if (! $contact->phone_primary || ! $this->compliance->canSend($contact, $contact->phone_primary)) {
                    return;
                }

                $this->smsManager->sendSms(
                    $contact->phone_primary,
                    "سلام {$contact->first_name} عزیز، مدتی از آخرین ویزیت شما گذشته است. برای رزرو نوبت جدید با ما تماس بگیرید.",
                    $contact->id,
                    null,
                    [
                        'reference_type' => 'retention_recall',
                        'reference_id' => $contact->id,
                    ]
                );
                $contact->update(['last_recall_at' => now()]);
                $sent++;
            });

        return ['recalls_sent' => $sent];
    }

    /**
     * @return array{total: int, average: float, promoters: int, passives: int, detractors: int, nps: float}
     */
    public function npsSummary(): array
    {
        $scores = NpsResponse::where('status', 'responded')->whereNotNull('score')->pluck('score')->map(fn ($s) => (int) $s);
        $total = $scores->count();
        $promoters = $scores->filter(fn (int $s) => $s >= 9)->count();
        $passives = $scores->filter(fn (int $s) => $s >= 7 && $s <= 8)->count();
        $detractors = $scores->filter(fn (int $s) => $s <= 6)->count();

        return [
            'total' => $total,
            'average' => $total > 0 ? round($scores->avg(), 2) : 0.0,
            'promoters' => $promoters,
            'passives' => $passives,
            'detractors' => $detractors,
            'nps' => $total > 0 ? round((($promoters - $detractors) / $total) * 100, 1) : 0.0,
        ];
    }
}
