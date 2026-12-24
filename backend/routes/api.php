<?php

use App\Http\Controllers\Api\V1\AppointmentController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\AutomationWorkflowController;
use App\Http\Controllers\Api\V1\BookingV4Controller;
use App\Http\Controllers\Api\V1\BranchController;
use App\Http\Controllers\Api\V1\CallController;
use App\Http\Controllers\Api\V1\CallQaController;
use App\Http\Controllers\Api\V1\CampaignController;
use App\Http\Controllers\Api\V1\ClinicalResourceController;
use App\Http\Controllers\Api\V1\ClinicalVisitController;
use App\Http\Controllers\Api\V1\CompanyController;
use App\Http\Controllers\Api\V1\ContactController;
use App\Http\Controllers\Api\V1\ContactFileController;
use App\Http\Controllers\Api\V1\CreditNoteController;
use App\Http\Controllers\Api\V1\DeveloperController;
use App\Http\Controllers\Api\V1\DncController;
use App\Http\Controllers\Api\V1\FacilityProfileController;
use App\Http\Controllers\Api\V1\FeedbackController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\InboxController;
use App\Http\Controllers\Api\V1\InsuranceController;
use App\Http\Controllers\Api\V1\InvoiceController;
use App\Http\Controllers\Api\V1\IvrFlowController;
use App\Http\Controllers\Api\V1\LeadController;
use App\Http\Controllers\Api\V1\LedgerController;
use App\Http\Controllers\Api\V1\LoyaltyController;
use App\Http\Controllers\Api\V1\MedicalIntelligenceController;
use App\Http\Controllers\Api\V1\MessagingController;
use App\Http\Controllers\Api\V1\ModuleSettingsController;
use App\Http\Controllers\Api\V1\NotificationController;
use App\Http\Controllers\Api\V1\NotificationV4Controller;
use App\Http\Controllers\Api\V1\ObservabilityController;
use App\Http\Controllers\Api\V1\PaymentGatewayController;
use App\Http\Controllers\Api\V1\PlanUsageController;
use App\Http\Controllers\Api\V1\PortalController;
use App\Http\Controllers\Api\V1\ReceptionQueueController;
use App\Http\Controllers\Api\V1\ReportController;
use App\Http\Controllers\Api\V1\RoleController;
use App\Http\Controllers\Api\V1\SetupController;
use App\Http\Controllers\Api\V1\SmsV4Controller;
use App\Http\Controllers\Api\V1\StatefulWorkflowController;
use App\Http\Controllers\Api\V1\StatusBuilderController;
use App\Http\Controllers\Api\V1\TaskController;
use App\Http\Controllers\Api\V1\TreasurySettingsController;
use App\Http\Controllers\Api\V1\TreatmentPlanController;
use App\Http\Controllers\Api\V1\UserController;
use App\Http\Controllers\Api\V1\UserProfileController;
use App\Http\Controllers\Api\V1\VoipConfigController;
use App\Http\Controllers\Api\V1\VoipWebhookController;
use App\Http\Middleware\AccountLockoutMiddleware;
use App\Http\Middleware\ConcurrentSessionMiddleware;
use App\Services\ModuleSettingsManager;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes - VoiceReach OS (v1)
|--------------------------------------------------------------------------
| All routes prefixed with /api/v1/ via bootstrap/app.php
*/

// Public Authentication Routes (Rate limited + Account Lockout)
Route::prefix('auth')->group(function () {
    Route::post('login', [AuthController::class, 'login'])
        ->middleware('throttle:auth', AccountLockoutMiddleware::class);
    Route::post('login/otp/request', [AuthController::class, 'requestOtp'])
        ->middleware('throttle:otp', AccountLockoutMiddleware::class);
    Route::post('login/otp/verify', [AuthController::class, 'verifyOtp'])
        ->middleware('throttle:auth', AccountLockoutMiddleware::class);
    Route::post('2fa/verify', [AuthController::class, 'verify2fa'])
        ->middleware('throttle:auth');
});

