# Graph Report - kari-voip  (2026-12-23)

## Corpus Check
- 455 files · ~193,256 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 41 file(s) not represented in the graph (top: (none) 22, .woff2 5, .css 3)

## Summary
- 2949 nodes · 7356 edges · 200 communities (99 shown, 101 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 176 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4ebc95a8`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- types/index.ts
- Appointments & Audit Models
- App\Models\User
- Button
- LedgerService.php
- Illuminate\Database\Eloquent\Relations\BelongsTo
- App\Models\Appointment
- App\Models\Invoice
- mysql
- api.php
- IvrFlowController
- Branch
- Illuminate\Database\Eloquent\SoftDeletes
- Call
- ContactController.php
- Conversation
- react
- AuthController.php
- with
- Commercial Database Migrations
- frontend/package.json
- CampaignOutcomeEnum
- AI Receptionist & SMS Adapters
- Backend Build & Tooling
- TypeScript Compiler Config
- Lead
- App\Models\Payment
- react
- Phase3CreditNoteTest
- Illuminate\Http\Request
- App.tsx
- Illuminate\Database\Schema\Blueprint
- tsconfig.node.json Module
- StatefulWorkflowEngineService
- AppServiceProvider Module
- Controller
- AsteriskAdapter
- Illuminate\Support\Facades\Schema
- CampaignCallJob.php
- .hasExplicitAllScope
- SmsManager
- tsconfig.json Module
- SettingsPage.tsx
- Call
- AutomationWorkflowController
- Illuminate\Database\Eloquent\Relations\HasMany
- 0001_01_01_000000_create_users_table Module
- Commercial2026ReadinessTest
- CallStatusEnum
- console.php
- InitialSystemSeeder.php
- 2026_11_18_000100_create_telephony_tables Module
- ReportsAnalyticsTest.php
- composer.json Module
- scripts Module
- 2026_11_15_070100_create_contacts_tables Module
- 2026_11_19_000100_create_campaigns_tables Module
- Illuminate\Http\JsonResponse
- Appointment
- require Module
- require-dev Module
- 2026_11_15_065804_create_permission_tables Module
- VoiceReach REST API v1 Reference Module
- Contact
- Call
- pestphp/pest-plugin Module
- Illuminate\Console\Command
- dependencies
- Call.php
- NoteTypeEnum Module
- .handle
- Phase3LeadPipelineTest
- .oxlintrc.json Module
- environment
- LedgerPage.tsx
- backend/README.md
- 2026_11_28_000400_add_enterprise_composite_indexes.php
- BookingV4Controller.php
- autoload Module
- PatientEngagementService
- Illuminate\Foundation\Testing\RefreshDatabase
- IVRFlowEngine
- server.mjs
- CallController.php
- ReportController.php
- Unit/ExampleTest Module
- autoload-dev Module
- extra Module
- x-backend-env
- SmsComplianceGuard
- App\Services\ModuleSettingsManager
- Symfony\Component\HttpFoundation\Response
- @xyflow/react
- Illuminate\Support\Str
- Enterprise2026UpgradesTest
- App\Http\Controllers\Controller
- scripts
- Phase0SecurityTest
- Phase0HardeningTest
- Laravel Application
- services
- Phase3LedgerTest.php
- mysql
- Laravel Application
- RoleEnum
- vite.config.ts
- app
- Campaign
- App\Models\Lead
- bootstrap/app.php
- PatientEngagementService.php
- React + TypeScript + Vite
- .toMinor
- queue
- Controller
- SmsV4Controller.php
- 2026_12_17_000004_create_growth_and_inbox_tables.php
- Phase1IntegrityTest
- Phase3GrowthAndInboxTest
- WebhookDispatcherService
- UserController.php
- CreditNoteService.php
- MedicalIntelligenceController.php
- SetupWizardTest
- CampaignStatusEnum
- Carbon\CarbonInterface
- nginx
- App\Models\DoNotCall
- ReceptionQueueController.php
- VoiceReachBackupCommand.php
- Phase1HardeningTest
- Illuminate\Database\Eloquent\Builder
- ContactMergeService.php
- VoiceReachHealthCommand.php
- PermissionCatalogService
- InvoiceController.php
- UserStatusEnum
- 2026_12_17_000002_create_lead_pipeline_tables.php
- MessageTemplateEngine
- User
- DtmfReceived
- AppServiceProvider
- SecurityAuthorizationAuditTest
- Contact.php
- 2026_12_17_000003_add_refund_fields_to_credit_notes.php
- 2026_12_17_000001_create_double_entry_ledger_tables.php
- CallMissed
- CallTransferred
- VoIPAdapterTest.php
- InvoiceItem
- MessageLog
- 2026_12_17_000005_add_sms_consent_to_contacts.php
- 2026_12_22_000001_make_payment_invoice_nullable_for_wallet_topups.php
- SchedulerOtpSettingsTest
- Phase2ReadinessTest
- InteractiveFlowCanvas.tsx
- VoiceReachInstallCommand

## God Nodes (most connected - your core abstractions)
1. `Contact` - 64 edges
2. `Button` - 62 edges
3. `react` - 56 edges
4. `toPersianDigits()` - 53 edges
5. `User` - 51 edges
6. `Card()` - 48 edges
7. `TestCase` - 42 edges
8. `Badge()` - 42 edges
9. `Controller` - 41 edges
10. `Input` - 40 edges

## Surprising Connections (you probably didn't know these)
- `{closure#1}()` --calls--> `RoleAndPermissionSeeder`  [INFERRED]
  backend/app/Http/Controllers/Api/V1/SetupController.php → backend/database/seeders/RoleAndPermissionSeeder.php
- `{closure#2}()` --calls--> `OpenAICompatibleAdapter`  [INFERRED]
  backend/app/Providers/AppServiceProvider.php → backend/app/Services/AI/Adapters/OpenAICompatibleAdapter.php
- `AppointmentController` --inherits--> `Controller`  [EXTRACTED]
  backend/app/Http/Controllers/Api/V1/AppointmentController.php → backend/app/Http/Controllers/Controller.php
- `CallController` --inherits--> `Controller`  [EXTRACTED]
  backend/app/Http/Controllers/Api/V1/CallController.php → backend/app/Http/Controllers/Controller.php
- `ContactController` --inherits--> `Controller`  [EXTRACTED]
  backend/app/Http/Controllers/Api/V1/ContactController.php → backend/app/Http/Controllers/Controller.php

## Import Cycles
- None detected.

## Communities (200 total, 101 thin omitted)

### Community 0 - "types/index.ts"
Cohesion: 0.07
Nodes (44): InvoiceReceiptPrinterProps, WebRtcSoftphoneBarProps, BadgeProps, useCallSocket(), UseCallSocketOptions, formatJalaliNumeric(), gregorianToJalali(), PERSIAN_MONTHS (+36 more)

### Community 1 - "Appointments & Audit Models"
Cohesion: 0.05
Nodes (21): AppointmentReminder, AuditLog, CallDisposition, CallEvent, CampaignWorkflow, CompanyProfile, ContactList, ContactTag (+13 more)

### Community 2 - "App\Models\User"
Cohesion: 0.11
Nodes (6): AppointmentPolicy, CallPolicy, CampaignPolicy, ContactPolicy, UserPolicy, DataScope

### Community 3 - "Button"
Cohesion: 0.18
Nodes (45): InvoiceReceiptPrinter(), WebRtcSoftphoneBar(), DeleteButton(), OtpSettingsPanel(), SchedulerSettingsPanel(), Badge(), Button, Card() (+37 more)

### Community 4 - "LedgerService.php"
Cohesion: 0.26
Nodes (3): {closure#1}(), {closure#2}(), LedgerService

### Community 5 - "Illuminate\Database\Eloquent\Relations\BelongsTo"
Cohesion: 0.05
Nodes (10): AccountingLog, Cheque, ContactFile, ContactMerge, ConversationMessage, CreditNote, IvrSession, JournalLine (+2 more)

### Community 8 - "mysql"
Cohesion: 0.12
Nodes (16): MYSQL_DATABASE, MYSQL_PASSWORD, MYSQL_ROOT_PASSWORD, MYSQL_USER, interval, retries, test, timeout (+8 more)

### Community 12 - "Illuminate\Database\Eloquent\SoftDeletes"
Cohesion: 0.12
Nodes (11): ContactSourceEnum, CALL, CAMPAIGN, ONLINE, REFERRAL, WALK_IN, ContactStatusEnum, ACTIVE (+3 more)

### Community 16 - "react"
Cohesion: 0.12
Nodes (28): ActionItem, CommandPalette(), ContextMenu(), ContextMenuItem, ContextMenuProps, DeleteButtonProps, FileUpload(), FileUploadProps (+20 more)

### Community 17 - "AuthController.php"
Cohesion: 0.10
Nodes (3): AuthController, AccountLockoutMiddleware, TotpService

### Community 18 - "with"
Cohesion: 0.09
Nodes (30): defaults, runs-on, steps, run, defaults, runs-on, steps, defaults (+22 more)

### Community 19 - "Commercial Database Migrations"
Cohesion: 0.10
Nodes (18): {closure#1}(), {closure#10}(), {closure#11}(), {closure#12}(), {closure#13}(), {closure#14}(), {closure#15}(), {closure#16}() (+10 more)

### Community 20 - "frontend/package.json"
Cohesion: 0.15
Nodes (17): devDependencies, oxlint@^1.90.0, @types/node@^24.19.2, @types/react@^19.3.0, @types/react-dom@^19.3.0, typescript@~7.0.2, @vitejs/plugin-react@^6.1.2, name (+9 more)

### Community 21 - "CampaignOutcomeEnum"
Cohesion: 0.13
Nodes (11): CampaignOutcomeEnum, ANSWERED, BUSY, COMPLETED, DTMF_SELECTED, FAILED, HUMAN_TRANSFER_REQUESTED, INVALID_NUMBER (+3 more)

### Community 22 - "AI Receptionist & SMS Adapters"
Cohesion: 0.16
Nodes (3): GhasedakAdapter, KavenegarAdapter, SmsAdapterInterface

### Community 23 - "Backend Build & Tooling"
Cohesion: 0.13
Nodes (18): devDependencies, concurrently@^10.0.3, tailwindcss@^4.0.0, @tailwindcss/vite@^4.0.0, vite@^8.0.0, tailwindcss, @tailwindcss/vite, vite (+10 more)

### Community 24 - "TypeScript Compiler Config"
Cohesion: 0.10
Nodes (20): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+12 more)

### Community 25 - "Lead"
Cohesion: 0.13
Nodes (3): Lead, LeadStage, LeadPipelineService

### Community 26 - "App\Models\Payment"
Cohesion: 0.25
Nodes (3): PaymentGatewayController, {closure#24}(), PaymentService

### Community 27 - "react"
Cohesion: 0.07
Nodes (37): TwoFactorEnrollment, TwoFactorSettings(), ButtonProps, InputProps, IdentityKind, IranianIdentityInput(), IranianIdentityInputProps, isValidIranianNationalId() (+29 more)

### Community 29 - "Illuminate\Http\Request"
Cohesion: 0.06
Nodes (8): BookingV4Controller, ClinicalResourceController, LedgerController, ModuleSettingsController, {closure#2}(), ReportController, TreasurySettingsController, BookingEngineV4Service

### Community 30 - "App.tsx"
Cohesion: 0.08
Nodes (35): AIReceptionistPage, App(), AppointmentsPage, BranchesPage, CallsHistoryPage, CampaignDetailPage, CampaignsPage, ContactProfilePage (+27 more)

### Community 31 - "Illuminate\Database\Schema\Blueprint"
Cohesion: 0.13
Nodes (23): {closure#1}(), {closure#10}(), {closure#11}(), {closure#12}(), {closure#13}(), {closure#15}(), {closure#16}(), {closure#17}() (+15 more)

### Community 32 - "tsconfig.node.json Module"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 33 - "StatefulWorkflowEngineService"
Cohesion: 0.18
Nodes (3): {closure#1}(), {closure#2}(), StatefulWorkflowEngineService

### Community 34 - "AppServiceProvider Module"
Cohesion: 0.07
Nodes (9): {closure#14}(), {closure#15}(), {closure#16}(), {closure#17}(), {closure#18}(), {closure#19}(), {closure#20}(), {closure#21}() (+1 more)

### Community 35 - "Controller"
Cohesion: 0.09
Nodes (4): CampaignController, DncController, Controller, ContactListImporter

### Community 36 - "AsteriskAdapter"
Cohesion: 0.11
Nodes (3): AsteriskAdapter, GenericSipAdapter, IssabelAdapter

### Community 37 - "Illuminate\Support\Facades\Schema"
Cohesion: 0.09
Nodes (9): {closure#1}(), {closure#2}(), {closure#1}(), {closure#2}(), {closure#3}(), {closure#1}(), {closure#1}(), {closure#1}() (+1 more)

### Community 38 - "CampaignCallJob.php"
Cohesion: 0.12
Nodes (6): CampaignCallJob, DispatchWebhookJob, SendSmsJob, {closure#1}(), {closure#2}(), DNCEnforcementTest

### Community 41 - "tsconfig.json Module"
Cohesion: 0.14
Nodes (13): compilerOptions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+5 more)

### Community 42 - "SettingsPage.tsx"
Cohesion: 0.08
Nodes (17): DEFAULT_FORM, OtpForm, INTERVAL_OPTIONS, SchedulerForm, SchedulerTaskDefinition, TASKS, CardProps, Survey (+9 more)

### Community 44 - "AutomationWorkflowController"
Cohesion: 0.13
Nodes (3): AutomationWorkflowController, ClinicalVisitController, StatefulWorkflowController

### Community 45 - "Illuminate\Database\Eloquent\Relations\HasMany"
Cohesion: 0.06
Nodes (5): CallQueue, Conversation, JournalEntry, LedgerAccount, Staff

### Community 46 - "0001_01_01_000000_create_users_table Module"
Cohesion: 0.17
Nodes (9): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+1 more)

### Community 48 - "CallStatusEnum"
Cohesion: 0.20
Nodes (8): CallStatusEnum, ACTIVE, ENDED, FAILED, MISSED, ON_HOLD, RINGING, TRANSFERRED

### Community 51 - "2026_11_18_000100_create_telephony_tables Module"
Cohesion: 0.20
Nodes (7): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}()

### Community 52 - "ReportsAnalyticsTest.php"
Cohesion: 0.22
Nodes (3): DatabaseSeeder, InitialSystemSeeder, ReportsAnalyticsTest

### Community 53 - "composer.json Module"
Cohesion: 0.22
Nodes (8): description, keywords, license, minimum-stability, name, prefer-stable, $schema, type

### Community 54 - "scripts Module"
Cohesion: 0.22
Nodes (9): scripts, dev, post-autoload-dump, post-create-project-cmd, post-root-package-install, post-update-cmd, pre-package-uninstall, setup (+1 more)

### Community 55 - "2026_11_15_070100_create_contacts_tables Module"
Cohesion: 0.22
Nodes (6): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}()

### Community 56 - "2026_11_19_000100_create_campaigns_tables Module"
Cohesion: 0.22
Nodes (6): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}()

### Community 57 - "Illuminate\Http\JsonResponse"
Cohesion: 0.07
Nodes (6): CompanyController, ContactController, DeveloperController, NotificationController, RoleController, UserController

### Community 58 - "Appointment"
Cohesion: 0.08
Nodes (4): Appointment, {closure#1}(), {closure#1}(), Invoice

### Community 59 - "require Module"
Cohesion: 0.22
Nodes (9): require, laravel/framework, laravel/horizon, laravel/reverb, laravel/sanctum, laravel/tinker, php, sentry/sentry-laravel (+1 more)

### Community 60 - "require-dev Module"
Cohesion: 0.22
Nodes (9): require-dev, fakerphp/faker, larastan/larastan, laravel/pail, laravel/pao, laravel/pint, mockery/mockery, nunomaduro/collision (+1 more)

### Community 61 - "2026_11_15_065804_create_permission_tables Module"
Cohesion: 0.25
Nodes (5): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}()

### Community 62 - "VoiceReach REST API v1 Reference Module"
Cohesion: 0.25
Nodes (8): VoiceReach REST API v1 Reference, Pre-Dispatch DNC List Enforcement, dqnamo 7-Stage Thermal Receipt Printer, HMAC-SHA256 Signed Webhooks, Deployment & PBX Installation Guide, Jalali Calendar & Availability Engine, Single-Tenant Multi-Branch Architecture, VoiceReach OS Architecture

### Community 63 - "Contact"
Cohesion: 0.17
Nodes (3): Contact, ContactObserver, {closure#23}()

### Community 64 - "Call"
Cohesion: 0.11
Nodes (5): CallAnswered, CallEnded, CallRecorded, CallStarted, Call

### Community 65 - "pestphp/pest-plugin Module"
Cohesion: 0.29
Nodes (7): pestphp/pest-plugin, php-http/discovery, config, allow-plugins, optimize-autoloader, preferred-install, sort-packages

### Community 66 - "Illuminate\Console\Command"
Cohesion: 0.18
Nodes (6): ProcessOverdueInvoicesCommand, SendNpsSurveysCommand, SendRetentionRecallsCommand, SetupTokenCommand, VoiceReachHealthCommand, VoiceReachLicenseCommand

### Community 67 - "dependencies"
Cohesion: 0.09
Nodes (22): dependencies, axios@^1.21.1, clsx@^2.1.1, framer-motion@^14.14.0, lucide-react@^1.73.0, react@^19.3.1, react-dom@^19.3.1, react-is@^19.3.1 (+14 more)

### Community 68 - "Call.php"
Cohesion: 0.09
Nodes (10): CallDirectionEnum, INBOUND, OUTBOUND, CallTypeEnum, CAMPAIGN, IVR, MANUAL, {closure#1}() (+2 more)

### Community 69 - "NoteTypeEnum Module"
Cohesion: 0.18
Nodes (5): NoteTypeEnum, FOLLOW_UP, NOTE, TASK, ContactNote

### Community 72 - ".oxlintrc.json Module"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 73 - "environment"
Cohesion: 0.29
Nodes (24): environment, APP_DEBUG, APP_ENV, BROADCAST_CONNECTION, CACHE_STORE, DB_CONNECTION, DB_DATABASE, DB_HOST (+16 more)

### Community 74 - "LedgerPage.tsx"
Cohesion: 0.09
Nodes (13): ACCOUNT_TYPE_LABELS, DraftLine, emptyLine(), JournalEntry, JournalLine, LedgerAccount, PaginatedResponse, REFERENCE_LABELS (+5 more)

### Community 75 - "backend/README.md"
Cohesion: 0.25
Nodes (7): About Laravel, Agentic Development, Code of Conduct, Contributing, Learning Laravel, License, Security Vulnerabilities

### Community 76 - "2026_11_28_000400_add_enterprise_composite_indexes.php"
Cohesion: 0.18
Nodes (8): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}()

### Community 77 - "BookingV4Controller.php"
Cohesion: 0.09
Nodes (5): {closure#1}(), {closure#2}(), {closure#1}(), {closure#6}(), CallHoursRestrictionTest

### Community 78 - "autoload Module"
Cohesion: 0.40
Nodes (5): autoload, psr-4, App\\, Database\\Factories\\, Database\\Seeders\\

### Community 82 - "Illuminate\Foundation\Testing\RefreshDatabase"
Cohesion: 0.05
Nodes (19): {closure#1}(), RoleAndPermissionSeeder, AIReceptionistFlowTest, AppointmentAvailabilityTest, AuthTest, BranchTest, CallWorkspaceTest, CampaignRetryLogicTest (+11 more)

### Community 83 - "IVRFlowEngine"
Cohesion: 0.11
Nodes (6): {closure#2}(), OpenAICompatibleAdapter, AIAdapterInterface, IntentDetector, IVRFlowEngine, VoiceGuardrailService

### Community 84 - "server.mjs"
Cohesion: 0.32
Nodes (6): API_URL, BARGE_IN_RMS_THRESHOLD, computeRms(), PORT, sendAudioFrame(), server

### Community 85 - "CallController.php"
Cohesion: 0.08
Nodes (3): {closure#3}(), {closure#2}(), RecordingAccessTest

### Community 89 - "autoload-dev Module"
Cohesion: 0.67
Nodes (3): autoload-dev, psr-4, Tests\\

### Community 90 - "extra Module"
Cohesion: 0.67
Nodes (3): extra, laravel, dont-discover

### Community 99 - "x-backend-env"
Cohesion: 0.10
Nodes (21): x-backend-env, APP_DEBUG, APP_ENV, BROADCAST_CONNECTION, CACHE_STORE, DB_CONNECTION, DB_DATABASE, DB_HOST (+13 more)

### Community 100 - "SmsComplianceGuard"
Cohesion: 0.22
Nodes (4): {closure#1}(), InvoiceDunningService, AppointmentCancellationService, SmsComplianceGuard

### Community 101 - "App\Services\ModuleSettingsManager"
Cohesion: 0.11
Nodes (5): PortalController, {closure#1}(), InvoiceService, SchedulerSettingsService, {closure#4}()

### Community 102 - "Symfony\Component\HttpFoundation\Response"
Cohesion: 0.10
Nodes (7): AuditActivity, ConcurrentSessionMiddleware, EnsureValidLicenseMiddleware, RequestContextMiddleware, RequestTelemetryMiddleware, SecurityHeadersMiddleware, SafeWebhookUrl

### Community 107 - "App\Http\Controllers\Controller"
Cohesion: 0.08
Nodes (7): FacilityProfileController, HealthController, ObservabilityController, SetupController, {closure#1}(), UserProfileController, VoipWebhookController

### Community 108 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 111 - "Laravel Application"
Cohesion: 0.50
Nodes (3): Agent Setup, Laravel Application, Prerequisites

### Community 112 - "services"
Cohesion: 0.11
Nodes (17): container_name, image, ports, restart, volumes, command, container_name, image (+9 more)

### Community 114 - "mysql"
Cohesion: 0.17
Nodes (16): condition, depends_on, app, mysql, redis, condition, depends_on, condition (+8 more)

### Community 115 - "Laravel Application"
Cohesion: 0.50
Nodes (3): Agent Setup, Laravel Application, Prerequisites

### Community 116 - "RoleEnum"
Cohesion: 0.12
Nodes (9): RoleEnum, ACCOUNTANT, BRANCH_MANAGER, CALL_AGENT, DEVELOPER, MARKETING, OWNER, RECEPTIONIST (+1 more)

### Community 117 - "vite.config.ts"
Cohesion: 0.20
Nodes (6): laravel-vite-plugin@^3.1, @tailwindcss/vite@^4.3.5, vite@^8.3.6, laravel-vite-plugin, @tailwindcss/vite, vite

### Community 118 - "app"
Cohesion: 0.25
Nodes (8): build, container_name, image, restart, volumes, context, dockerfile, app

### Community 119 - "Campaign"
Cohesion: 0.07
Nodes (7): CampaignTypeEnum, AUDIO, IVR, TTS, Campaign, CampaignCallLog, CampaignContact

### Community 120 - "App\Models\Lead"
Cohesion: 0.12
Nodes (6): {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), LeadController, LeadPolicy

### Community 121 - "bootstrap/app.php"
Cohesion: 0.16
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 123 - "React + TypeScript + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + TypeScript + Vite

### Community 124 - ".toMinor"
Cohesion: 0.24
Nodes (9): {closure#4}(), {closure#3}(), {closure#1}(), {closure#2}(), {closure#3}(), Money, {closure#1}(), {closure#2}() (+1 more)

### Community 125 - "queue"
Cohesion: 0.33
Nodes (6): command, container_name, image, restart, volumes, queue

### Community 128 - "2026_12_17_000004_create_growth_and_inbox_tables.php"
Cohesion: 0.20
Nodes (7): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}()

### Community 131 - "WebhookDispatcherService"
Cohesion: 0.27
Nodes (3): Webhook, WebhookDelivery, WebhookDispatcherService

### Community 136 - "CampaignStatusEnum"
Cohesion: 0.22
Nodes (7): CampaignStatusEnum, CANCELLED, COMPLETED, DRAFT, PAUSED, RUNNING, SCHEDULED

### Community 140 - "nginx"
Cohesion: 0.29
Nodes (7): container_name, depends_on, image, ports, restart, volumes, nginx

### Community 141 - "App\Models\DoNotCall"
Cohesion: 0.33
Nodes (3): {closure#25}(), {closure#26}(), DNCChecker

### Community 143 - "ReceptionQueueController.php"
Cohesion: 0.24
Nodes (3): {closure#2}(), ReceptionQueueController, ReminderScheduler

### Community 152 - "UserStatusEnum"
Cohesion: 0.33
Nodes (4): UserStatusEnum, ACTIVE, INACTIVE, SUSPENDED

### Community 153 - "2026_12_17_000002_create_lead_pipeline_tables.php"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 155 - "User"
Cohesion: 0.13
Nodes (5): User, BranchPolicy, {closure#1}(), {closure#2}(), UserTest

### Community 159 - "Contact.php"
Cohesion: 0.23
Nodes (7): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#6}(), {closure#7}(), RecordingCryptoService

### Community 161 - "2026_12_17_000001_create_double_entry_ledger_tables.php"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 172 - "InteractiveFlowCanvas.tsx"
Cohesion: 0.40
Nodes (4): FlowGraphEdge, FlowGraphNode, InteractiveFlowCanvas(), InteractiveFlowCanvasProps

## Knowledge Gaps
- **60 isolated node(s):** `ACCOUNTANT`, `BRANCH_MANAGER`, `CALL_AGENT`, `DEVELOPER`, `MARKETING` (+55 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 947 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **101 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Contact` connect `Contact` to `Appointments & Audit Models`, `App\Models\User`, `Phase3GrowthAndInboxTest`, `Carbon\CarbonInterface`, `Illuminate\Database\Eloquent\SoftDeletes`, `Illuminate\Database\Eloquent\Builder`, `ContactMergeService.php`, `Contact.php`, `AppServiceProvider Module`, `AutomationWorkflowController`, `Illuminate\Database\Eloquent\Relations\HasMany`, `InitialSystemSeeder.php`, `Illuminate\Http\JsonResponse`, `Appointment`, `BookingV4Controller.php`, `Illuminate\Foundation\Testing\RefreshDatabase`, `CallController.php`, `ReportController.php`, `SmsComplianceGuard`, `App\Services\ModuleSettingsManager`, `PatientEngagementService.php`, `SmsV4Controller.php`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **What connects `ACCOUNTANT`, `BRANCH_MANAGER`, `CALL_AGENT` to the rest of the system?**
  _60 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `types/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06810035842293907 - nodes in this community are weakly interconnected._
- **Why does `User` connect `User` to `Appointments & Audit Models`, `UserController.php`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `.hasExplicitAllScope`, `Illuminate\Support\Str`, `Illuminate\Database\Eloquent\Relations\HasMany`, `BookingV4Controller.php`, `Phase1HardeningTest`, `Illuminate\Foundation\Testing\RefreshDatabase`, `InitialSystemSeeder.php`, `ReportsAnalyticsTest.php`, `Illuminate\Http\JsonResponse`, `Appointment`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Should `Appointments & Audit Models` be split into smaller, more focused modules?**
  _Cohesion score 0.04936936936936937 - nodes in this community are weakly interconnected._
- **Why does `Campaign` connect `Campaign` to `Appointments & Audit Models`, `Controller`, `.handle`, `Carbon\CarbonInterface`, `Call`, `BookingV4Controller.php`, `Illuminate\Foundation\Testing\RefreshDatabase`, `Appointment`, `Contact`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Should `App\Models\User` be split into smaller, more focused modules?**
  _Cohesion score 0.10796221322537113 - nodes in this community are weakly interconnected._