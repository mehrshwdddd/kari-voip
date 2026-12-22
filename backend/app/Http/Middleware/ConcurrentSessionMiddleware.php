<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Models\UserSession;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

/**
 * Enforce maximum concurrent sessions per user.
 *
 * Configuration via VOICEREACH_MAX_SESSIONS_PER_USER env (default: 5).
 * When exceeded, the oldest sessions are revoked.
 */
final class ConcurrentSessionMiddleware
{
    private const DEFAULT_MAX_SESSIONS = 5;

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user) {
            // Touch the current session first so it is never evicted as the oldest.
            $bearer = (string) $request->bearerToken();
            $plainPart = explode('|', $bearer, 2)[1] ?? $bearer;
            if ($plainPart !== '') {
                UserSession::where('user_id', $user->id)
                    ->where('token_hash', hash('sha256', $plainPart))
                    ->whereNull('revoked_at')
                    ->update(['last_activity_at' => now()]);
            }

            $this->enforceLimit($user);
        }

        return $next($request);
    }

    public static function enforceLimit(User $user): void
    {
        $maxSessions = (int) config('voicereach.security.max_sessions_per_user', self::DEFAULT_MAX_SESSIONS);

        if ($maxSessions <= 0) {
            return;
        }

        $activeSessions = UserSession::query()
            ->where('user_id', $user->id)
            ->whereNull('revoked_at')
            ->where('expires_at', '>', now())
            ->orderByDesc('last_activity_at')
            ->orderByDesc('id')
            ->get();

        if ($activeSessions->count() <= $maxSessions) {
            return;
        }

        // Revoke oldest sessions beyond the limit
        $toRevoke = $activeSessions->slice($maxSessions);

        $revokedHashes = [];
        foreach ($toRevoke as $session) {
            $session->update([
                'revoked_at' => now(),
                'expires_at' => now(),
            ]);
            $revokedHashes[] = $session->token_hash;
        }

        // Actually invalidate the corresponding Sanctum tokens, not just session rows.
        if ($revokedHashes !== []) {
            PersonalAccessToken::whereIn('token', $revokedHashes)->delete();
        }

        // Notify frontend about session eviction
        Cache::put("voicereach:session_warning:{$user->id}", true, now()->addMinutes(5));
    }
}