// System Setup & Installation Wizard (Unauthenticated)
Route::prefix('setup')->group(function () {
    Route::get('status', [SetupController::class, 'status']);
    Route::post('install', [SetupController::class, 'install'])->middleware('throttle:auth');
});

// VoIP Webhook (HMAC-SHA256 + Timestamp + Idempotency protected)
Route::post('calls/webhook', [VoipWebhookController::class, 'handle'])->middleware('throttle:webhook');

// Cryptographically Signed Call Recording Stream
Route::get('calls/{call}/recording/stream', [CallController::class, 'streamRecording'])
    ->name('api.v1.calls.recording.stream');

// Iranian Payment Gateway Callback / Verification Webhook
Route::match(['GET', 'POST'], 'payments/gateway/{gateway}/callback', [PaymentGatewayController::class, 'callback'])
    ->middleware('throttle:webhook');

// Public operational health probe
Route::get('health', [HealthController::class, 'show']);

// Public NPS feedback page API
Route::prefix('feedback')->group(function () {
    Route::get('{token}', [FeedbackController::class, 'show']);
    Route::post('{token}', [FeedbackController::class, 'submit'])->middleware('throttle:api');
});

// Multi-channel inbox inbound webhook (SMS/Bale/Eitaa/Web chat)
Route::post('inbox/webhook/{channel}', [InboxController::class, 'webhook'])->middleware('throttle:webhook');

// Public White-Label Branding Config (Landing / Login / Portal)
Route::get('whitelabel/public', function (ModuleSettingsManager $settings) {
    return response()->json(['data' => $settings->get('whitelabel')]);
});

// Customer Self-Service Portal (Isolated OTP + Portal Token)
Route::prefix('portal')->group(function () {
    Route::post('otp/request', [PortalController::class, 'requestOtp'])->middleware('throttle:otp');
    Route::post('otp/verify', [PortalController::class, 'verifyOtp'])->middleware('throttle:auth');
    Route::get('overview', [PortalController::class, 'overview'])->middleware('throttle:api');
    Route::post('callback', [PortalController::class, 'requestCallback'])->middleware('throttle:api');
    Route::get('invoices', [PortalController::class, 'invoices'])->middleware('throttle:api');
    Route::get('appointments', [PortalController::class, 'appointments'])->middleware('throttle:api');
    Route::post('intake', [PortalController::class, 'submitIntake'])->middleware('throttle:api');
});

