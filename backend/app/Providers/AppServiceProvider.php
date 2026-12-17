<?php

namespace App\Providers;

use App\Enums\RoleEnum;
use App\Events\CallEnded;
use App\Events\CallStarted;
use App\Jobs\MissedCallRecoveryJob;
use App\Jobs\PostCallAiQaJob;
use App\Models\Appointment;
use App\Models\Call;
use App\Models\Contact;
use App\Models\DoNotCall;
use App\Models\MessageLog;
use App\Models\Payment;
use App\Models\Task;
use App\Services\AI\Adapters\OpenAICompatibleAdapter;
use App\Services\AI\Contracts\AIAdapterInterface;
use App\Services\AI\IntentDetector;
use App\Services\Campaign\DNCChecker;
use App\Services\ModuleSettingsManager;
use App\Services\Telephony\Contracts\TelephonyAdapterInterface;
use App\Services\Telephony\TelephonyManager;
use App\Services\WebhookDispatcherService;
use App\Services\Workflows\WorkflowEngineService;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(TelephonyManager::class);

        $this->app->bind(TelephonyAdapterInterface::class, function ($app) {
            return $app->make(TelephonyManager::class)->adapter();
        });

        $this->app->bind(AIAdapterInterface::class, function ($app) {
            $aiSettings = [];
            try {
                $aiSettings = $app->make(ModuleSettingsManager::class)->get('ai');
            } catch (\Throwable) {
                $aiSettings = (array) config('voicereach.module_defaults.ai', []);
            }

            return new OpenAICompatibleAdapter($app->make(IntentDetector::class), $aiSettings);
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Super-admin bypass for Owner role
        Gate::before(function ($user, string $ability) {
            return $user->hasRole(RoleEnum::OWNER->value) ? true : null;
        });

        // Enterprise 7-Pillar Domain Gates
        $adminRoles = [RoleEnum::OWNER->value];
        $devRoles = [RoleEnum::OWNER->value, RoleEnum::DEVELOPER->value];
        $managerRoles = [RoleEnum::OWNER->value, RoleEnum::BRANCH_MANAGER->value];
        $reportRoles = [RoleEnum::OWNER->value, RoleEnum::BRANCH_MANAGER->value, RoleEnum::ACCOUNTANT->value, RoleEnum::MARKETING->value];
        $staffRoles = [
            RoleEnum::OWNER->value,
            RoleEnum::BRANCH_MANAGER->value,
            RoleEnum::RECEPTIONIST->value,
            RoleEnum::CALL_AGENT->value,
            RoleEnum::SALES_AGENT->value,
            RoleEnum::ACCOUNTANT->value,
            RoleEnum::MARKETING->value,
        ];

        Gate::define('manage-developer', fn ($user): bool => $user->hasAnyRole($devRoles));
        Gate::define('manage-voip-config', fn ($user): bool => $user->hasAnyRole($adminRoles));
        Gate::define('manage-roles', fn ($user): bool => $user->hasAnyRole($adminRoles));
        Gate::define('manage-ivr', fn ($user): bool => $user->hasAnyRole($managerRoles));
        Gate::define('manage-module-settings', fn ($user): bool => $user->hasAnyRole($managerRoles));
        Gate::define('view-module-settings', fn ($user): bool => $user->hasAnyRole($staffRoles));
        Gate::define('manage-messaging', fn ($user): bool => $user->hasAnyRole($staffRoles));
        Gate::define('view-reports', fn ($user): bool => $user->hasAnyRole($reportRoles));
        Gate::define('manage-treasury', fn ($user): bool => $user->hasAnyRole([RoleEnum::OWNER->value, RoleEnum::ACCOUNTANT->value]));
        Gate::define('manage-broadcasts', fn ($user): bool => $user->hasAnyRole($managerRoles));

        // Centralized Queue routing (Laravel 13)
        if (method_exists(Queue::getFacadeRoot(), 'route')) {
            Queue::route(ShouldBroadcast::class, queue: 'events');
        }

        // Rate Limiters
        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(120)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('auth', function (Request $request) {
            return Limit::perMinute(5)->by($request->ip());
        });

        RateLimiter::for('otp', function (Request $request) {
            return Limit::perMinute(3)->by($request->ip());
        });

        RateLimiter::for('webhook', function (Request $request) {
            return Limit::perMinute(300)->by($request->ip());
        });

        // Domain event -> Async Outgoing Webhook Dispatcher
        Event::listen(CallStarted::class, function (CallStarted $event): void {
            app(WebhookDispatcherService::class)->dispatchAsync('call.started', [
                'call_id' => $event->call->id,
                'voip_call_id' => $event->call->voip_call_id,
                'caller_number' => $event->call->caller_number,
                'callee_number' => $event->call->callee_number,
                'direction' => $event->call->direction?->value ?? $event->call->direction,
            ]);
        });

        Event::listen(CallEnded::class, function (CallEnded $event): void {
            $status = $event->call->status?->value ?? (string) $event->call->status;

            app(WebhookDispatcherService::class)->dispatchAsync('call.ended', [
                'call_id' => $event->call->id,
                'voip_call_id' => $event->call->voip_call_id,
                'duration_seconds' => $event->call->duration_seconds,
                'status' => $status,
            ]);

            if (in_array($status, ['missed', 'no_answer'], true)) {
                MissedCallRecoveryJob::dispatch($event->call->id);
            } else {
                PostCallAiQaJob::dispatch($event->call->id);
            }
        });

        Appointment::created(function (Appointment $appointment): void {
            app(WebhookDispatcherService::class)->dispatchAsync('appointment.created', [
                'appointment_id' => $appointment->id,
                'contact_id' => $appointment->contact_id,
                'staff_id' => $appointment->staff_id,
                'service_id' => $appointment->service_id,
                'starts_at' => $appointment->starts_at?->toIso8601String(),
                'status' => $appointment->status,
            ]);

            app(WorkflowEngineService::class)->fire('appointment.created', [
                'appointment_id' => $appointment->id,
                'contact_id' => $appointment->contact_id,
                'amount' => (float) $appointment->total_amount,
                'service_name' => $appointment->service?->name ?? 'نوبت',
            ]);
        });

        Appointment::updated(function (Appointment $appointment): void {
            if ($appointment->wasChanged('status') && in_array($appointment->status, ['completed', 'no_show'], true)) {
                app(WorkflowEngineService::class)->fire("appointment.{$appointment->status}", [
                    'appointment_id' => $appointment->id,
                    'contact_id' => $appointment->contact_id,
                    'amount' => (float) $appointment->total_amount,
                    'service_name' => $appointment->service?->name ?? 'نوبت',
                ]);
            }

            // Medical OS: Track repeated no-shows & auto-cancel scheduled reminders on cancellation
            if ($appointment->wasChanged('status') && $appointment->status === 'no_show' && $appointment->contact_id) {
                $contact = Contact::find($appointment->contact_id);
                if ($contact) {
                    $newCount = ((int) $contact->no_show_count) + 1;
                    $contact->update([
                        'no_show_count' => $newCount,
                        'booking_restricted_until' => $newCount >= 3 ? now()->addDays(14) : $contact->booking_restricted_until,
                    ]);
                }
            }

            if ($appointment->wasChanged('status') && $appointment->status === 'cancelled') {
                MessageLog::where('reference_type', 'appointment')
                    ->where('reference_id', $appointment->id)
                    ->where('status', 'scheduled')
                    ->update(['status' => 'cancelled']);
            }
        });

        // Medical OS: Auto-create high-priority follow-up Task on every Missed Inbound Call
        Call::saved(function (Call $call): void {
            $statusVal = $call->status instanceof \BackedEnum ? (string) $call->status->value : (string) $call->status;
            if ($statusVal === 'missed' && ! Task::where('call_id', $call->id)->exists()) {
                Task::create([
                    'branch_id' => $call->branch_id,
                    'title' => "پیگیری تماس از دست رفته: {$call->caller_number}",
                    'task_type' => 'follow_up',
                    'description' => 'تماس ورودی بی‌پاسخ ماند؛ لطفاً جهت ثبت نوبت یا پاسخگویی با بیمار تماس بگیرید.',
                    'status' => 'todo',
                    'priority' => 'high',
                    'due_at' => now()->addHours(2),
                    'assigned_to' => $call->user_id,
                    'contact_id' => $call->contact_id,
                    'call_id' => $call->id,
                ]);
            }
        });

        Contact::created(function (Contact $contact): void {
            app(WebhookDispatcherService::class)->dispatchAsync('contact.created', [
                'contact_id' => $contact->id,
                'full_name' => trim("{$contact->first_name} {$contact->last_name}"),
                'phone_primary' => $contact->phone_primary,
            ]);
        });

        Payment::created(function (Payment $payment): void {
            app(WebhookDispatcherService::class)->dispatchAsync('invoice.paid', [
                'payment_id' => $payment->id,
                'invoice_id' => $payment->invoice_id,
                'amount' => $payment->amount,
                'method' => $payment->method,
            ]);
        });

        // Keep DNC cache strictly consistent on manual CRUD changes
        DoNotCall::saved(fn (DoNotCall $dnc) => DNCChecker::forgetCache($dnc->phone_number));
        DoNotCall::deleted(fn (DoNotCall $dnc) => DNCChecker::forgetCache($dnc->phone_number));

        // Detect N+1 lazy loading in local/staging environments (Laravel 13 best practice)
        if ($this->app->environment('local', 'staging')) {
            Model::preventLazyLoading(true);
        }
    }
}
