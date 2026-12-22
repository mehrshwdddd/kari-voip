<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\CallDirectionEnum;
use App\Enums\CallStatusEnum;
use App\Enums\CallTypeEnum;
use App\Events\CallAnswered;
use App\Events\CallEnded;
use App\Events\CallRecorded;
use App\Events\CallStarted;
use App\Events\CallTransferred;
use App\Http\Controllers\Controller;
use App\Models\Call;
use App\Models\CallDisposition;
use App\Models\CallQueue;
use App\Models\Contact;
use App\Services\Telephony\Contracts\TelephonyAdapterInterface;
use App\Services\Telephony\RecordingCryptoService;
use App\Services\Telephony\TelephonyManager;
use App\Support\DataScope;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Symfony\Component\HttpFoundation\Response;

final class CallController extends Controller
{
    public function __construct(
        private readonly TelephonyAdapterInterface $telephony
    ) {}

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Call::class);

        $user = $request->user();
        $query = Call::with([
            'contact:id,first_name,last_name,phone_primary,status,is_vip',
            'user:id,name',
            'branch:id,name',
            'queue:id,name',
        ]);

        // Fail-closed branch isolation (BOLA protection)
        if (! DataScope::hasExplicitAllScope($user, 'calls')) {
            $user->branch_id === null
                ? $query->whereNull('branch_id')
                : $query->where('branch_id', $user->branch_id);
        }

        if ($request->filled('direction')) {
            $query->where('direction', $request->input('direction'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('contact_id')) {
            $query->where('contact_id', $request->integer('contact_id'));
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search) {
                $q->where('caller_number', 'like', "%{$search}%")
                    ->orWhere('callee_number', 'like', "%{$search}%")
                    ->orWhere('disposition', 'like', "%{$search}%")
                    ->orWhereHas('contact', function ($cq) use ($search) {
                        $cq->where('first_name', 'like', "%{$search}%")
                            ->orWhere('last_name', 'like', "%{$search}%");
                    });
            });
        }

        $calls = $query->latest('started_at')->paginate($request->integer('per_page', 20));

        // Summary metrics
        $statsQuery = Call::query();
        if (! DataScope::hasExplicitAllScope($user, 'calls')) {
            $user->branch_id === null
                ? $statsQuery->whereNull('branch_id')
                : $statsQuery->where('branch_id', $user->branch_id);
        }

        $stats = [
            'total_calls' => (clone $statsQuery)->count(),
            'active_calls' => (clone $statsQuery)->whereIn('status', ['ringing', 'active', 'on_hold'])->count(),
            'missed_calls' => (clone $statsQuery)->where('status', 'missed')->count(),
            'avg_duration' => (int) round((float) (clone $statsQuery)->where('duration_seconds', '>', 0)->avg('duration_seconds')),
        ];

        return response()->json([
            'data' => $calls->items(),
            'current_page' => $calls->currentPage(),
            'last_page' => $calls->lastPage(),
            'per_page' => $calls->perPage(),
            'total' => $calls->total(),
            'stats' => $stats,
        ]);
    }

    /**
     * Get currently active / ringing calls for Receptionist Workspace & Screen Pop.
     */
    public function active(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Call::class);

        $user = $request->user();
        $query = Call::with([
            'contact.tagPivots',
            'contact.branch:id,name',
            'contact.assignedUser:id,name',
            'contact.notesList' => fn ($q) => $q->with('user:id,name')->limit(5),
            'contact.calls' => fn ($q) => $q->where('status', 'ended')->limit(5),
            'user:id,name',
            'branch:id,name',
            'queue:id,name',
            'events',
        ])->whereIn('status', [
            CallStatusEnum::RINGING->value,
            CallStatusEnum::ACTIVE->value,
            CallStatusEnum::ON_HOLD->value,
        ]);

        if (! DataScope::hasExplicitAllScope($user, 'calls')) {
            $user->branch_id === null
                ? $query->whereNull('branch_id')
                : $query->where('branch_id', $user->branch_id);
        }

        $activeCalls = $query->orderByDesc('started_at')->get();

        return response()->json([
            'active_calls' => $activeCalls,
        ]);
    }

    public function show(Call $call): JsonResponse
    {
        $this->authorize('view', $call);

        $call->load([
            'contact.tagPivots',
            'contact.branch:id,name',
            'contact.assignedUser:id,name',
            'contact.notesList.user:id,name',
            'user:id,name',
            'branch:id,name',
            'queue:id,name',
            'events',
        ]);

        return response()->json([
            'call' => $call,
        ]);
    }

    /**
     * Initiate an outbound Click-to-Call.
     */
    public function clickToCall(Request $request): JsonResponse
    {
        $this->authorize('create', Call::class);

        $validated = $request->validate([
            'callee_number' => ['required', 'string', 'max:30'],
            'contact_id' => ['nullable', 'exists:contacts,id'],
            'caller_extension' => ['nullable', 'string', 'max:20'],
        ]);

        $user = $request->user();
        $calleeNumber = trim($validated['callee_number']);
        $callerExtension = $validated['caller_extension'] ?? '101';

        $contact = null;
        if (! empty($validated['contact_id'])) {
            $contact = Contact::find($validated['contact_id']);
        } else {
            $contact = Contact::where('phone_primary', $calleeNumber)->first();
        }

        if ($contact) {
            DataScope::requireBranch($user, $contact->branch_id, 'contacts', 'شما به اطلاعات این مشتری دسترسی ندارید.');
        }

        try {
            $pbxResult = $this->telephony->originateCall($callerExtension, $calleeNumber);
        } catch (\RuntimeException $e) {
            return $this->pbxUnavailable($e);
        }

        $call = Call::create([
            'branch_id' => $user->branch_id ?? $contact?->branch_id,
            'contact_id' => $contact?->id,
            'caller_number' => $callerExtension,
            'callee_number' => $calleeNumber,
            'direction' => CallDirectionEnum::OUTBOUND,
            'type' => CallTypeEnum::MANUAL,
            'status' => CallStatusEnum::ACTIVE,
            'user_id' => $user->id,
            'voip_provider' => $this->telephony->providerName(),
            'voip_call_id' => $pbxResult['voip_call_id'],
            'voip_channel' => $pbxResult['channel'],
            'started_at' => now(),
            'answered_at' => now(),
        ]);

        $call->events()->create([
            'event_type' => 'call.originated',
            'payload' => ['initiated_by' => $user->id, 'channel' => $pbxResult['channel']],
            'occurred_at' => now(),
        ]);

        if ($contact) {
            $contact->update(['last_contact_at' => now()]);
        }

        event(new CallStarted($call));

        return response()->json([
            'success' => true,
            'message' => 'تماس خروجی برقرار شد.',
            'call' => $call->load([
                'contact.tagPivots',
                'contact.notesList.user:id,name',
                'user:id,name',
                'events',
            ]),
        ], 201);
    }

    /**
     * Simulate an incoming call to test Receptionist Screen Pop.
     */
    public function simulateInbound(Request $request): JsonResponse
    {
        $this->authorize('create', Call::class);

        $validated = $request->validate([
            'caller_number' => ['nullable', 'string', 'max:30'],
            'contact_id' => ['nullable', 'exists:contacts,id'],
        ]);

        $user = $request->user();
        $contact = null;

        if (! empty($validated['contact_id'])) {
            $contact = Contact::find($validated['contact_id']);
        } elseif (! empty($validated['caller_number'])) {
            $contact = Contact::where('phone_primary', $validated['caller_number'])->first();
        } else {
            $contact = Contact::latest()->first();
        }

        $callerNumber = $validated['caller_number'] ?? ($contact?->phone_primary ?? '09121112233');
        $queue = CallQueue::first();

        $call = Call::create([
            'branch_id' => $user->branch_id ?? $contact?->branch_id,
            'contact_id' => $contact?->id,
            'caller_number' => $callerNumber,
            'callee_number' => '02188889999',
            'direction' => CallDirectionEnum::INBOUND,
            'type' => CallTypeEnum::MANUAL,
            'status' => CallStatusEnum::RINGING,
            'user_id' => $user->id,
            'queue_id' => $queue?->id,
            'voip_provider' => $this->telephony->providerName(),
            'voip_call_id' => 'sim_'.uniqid(),
            'voip_channel' => "PJSIP/{$callerNumber}",
            'started_at' => now(),
        ]);

        $call->events()->create([
            'event_type' => 'call.ringing',
            'payload' => ['caller' => $callerNumber, 'queue' => $queue?->name],
            'occurred_at' => now(),
        ]);

        event(new CallStarted($call));

        return response()->json([
            'success' => true,
            'message' => 'تماس ورودی در حال زنگ خوردن است (Screen Pop فعال شد).',
            'call' => $call->load([
                'contact.tagPivots',
                'contact.notesList.user:id,name',
                'user:id,name',
                'queue:id,name',
                'events',
            ]),
        ], 201);
    }

    public function answer(Request $request, Call $call): JsonResponse
    {
        $this->authorize('control', $call);

        if (! $this->isSimulatedCall($call)) {
            try {
                $this->telephony->answerCall((string) $call->voip_call_id);
            } catch (\RuntimeException $e) {
                return $this->pbxUnavailable($e);
            }
        }

        $ringDuration = $call->started_at ? (int) abs(now()->diffInSeconds($call->started_at)) : 3;

        $call->update([
            'status' => CallStatusEnum::ACTIVE,
            'answered_at' => now(),
            'ring_duration' => $ringDuration,
            'user_id' => $request->user()->id,
        ]);

        $call->events()->create([
            'event_type' => 'call.answered',
            'payload' => ['answered_by' => $request->user()->name],
            'occurred_at' => now(),
        ]);

        event(new CallAnswered($call));

        return response()->json([
            'success' => true,
            'message' => 'تماس پاسخ داده شد.',
            'call' => $call->fresh(['contact.tagPivots', 'contact.notesList.user:id,name', 'user:id,name', 'events']),
        ]);
    }

    public function reject(Request $request, Call $call): JsonResponse
    {
        $this->authorize('control', $call);

        if (! $this->isSimulatedCall($call)) {
            try {
                $this->telephony->rejectCall((string) $call->voip_call_id);
            } catch (\RuntimeException $e) {
                return $this->pbxUnavailable($e);
            }
        }

        $call->update([
            'status' => CallStatusEnum::MISSED,
            'ended_at' => now(),
        ]);

        $call->events()->create([
            'event_type' => 'call.rejected',
            'payload' => ['rejected_by' => $request->user()->name],
            'occurred_at' => now(),
        ]);

        event(new CallEnded($call));

        return response()->json([
            'success' => true,
            'message' => 'تماس رد شد.',
            'call' => $call,
        ]);
    }

    public function end(Request $request, Call $call): JsonResponse
    {
        $this->authorize('control', $call);

        if (! $this->isSimulatedCall($call)) {
            try {
                $this->telephony->hangupCall((string) $call->voip_call_id);
            } catch (\RuntimeException $e) {
                return $this->pbxUnavailable($e);
            }
        }

        $referenceTime = $call->answered_at ?? $call->started_at ?? now();
        $duration = max(1, (int) abs(now()->diffInSeconds($referenceTime)));

        $call->update([
            'status' => CallStatusEnum::ENDED,
            'ended_at' => now(),
            'duration_seconds' => $duration,
            'is_recording' => false,
        ]);

        $call->events()->create([
            'event_type' => 'call.ended',
            'payload' => ['duration_seconds' => $duration],
            'occurred_at' => now(),
        ]);

        event(new CallEnded($call));

        return response()->json([
            'success' => true,
            'message' => 'مکالمه پایان یافت.',
            'call' => $call->fresh(['contact.tagPivots', 'user:id,name', 'events']),
        ]);
    }

    public function hold(Request $request, Call $call): JsonResponse
    {
        $this->authorize('control', $call);

        $shouldHold = $call->status !== CallStatusEnum::ON_HOLD;

        if (! $this->isSimulatedCall($call)) {
            try {
                $this->telephony->holdCall((string) $call->voip_call_id, $shouldHold);
            } catch (\RuntimeException $e) {
                return $this->pbxUnavailable($e);
            }
        }

        $call->update([
            'status' => $shouldHold ? CallStatusEnum::ON_HOLD : CallStatusEnum::ACTIVE,
        ]);

        $call->events()->create([
            'event_type' => $shouldHold ? 'call.hold.started' : 'call.hold.ended',
            'payload' => ['by' => $request->user()->name],
            'occurred_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => $shouldHold ? 'تماس در حالت انتظار (Hold) قرار گرفت.' : 'تماس از حالت انتظار خارج شد.',
            'call' => $call->fresh(['contact.tagPivots', 'user:id,name', 'events']),
        ]);
    }

    public function mute(Request $request, Call $call): JsonResponse
    {
        $this->authorize('control', $call);

        $nextMute = ! $call->is_muted;

        if (! $this->isSimulatedCall($call)) {
            try {
                $this->telephony->muteCall((string) $call->voip_call_id, $nextMute);
            } catch (\RuntimeException $e) {
                return $this->pbxUnavailable($e);
            }
        }

        $call->update([
            'is_muted' => $nextMute,
        ]);

        $call->events()->create([
            'event_type' => $nextMute ? 'call.muted' : 'call.unmuted',
            'payload' => ['by' => $request->user()->name],
            'occurred_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => $nextMute ? 'میکروفون بی‌صدا شد.' : 'میکروفون وصل شد.',
            'call' => $call->fresh(['contact.tagPivots', 'user:id,name', 'events']),
        ]);
    }

    public function transfer(Request $request, Call $call): JsonResponse
    {
        $this->authorize('control', $call);

        $validated = $request->validate([
            'target' => ['required', 'string', 'max:50'],
        ]);

        if (! $this->isSimulatedCall($call)) {
            try {
                $this->telephony->transferCall((string) $call->voip_call_id, $validated['target']);
            } catch (\RuntimeException $e) {
                return $this->pbxUnavailable($e);
            }
        }

        $call->update([
            'status' => CallStatusEnum::TRANSFERRED,
            'transfer_to' => $validated['target'],
            'transferred_at' => now(),
            'ended_at' => now(),
        ]);

        $call->events()->create([
            'event_type' => 'call.transferred',
            'payload' => ['target' => $validated['target'], 'by' => $request->user()->name],
            'occurred_at' => now(),
        ]);

        event(new CallTransferred($call));

        return response()->json([
            'success' => true,
            'message' => "تماس به داخلی/اپراتور {$validated['target']} منتقل شد.",
            'call' => $call,
        ]);
    }

    public function startRecording(Request $request, Call $call): JsonResponse
    {
        $this->authorize('control', $call);

        if (! $this->isSimulatedCall($call)) {
            try {
                $recordingPath = $this->telephony->startRecording((string) $call->voip_call_id);
            } catch (\RuntimeException $e) {
                return $this->pbxUnavailable($e);
            }
        } else {
            $recordingPath = 'recordings/rec_'.$call->id.'_'.now()->format('Ymd_His').'.wav';
        }

        if (! $this->isSafeRecordingPath($recordingPath)) {
            return response()->json(['success' => false, 'message' => 'مسیر فایل ضبط نامعتبر است.'], 500);
        }

        // Local placeholder recording is stored encrypted at rest.
        if (! Storage::disk('local')->exists($recordingPath)) {
            Storage::disk('local')->put($recordingPath, app(RecordingCryptoService::class)->encrypt($this->generateSilentWavBytes()));
        }

        $call->update([
            'is_recording' => true,
            'recording_path' => $recordingPath,
        ]);

        $call->events()->create([
            'event_type' => 'call.recording.started',
            'payload' => ['by' => $request->user()->name],
            'occurred_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'ضبط مکالمه آغاز شد.',
            'call' => $call->fresh(['contact.tagPivots', 'user:id,name', 'events']),
        ]);
    }

    public function stopRecording(Request $request, Call $call): JsonResponse
    {
        $this->authorize('control', $call);

        if (! $this->isSimulatedCall($call)) {
            try {
                $this->telephony->stopRecording((string) $call->voip_call_id);
            } catch (\RuntimeException $e) {
                return $this->pbxUnavailable($e);
            }
        }

        if (! empty($call->recording_path) && $this->isSafeRecordingPath($call->recording_path)) {
            $this->encryptRecordingAtRest($call->recording_path);
        }

        $call->update([
            'is_recording' => false,
        ]);

        $call->events()->create([
            'event_type' => 'call.recording.stopped',
            'payload' => ['by' => $request->user()->name],
            'occurred_at' => now(),
        ]);

        event(new CallRecorded($call));

        return response()->json([
            'success' => true,
            'message' => 'ضبط مکالمه ذخیره و متوقف شد.',
            'call' => $call->fresh(['contact.tagPivots', 'user:id,name', 'events']),
        ]);
    }

    public function disposition(Request $request, Call $call): JsonResponse
    {
        $this->authorize('control', $call);

        $validated = $request->validate([
            'disposition' => ['required', 'string', 'max:100'],
            'disposition_note' => ['nullable', 'string'],
        ]);

        $call->update([
            'disposition' => $validated['disposition'],
            'disposition_note' => $validated['disposition_note'] ?? $call->disposition_note,
        ]);

        $call->events()->create([
            'event_type' => 'call.disposition.set',
            'payload' => [
                'disposition' => $validated['disposition'],
                'by' => $request->user()->name,
            ],
            'occurred_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'نتیجه تماس با موفقیت ثبت شد.',
            'call' => $call,
        ]);
    }

    public function addNote(Request $request, Call $call): JsonResponse
    {
        $this->authorize('control', $call);

        $validated = $request->validate([
            'content' => ['required', 'string'],
            'type' => ['nullable', 'string', 'in:note,task,follow_up'],
        ]);

        $call->update([
            'disposition_note' => $validated['content'],
        ]);

        if ($call->contact_id) {
            $call->contact?->notesList()->create([
                'user_id' => $request->user()->id,
                'content' => $validated['content'],
                'type' => $validated['type'] ?? 'note',
                'is_pinned' => false,
            ]);
        }

        $call->events()->create([
            'event_type' => 'call.note.added',
            'payload' => ['content' => $validated['content']],
            'occurred_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'یادداشت تماس ثبت و به پرونده مشتری اضافه شد.',
            'call' => $call->fresh(['contact.notesList.user:id,name', 'events']),
        ], 201);
    }

    /**
     * Supervisor live call monitoring (listen / whisper / barge) via Asterisk ChanSpy.
     */
    public function monitor(Request $request, Call $call): JsonResponse
    {
        $this->authorize('control', $call);

        $validated = $request->validate([
            'mode' => ['required', 'string', 'in:listen,whisper,barge'],
            'supervisor_extension' => ['required', 'string', 'max:20'],
        ]);

        if ($this->isSimulatedCall($call)) {
            $result = [
                'active' => true,
                'mode' => $validated['mode'],
                'supervisor_extension' => $validated['supervisor_extension'],
                'chan_spy_options' => match ($validated['mode']) {
                    'whisper' => 'qw',
                    'barge' => 'qB',
                    default => 'q',
                },
            ];
        } else {
            $adapter = app(TelephonyManager::class)->adapter();
            if (! method_exists($adapter, 'monitorCall')) {
                return response()->json(['success' => false, 'message' => 'این سانترال از نظارت زنده پشتیبانی نمی‌کند.'], 422);
            }

            try {
                $result = $adapter->monitorCall((string) $call->voip_call_id, $validated['supervisor_extension'], $validated['mode']);
            } catch (\RuntimeException $e) {
                return $this->pbxUnavailable($e);
            }
        }

        $call->events()->create([
            'event_type' => 'call.supervisor.monitor',
            'payload' => [
                'mode' => $validated['mode'],
                'supervisor' => $request->user()->name,
                'extension' => $validated['supervisor_extension'],
            ],
            'occurred_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'نظارت زنده سوپروایزر روی مکالمه فعال شد.',
            'monitor' => $result,
        ]);
    }

    /**
     * Issue a temporary Signed URL for call recording playback.
     */
    public function recordingUrl(Call $call): JsonResponse
    {
        $this->authorize('listenRecording', $call);

        if (empty($call->recording_path)) {
            return response()->json([
                'message' => 'فایل ضبط‌شده‌ای برای این تماس وجود ندارد.',
            ], 404);
        }

        $signedUrl = URL::temporarySignedRoute(
            'api.v1.calls.recording.stream',
            now()->addMinutes(15),
            ['call' => $call->id]
        );

        $downloadUrl = URL::temporarySignedRoute(
            'api.v1.calls.recording.stream',
            now()->addMinutes(15),
            ['call' => $call->id, 'download' => 1]
        );

        return response()->json([
            'recording_url' => $signedUrl,
            'download_url' => $downloadUrl,
            'expires_in_seconds' => 900,
        ]);
    }

    /**
     * Stream or download the recording file after verifying the cryptographic signature.
     */
    public function streamRecording(Request $request, Call $call): Response
    {
        if (! $request->hasValidSignature()) {
            abort(403, 'لینک پخش فایل صوتی منقضی یا نامعتبر است.');
        }

        $path = (string) $call->recording_path;
        if ($path === '' || ! $this->isSafeRecordingPath($path)) {
            abort(404);
        }

        if (! Storage::disk('local')->exists($path)) {
            abort(404);
        }

        $disposition = $request->boolean('download') ? 'attachment' : 'inline';
        $crypto = app(RecordingCryptoService::class);

        return response()->stream(function () use ($path, $crypto): void {
            $stream = Storage::disk('local')->readStream($path);
            if (! is_resource($stream)) {
                return;
            }

            $head = fread($stream, 6);
            if ($head === 'VRENC1') {
                rewind($stream);
                $raw = stream_get_contents($stream);
                fclose($stream);
                echo $crypto->decrypt((string) $raw);

                return;
            }

            if (is_string($head) && $head !== '') {
                echo $head;
            }

            while (! feof($stream)) {
                $chunk = fread($stream, 65536);
                if ($chunk === false) {
                    break;
                }
                echo $chunk;
            }
            fclose($stream);
        }, 200, [
            'Content-Type' => 'audio/wav',
            'Content-Disposition' => $disposition.'; filename="voicereach-call-'.$call->id.'.wav"',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    private function isSimulatedCall(Call $call): bool
    {
        $voipCallId = (string) ($call->voip_call_id ?? '');

        return $voipCallId === ''
            || str_starts_with($voipCallId, 'sim_')
            || str_starts_with($voipCallId, 'seed_');
    }

    private function pbxUnavailable(\RuntimeException $e): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => $e->getMessage(),
        ], 502);
    }

    private function isSafeRecordingPath(string $path): bool
    {
        return preg_match('#^recordings/[A-Za-z0-9._-]+\.(wav|mp3|ogg)$#', $path) === 1
            && ! str_contains($path, '..');
    }

    private function encryptRecordingAtRest(string $path): void
    {
        if (! $this->isSafeRecordingPath($path) || ! Storage::disk('local')->exists($path)) {
            return;
        }

        $raw = (string) Storage::disk('local')->get($path);
        if ($raw === '' || str_starts_with($raw, 'VRENC1')) {
            return;
        }

        Storage::disk('local')->put($path, app(RecordingCryptoService::class)->encrypt($raw));
    }

    public function dispositions(): JsonResponse
    {
        return response()->json([
            'dispositions' => CallDisposition::orderBy('id')->get(),
        ]);
    }

    public function queues(): JsonResponse
    {
        return response()->json([
            'queues' => CallQueue::with('branch:id,name')->orderBy('id')->get(),
        ]);
    }

    /**
     * Generate a tiny valid 1-second PCM WAV header + silence for local playback.
     */
    private function generateSilentWavBytes(): string
    {
        $sampleRate = 8000;
        $numSamples = 8000;
        $dataSize = $numSamples;
        $fileSize = 36 + $dataSize;

        $header = pack(
            'a4Va4a4VvvVVvva4V',
            'RIFF',
            $fileSize,
            'WAVE',
            'fmt ',
            16,
            1, // PCM
            1, // Mono
            $sampleRate,
            $sampleRate,
            1,
            8, // 8-bit
            'data',
            $dataSize
        );

        return $header.str_repeat(chr(128), $numSamples);
    }
}