// Authenticated Routes
Route::middleware(['auth:sanctum', 'throttle:api', 'audit', ConcurrentSessionMiddleware::class])->group(function () {
    // Auth profile & session
    Route::prefix('auth')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::put('profile', [AuthController::class, 'updateProfile']);
        Route::post('2fa/enable', [AuthController::class, 'enable2fa']);
        Route::post('2fa/confirm', [AuthController::class, 'confirm2fa']);
        Route::post('logout', [AuthController::class, 'logout']);
        Route::post('logout-all', [AuthController::class, 'logoutAll']);
    });

    // Private channel authorization for Reverb/Pusher WebSocket clients
    Route::post('broadcasting/auth', function (Request $request) {
        return Broadcast::auth($request);
    });

    // Company Profile
    Route::get('company', [CompanyController::class, 'show']);
    Route::put('company', [CompanyController::class, 'update']);

    // Branches
    Route::apiResource('branches', BranchController::class);

    // Users & Roles
    Route::post('users/{user}/reset-password', [UserController::class, 'resetPassword']);
    Route::apiResource('users', UserController::class);

    Route::middleware('can:manage-roles')->group(function () {
        Route::get('roles', [RoleController::class, 'roles']);
        Route::post('roles', [RoleController::class, 'store']);
        Route::put('roles/{role}', [RoleController::class, 'update']);
        Route::delete('roles/{role}', [RoleController::class, 'destroy']);
        Route::get('permissions', [RoleController::class, 'permissions']);
    });

    // Tasks & Follow-ups (Enterprise v3.0)
    Route::apiResource('tasks', TaskController::class)->except(['show']);

    // Sales Lead Pipeline (stages, kanban, activities, conversion to contact)
    Route::get('leads/stages', [LeadController::class, 'stages']);
    Route::get('leads/pipeline', [LeadController::class, 'pipeline']);
    Route::post('leads/{lead}/stage', [LeadController::class, 'moveStage']);
    Route::post('leads/{lead}/activities', [LeadController::class, 'addActivity']);
    Route::post('leads/{lead}/convert', [LeadController::class, 'convert']);
    Route::apiResource('leads', LeadController::class);

    // Real-Time In-App Notification Center (Enterprise v3.0 & v4.0 Multi-Channel)
    Route::prefix('notifications')->group(function () {
        Route::get('/', [NotificationController::class, 'index']);
        Route::get('unread-count', [NotificationController::class, 'unreadCount']);
        Route::get('preferences', [NotificationV4Controller::class, 'getPreferences']);
        Route::put('preferences', [NotificationV4Controller::class, 'savePreferences']);
        Route::get('broadcasts', [NotificationV4Controller::class, 'broadcasts']);
        Route::post('broadcasts', [NotificationV4Controller::class, 'sendBroadcast']);
        Route::post('{notification}/read', [NotificationController::class, 'markAsRead']);
        Route::post('read-all', [NotificationController::class, 'markAllRead']);
        Route::delete('{notification}', [NotificationController::class, 'destroy']);
    });

    // Dynamic StatusBuilder & Commercial Treasury Settings (Enterprise v4.0)
    Route::prefix('custom-statuses')->group(function () {
        Route::get('/', [StatusBuilderController::class, 'index']);
        Route::post('/', [StatusBuilderController::class, 'store']);
        Route::post('reorder', [StatusBuilderController::class, 'reorder']);
        Route::put('{customStatus}', [StatusBuilderController::class, 'update']);
        Route::delete('{customStatus}', [StatusBuilderController::class, 'destroy']);
    });

    Route::prefix('treasury')->group(function () {
        Route::get('/', [TreasurySettingsController::class, 'index']);
        Route::post('bank-accounts', [TreasurySettingsController::class, 'storeBankAccount']);
        Route::delete('bank-accounts/{bankAccount}', [TreasurySettingsController::class, 'destroyBankAccount']);
        Route::post('pos-terminals', [TreasurySettingsController::class, 'storePosTerminal']);
        Route::delete('pos-terminals/{posTerminal}', [TreasurySettingsController::class, 'destroyPosTerminal']);
        Route::post('preview-invoice-number', [TreasurySettingsController::class, 'previewInvoiceNumber']);
    });

    // BookingEngine v4 (4-Layer Slots, Atomic SlotHold, Waitlist, Packages, Check-in/out & Proforma/Installments)
    Route::prefix('booking-v4')->group(function () {
        Route::get('slots', [BookingV4Controller::class, 'slots']);
        Route::get('policy', [BookingV4Controller::class, 'policy']);
        Route::post('holds', [BookingV4Controller::class, 'createHold']);
        Route::post('confirm-hold', [ReceptionQueueController::class, 'confirmFromHold']);
        Route::get('waitlists', [BookingV4Controller::class, 'waitlists']);
        Route::post('waitlists', [BookingV4Controller::class, 'storeWaitlist']);
        Route::put('waitlists/{waitlist}', [BookingV4Controller::class, 'updateWaitlist']);
        Route::get('categories', [BookingV4Controller::class, 'categories']);
        Route::post('categories', [BookingV4Controller::class, 'storeCategory']);
        Route::get('packages', [BookingV4Controller::class, 'packages']);
        Route::post('packages', [BookingV4Controller::class, 'storePackage']);
    });

    // VoiceReach Medical OS: Facility Profiles, Light EMR, Clinical Resources, Live Reception Queue & 8 KPIs
    Route::get('facility/profile', [FacilityProfileController::class, 'show']);
    Route::put('facility/profile', [FacilityProfileController::class, 'update']);

    Route::prefix('patients/{contact}')->group(function () {
        Route::get('clinical-visits', [ClinicalVisitController::class, 'index']);
        Route::post('clinical-visits', [ClinicalVisitController::class, 'store']);
        Route::get('access-logs', [ClinicalVisitController::class, 'accessLogs']);
    });
    Route::put('clinical-visits/{clinicalVisit}', [ClinicalVisitController::class, 'update']);

    Route::prefix('clinical-resources')->group(function () {
        Route::get('/', [ClinicalResourceController::class, 'index']);
        Route::post('/', [ClinicalResourceController::class, 'store']);
        Route::put('{clinicalResource}/status', [ClinicalResourceController::class, 'updateStatus']);
        Route::delete('{clinicalResource}', [ClinicalResourceController::class, 'destroy']);
    });

    Route::prefix('reception-queue')->group(function () {
        Route::get('/', [ReceptionQueueController::class, 'index']);
        Route::post('{appointment}/transition', [ReceptionQueueController::class, 'transition']);
    });

    Route::prefix('medical')->group(function () {
        Route::get('kpis', [MedicalIntelligenceController::class, 'kpis']);
        Route::post('ai/safety-check', [MedicalIntelligenceController::class, 'aiSafetyCheck']);
        Route::post('messengers/send', [MedicalIntelligenceController::class, 'sendDomesticMessenger']);
    });
    Route::post('appointments/{appointment}/check-in', [BookingV4Controller::class, 'checkIn']);
    Route::post('appointments/{appointment}/check-out', [BookingV4Controller::class, 'checkOut']);
    Route::post('invoices/{invoice}/convert-proforma', [BookingV4Controller::class, 'convertProforma']);
    Route::get('invoices/{invoice}/installments', [BookingV4Controller::class, 'listInstallments']);
    Route::post('invoices/{invoice}/installments', [BookingV4Controller::class, 'generateInstallments']);

    // Stateful Visual Graph Workflow Engine (Enterprise v4.0 BPMS)
    Route::prefix('stateful-workflows')->group(function () {
        Route::get('instances', [StatefulWorkflowController::class, 'instances']);
        Route::post('instances/{instance}/advance', [StatefulWorkflowController::class, 'advanceInstance']);
        Route::post('instances/{instance}/go-back', [StatefulWorkflowController::class, 'goBackInstance']);
        Route::get('{workflow}/graph', [StatefulWorkflowController::class, 'getGraph']);
        Route::put('{workflow}/graph', [StatefulWorkflowController::class, 'saveGraph']);
        Route::post('{workflow}/start', [StatefulWorkflowController::class, 'startInstance']);
    });

    // Event-Driven Workflow Automation Engine (Enterprise v3.0)
    Route::prefix('automation-workflows')->group(function () {
        Route::get('/', [AutomationWorkflowController::class, 'index']);
        Route::post('/', [AutomationWorkflowController::class, 'store']);
        Route::put('{workflow}', [AutomationWorkflowController::class, 'update']);
        Route::post('{workflow}/toggle', [AutomationWorkflowController::class, 'toggle']);
        Route::post('{workflow}/test', [AutomationWorkflowController::class, 'test']);
        Route::delete('{workflow}', [AutomationWorkflowController::class, 'destroy']);
    });

    // Contacts CRM & Wallet
    Route::get('tags', [ContactController::class, 'tags']);
    Route::post('tags', [ContactController::class, 'storeTag']);
    Route::get('contacts/{contact}/timeline', [ContactController::class, 'timeline']);
    Route::get('contacts/{contact}/duplicates', [ContactController::class, 'duplicates']);
    Route::post('contacts/{contact}/merge', [ContactController::class, 'merge']);
    Route::post('contacts/{contact}/notes', [ContactController::class, 'addNote']);
    Route::post('contacts/{contact}/wallet/topup', [InvoiceController::class, 'topupWallet']);
    Route::get('contacts/{contact}/files', [ContactFileController::class, 'index']);
    Route::get('contacts/{contact}/loyalty', [LoyaltyController::class, 'history']);
    Route::post('contacts/{contact}/loyalty/earn', [LoyaltyController::class, 'earn']);
    Route::post('contacts/{contact}/loyalty/redeem', [LoyaltyController::class, 'redeem']);
    Route::post('contacts/{contact}/insurance', [InsuranceController::class, 'attachToContact']);
    Route::get('contacts/{contact}/treatment-plans', [TreatmentPlanController::class, 'index']);
    Route::post('contacts/{contact}/treatment-plans', [TreatmentPlanController::class, 'store']);
    Route::put('treatment-plan-items/{item}', [TreatmentPlanController::class, 'updateItem']);
    Route::apiResource('insurances', InsuranceController::class)->except(['show']);
    Route::post('invoices/{invoice}/apply-insurance', [InsuranceController::class, 'applyToInvoice']);
    Route::post('contacts/{contact}/files', [ContactFileController::class, 'store']);
    Route::get('contacts/{contact}/files/{file}/download', [ContactFileController::class, 'download']);
    Route::delete('contacts/{contact}/files/{file}', [ContactFileController::class, 'destroy']);
    Route::apiResource('contacts', ContactController::class);

    // Telephony Core & Receptionist Workspace
    Route::prefix('calls')->group(function () {
        Route::get('active', [CallController::class, 'active']);
        Route::get('dispositions/list', [CallController::class, 'dispositions']);
        Route::get('queues/list', [CallController::class, 'queues']);
        Route::post('click-to-call', [CallController::class, 'clickToCall']);
        Route::post('simulate-inbound', [CallController::class, 'simulateInbound']);

        Route::get('/', [CallController::class, 'index']);
        Route::get('{call}', [CallController::class, 'show']);
        Route::post('{call}/answer', [CallController::class, 'answer']);
        Route::post('{call}/reject', [CallController::class, 'reject']);
        Route::post('{call}/end', [CallController::class, 'end']);
        Route::post('{call}/hold', [CallController::class, 'hold']);
        Route::post('{call}/mute', [CallController::class, 'mute']);
        Route::post('{call}/transfer', [CallController::class, 'transfer']);
        Route::post('{call}/monitor', [CallController::class, 'monitor']);
        Route::post('{call}/recording/start', [CallController::class, 'startRecording']);
        Route::post('{call}/recording/stop', [CallController::class, 'stopRecording']);
        Route::post('{call}/disposition', [CallController::class, 'disposition']);
        Route::post('{call}/note', [CallController::class, 'addNote']);
        Route::get('{call}/qa', [CallQaController::class, 'index']);
        Route::post('{call}/qa', [CallQaController::class, 'store']);
        Route::get('{call}/recording', [CallController::class, 'recordingUrl']);
    });

    // VoIP Connection Wizard & Config (Gate protected)
    Route::prefix('voip')->middleware('can:manage-voip-config')->group(function () {
        Route::get('config', [VoipConfigController::class, 'show']);
        Route::put('config', [VoipConfigController::class, 'update']);
        Route::post('test-connection', [VoipConfigController::class, 'testConnection']);
    });

    // Outbound Voice Campaigns & DNC (Phase 3)
    Route::post('contact-lists', [CampaignController::class, 'importContactList']);
    Route::get('dnc', [DncController::class, 'index']);
    Route::post('dnc', [DncController::class, 'store']);
    Route::delete('dnc/{dnc}', [DncController::class, 'destroy']);

    Route::prefix('campaigns')->group(function () {
        Route::post('{campaign}/start', [CampaignController::class, 'start']);
        Route::post('{campaign}/pause', [CampaignController::class, 'pause']);
        Route::post('{campaign}/resume', [CampaignController::class, 'resume']);
        Route::post('{campaign}/cancel', [CampaignController::class, 'cancel']);
        Route::post('{campaign}/test-call', [CampaignController::class, 'testCall']);
        Route::get('{campaign}/contacts', [CampaignController::class, 'contacts']);
        Route::get('{campaign}/logs', [CampaignController::class, 'logs']);
        Route::get('{campaign}/report', [CampaignController::class, 'report']);
        Route::get('{campaign}/export', [CampaignController::class, 'export']);
    });
    Route::apiResource('campaigns', CampaignController::class);

    // Appointments, Services & Staff (Phase 4)
    Route::get('appointments/availability', [AppointmentController::class, 'availability']);
    Route::post('appointments/{appointment}/confirm', [AppointmentController::class, 'confirm']);
    Route::post('appointments/{appointment}/complete', [AppointmentController::class, 'complete']);
    Route::post('appointments/{appointment}/no-show', [AppointmentController::class, 'noShow']);
    Route::apiResource('appointments', AppointmentController::class)->middleware('idempotent');

    Route::get('services', [AppointmentController::class, 'services']);
    Route::post('services', [AppointmentController::class, 'storeService']);
    Route::get('staff', [AppointmentController::class, 'staff']);
    Route::post('staff', [AppointmentController::class, 'storeStaff']);
    Route::get('staff/{staff}/schedule', [AppointmentController::class, 'staffSchedule']);
    Route::put('staff/{staff}/schedule', [AppointmentController::class, 'updateStaffSchedule']);

    // Billing, Invoices, Payments & Accounting Logs (Phase 4)
    Route::post('invoices/{invoice}/send', [InvoiceController::class, 'send']);
    Route::post('invoices/{invoice}/payment', [InvoiceController::class, 'recordPayment'])->middleware('idempotent');
    Route::get('invoices/{invoice}/pdf', [InvoiceController::class, 'pdf']);
    Route::get('invoices/{invoice}/receipt', [InvoiceController::class, 'receipt']);
    Route::post('invoices/{invoice}/payment-link', [InvoiceController::class, 'paymentLink']);
    Route::get('invoices/{invoice}/credit-notes', [CreditNoteController::class, 'index']);
    Route::post('invoices/{invoice}/credit-notes', [CreditNoteController::class, 'store']);
    Route::get('credit-notes', [CreditNoteController::class, 'index']);
    Route::apiResource('invoices', InvoiceController::class)->middleware('idempotent');

    Route::get('payments', [InvoiceController::class, 'payments']);
    Route::get('accounting-logs', [InvoiceController::class, 'accountingLogs']);

    // Double-entry general ledger (accounts, journal entries, reversal, trial balance)
    Route::prefix('accounting')->group(function () {
        Route::get('accounts', [LedgerController::class, 'accounts']);
        Route::get('trial-balance', [LedgerController::class, 'trialBalance']);
        Route::get('journal-entries', [LedgerController::class, 'entries']);
        Route::post('journal-entries', [LedgerController::class, 'store']);
        Route::post('journal-entries/{entry}/reverse', [LedgerController::class, 'reverse']);
    });

    // Multi-channel unified inbox (SMS / Bale / Eitaa / Web chat)
    Route::prefix('inbox')->group(function () {
        Route::get('conversations', [InboxController::class, 'index']);
        Route::post('conversations', [InboxController::class, 'store']);
        Route::get('conversations/{conversation}', [InboxController::class, 'show']);
        Route::post('conversations/{conversation}/messages', [InboxController::class, 'reply']);
        Route::post('conversations/{conversation}/close', [InboxController::class, 'close']);
    });

    Route::get('feedback-summary', [FeedbackController::class, 'summary'])->middleware('can:view-reports');

    // SMS & Messaging Automation (Phase 4 - Gate protected)
    Route::prefix('messages')->middleware('can:manage-messaging')->group(function () {
        Route::get('templates', [MessagingController::class, 'templates']);
        Route::post('templates', [MessagingController::class, 'storeTemplate']);
        Route::put('templates/{template}', [MessagingController::class, 'updateTemplate']);
        Route::delete('templates/{template}', [MessagingController::class, 'destroyTemplate']);
        Route::post('send', [MessagingController::class, 'send']);
        Route::post('send-pattern', [SmsV4Controller::class, 'sendPattern']);
        Route::get('balance', [SmsV4Controller::class, 'balance']);
        Route::get('scheduled', [SmsV4Controller::class, 'scheduledQueue']);
        Route::post('scheduled/{messageLog}/cancel', [SmsV4Controller::class, 'cancelScheduled']);
        Route::get('logs', [MessagingController::class, 'logs']);
        Route::get('providers', [MessagingController::class, 'providers']);
    });

    // Smart AI Receptionist & Visual Flow Builder (Phase 5)
    Route::prefix('ivr')->group(function () {
        Route::get('flows', [IvrFlowController::class, 'index']);
        Route::post('flows', [IvrFlowController::class, 'store']);
        Route::get('flows/{flow}', [IvrFlowController::class, 'show']);
        Route::put('flows/{flow}', [IvrFlowController::class, 'update']);
        Route::delete('flows/{flow}', [IvrFlowController::class, 'destroy']);
        Route::post('flows/{flow}/publish', [IvrFlowController::class, 'publish']);
        Route::put('reception-mode', [IvrFlowController::class, 'updateReceptionMode']);
        Route::post('simulate', [IvrFlowController::class, 'simulate']);
    });

    Route::get('campaign-workflows', [IvrFlowController::class, 'campaignWorkflows']);
    Route::post('campaign-workflows', [IvrFlowController::class, 'storeCampaignWorkflow']);
    Route::put('campaign-workflows/{workflow}', [IvrFlowController::class, 'updateCampaignWorkflow']);

    // Reports & Executive Analytics (Phase 5 - Gate protected)
    Route::prefix('reports')->middleware('can:view-reports')->group(function () {
        Route::get('dashboard', [ReportController::class, 'dashboard']);
        Route::get('calls', [ReportController::class, 'calls']);
        Route::get('campaigns', [ReportController::class, 'campaigns']);
        Route::get('appointments', [ReportController::class, 'appointments']);
        Route::get('revenue', [ReportController::class, 'revenue']);
        Route::get('users', [ReportController::class, 'users']);
        Route::get('export', [ReportController::class, 'export']);
    });

    // User Profile, Presence & Active Sessions (Enterprise v2.0)
    Route::prefix('profile')->group(function () {
        Route::get('/', [UserProfileController::class, 'show']);
        Route::put('/', [UserProfileController::class, 'update']);
        Route::put('password', [UserProfileController::class, 'updatePassword']);
        Route::put('presence', [UserProfileController::class, 'updatePresence']);
        Route::get('sessions', [UserProfileController::class, 'sessions']);
        Route::delete('sessions/{tokenId}', [UserProfileController::class, 'revokeSession']);
    });

    Route::get('plan/usage', [PlanUsageController::class, 'show']);

    // Per-Module Dynamic Settings Engine (Enterprise v2.0)
    Route::prefix('module-settings')->group(function () {
        Route::get('/', [ModuleSettingsController::class, 'index']);
        Route::get('{module}', [ModuleSettingsController::class, 'show']);
        Route::put('{module}', [ModuleSettingsController::class, 'update']);
    });

    // Developer, Webhooks, API Tokens & Audit Logs (Phase 6 - Gate protected)
    Route::prefix('developer')->middleware('can:manage-developer')->group(function () {
        Route::get('tokens', [DeveloperController::class, 'tokens']);
        Route::post('tokens', [DeveloperController::class, 'createToken']);
        Route::delete('tokens/{id}', [DeveloperController::class, 'revokeToken']);

        Route::get('webhooks', [DeveloperController::class, 'webhooks']);
        Route::post('webhooks', [DeveloperController::class, 'storeWebhook']);
        Route::get('webhooks/{webhook}', [DeveloperController::class, 'showWebhook']);
        Route::put('webhooks/{webhook}', [DeveloperController::class, 'updateWebhook']);
        Route::delete('webhooks/{webhook}', [DeveloperController::class, 'destroyWebhook']);
        Route::post('webhooks/{webhook}/test', [DeveloperController::class, 'testWebhook']);
        Route::get('webhooks/{webhook}/deliveries', [DeveloperController::class, 'webhookDeliveries']);

        Route::get('audit-logs', [DeveloperController::class, 'auditLogs']);
        Route::get('system-status', [DeveloperController::class, 'systemStatus']);
        Route::get('metrics', [ObservabilityController::class, 'metrics']);
    });
});
