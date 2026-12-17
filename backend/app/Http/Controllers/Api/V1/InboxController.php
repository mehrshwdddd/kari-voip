<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Contact;
use App\Models\Conversation;
use App\Services\Messaging\InboxService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

final class InboxController extends Controller
{
    public function __construct(
        private readonly InboxService $inbox
    ) {}

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('manage-messaging');

        $query = Conversation::with(['contact:id,first_name,last_name,phone_primary', 'branch:id,name'])
            ->withCount('messages');

        $user = $request->user();
        if ($user?->branch_id) {
            $query->where('branch_id', $user->branch_id);
        }

        if ($request->filled('channel')) {
            $query->where('channel', $request->string('channel'));
        }
        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }
        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search): void {
                $q->where('subject', 'like', "%{$search}%")
                    ->orWhere('external_id', 'like', "%{$search}%")
                    ->orWhereHas('contact', function ($contactQuery) use ($search): void {
                        $contactQuery->where('first_name', 'like', "%{$search}%")
                            ->orWhere('last_name', 'like', "%{$search}%")
                            ->orWhere('phone_primary', 'like', "%{$search}%");
                    });
            });
        }

        $conversations = $query->orderByDesc('last_message_at')->orderByDesc('id')
            ->paginate($request->integer('per_page', 25));

        return response()->json($conversations);
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('manage-messaging');

        $validated = $request->validate([
            'channel' => ['required', 'string', 'in:sms,bale,eitaa,web_chat'],
            'contact_id' => ['nullable', 'exists:contacts,id'],
            'branch_id' => ['nullable', 'exists:branches,id'],
            'external_id' => ['nullable', 'string', 'max:120'],
            'subject' => ['nullable', 'string', 'max:200'],
        ]);

        $user = $request->user();
        if ($user?->branch_id) {
            if (! empty($validated['branch_id']) && (int) $validated['branch_id'] !== (int) $user->branch_id) {
                abort(403, 'ایجاد گفت‌وگو برای شعبه دیگری مجاز نیست.');
            }

            if (! empty($validated['contact_id'])) {
                $contact = Contact::find($validated['contact_id']);
                if ($contact?->branch_id && (int) $contact->branch_id !== (int) $user->branch_id) {
                    abort(403, 'این مخاطب به شعبه دیگری تعلق دارد.');
                }
            }

            $validated['branch_id'] = $user->branch_id;
        }

        $conversation = $this->inbox->findOrCreateConversation($validated);

        return response()->json([
            'success' => true,
            'message' => 'گفت‌وگو ایجاد شد.',
            'conversation' => $conversation->load('contact:id,first_name,last_name,phone_primary'),
        ], 201);
    }

    public function show(Request $request, Conversation $conversation): JsonResponse
    {
        $this->authorizeConversation($request, $conversation);

        if ($conversation->unread_count > 0) {
            $conversation->update(['unread_count' => 0]);
        }

        return response()->json([
            'conversation' => $conversation->load([
                'contact:id,first_name,last_name,phone_primary',
                'branch:id,name',
                'messages.user:id,name',
                'messages.contact:id,first_name,last_name',
            ]),
        ]);
    }

    public function reply(Request $request, Conversation $conversation): JsonResponse
    {
        $this->authorizeConversation($request, $conversation);

        $validated = $request->validate([
            'body' => ['required', 'string', 'max:4000'],
        ]);

        $message = $this->inbox->sendReply($conversation, $validated['body'], $request->user());

        return response()->json([
            'success' => true,
            'message' => 'پیام ارسال شد.',
            'data' => $message->load('user:id,name'),
            'conversation' => $conversation->fresh(),
        ], 201);
    }

    public function close(Request $request, Conversation $conversation): JsonResponse
    {
        $this->authorizeConversation($request, $conversation);

        $conversation->update(['status' => 'closed', 'unread_count' => 0]);

        return response()->json([
            'success' => true,
            'message' => 'گفت‌وگو بسته شد.',
            'conversation' => $conversation,
        ]);
    }

    private function authorizeConversation(Request $request, Conversation $conversation): void
    {
        Gate::authorize('manage-messaging');

        $branchId = $request->user()?->branch_id;
        if ($branchId && (int) $conversation->branch_id !== (int) $branchId) {
            abort(403, 'دسترسی به گفت‌وگوی شعبه دیگر مجاز نیست.');
        }
    }

    public function webhook(Request $request, string $channel): JsonResponse
    {
        $secret = config('services.inbox.webhook_secret');
        if (! is_string($secret) || $secret === '') {
            return response()->json(['message' => 'Inbox webhook secret is not configured.'], 503);
        }

        $provided = (string) $request->header('X-Inbox-Secret', '');
        if (! hash_equals($secret, $provided)) {
            return response()->json(['message' => 'Invalid inbox webhook secret.'], 401);
        }

        $validated = $request->validate([
            'external_id' => ['required', 'string', 'max:120'],
            'body' => ['required', 'string', 'max:10000'],
            'contact_id' => ['nullable', 'exists:contacts,id'],
            'subject' => ['nullable', 'string', 'max:200'],
        ]);

        $result = $this->inbox->receiveInbound($channel, $validated);

        return response()->json([
            'success' => true,
            'conversation_id' => $result['conversation']->id,
            'message_id' => $result['message']->id,
        ], 201);
    }
}
