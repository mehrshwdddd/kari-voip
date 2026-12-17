# Graph Report - kari-voip  (2026-12-18)

## Corpus Check
- 444 files · ~185,539 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 41 file(s) not represented in the graph (top: (none) 22, .woff2 5, .css 3)

## Summary
- 2751 nodes · 6747 edges · 155 communities (94 shown, 61 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 155 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9674c5ae`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- types/index.ts
- Appointments & Audit Models
- User
- Button
- LedgerService
- Illuminate\Database\Eloquent\Relations\BelongsTo
- App\Models\Appointment
- App\Models\Invoice
- mysql
- api.php
- IvrFlowController
- Illuminate\Http\Request
- Illuminate\Database\Eloquent\SoftDeletes
- Call
- Contact
- Conversation
- Illuminate\Database\Eloquent\Builder
- AuthController
- with
- Commercial Database Migrations
- frontend/package.json
- CampaignOutcomeEnum
- AI Receptionist & SMS Adapters
- Backend Build & Tooling
- TypeScript Compiler Config
- react
- GenericSipAdapter
- react
- TreasurySettingsController
- Illuminate\Http\JsonResponse
- App.tsx
- IVRFlowEngine.php
- tsconfig.node.json Module
- StatefulWorkflowEngineService
- AppServiceProvider Module
- Campaign
- AsteriskAdapter
- Illuminate\Support\Facades\Schema
- CampaignCallJob.php
- NotificationV4Controller.php
- Invoice
- tsconfig.json Module
- lucide-react
- Call
- AutomationWorkflowController
- Illuminate\Database\Eloquent\Relations\HasMany
- 0001_01_01_000000_create_users_table Module
- Symfony\Component\HttpFoundation\Response
- CallStatusEnum
- console.php
- Tests\TestCase
- 2026_11_18_000100_create_telephony_tables Module
- InvoiceItem
- composer.json Module
- scripts Module
- 2026_11_15_070100_create_contacts_tables Module
- 2026_11_19_000100_create_campaigns_tables Module
- Illuminate\Support\Facades\DB
- Appointment
- require Module
- require-dev Module
- 2026_11_15_065804_create_permission_tables Module
- VoiceReach REST API v1 Reference Module
- IssabelAdapter
- .toMinor
- pestphp/pest-plugin Module
- PatientEngagementService
- dependencies
- InitialSystemSeeder.php
- NoteTypeEnum Module
- CampaignCallJob
- App\Models\Contact
- .oxlintrc.json Module
- environment
- LedgerPage.tsx
- backend/README.md
- 2026_11_28_000400_add_enterprise_composite_indexes.php
- BookingEngineV4Service.php
- autoload Module
- Illuminate\Support\Str
- Illuminate\Foundation\Testing\RefreshDatabase
- OpenAICompatibleAdapter
- server.mjs
- ReportController.php
- Unit/ExampleTest Module
- autoload-dev Module
- extra Module
- x-backend-env
- SmsManager
- App\Services\ModuleSettingsManager
- ReportsAnalyticsTest.php
- InteractiveFlowCanvas.tsx
- UserFactory.php
- Enterprise2026UpgradesTest
- MedicalIntelligenceController.php
- scripts
- Phase0SecurityTest
- RoleAndPermissionSeeder
- Laravel Application
- services
- App\Models\Contact
- mysql
- Laravel Application
- RoleEnum
- vite.config.ts
- app
- Campaign.php
- Payment
- ContactTest.php
- React + TypeScript + Vite
- App\Models\User
- queue
- Integration
- MessageTemplateEngine
- 2026_12_17_000004_create_growth_and_inbox_tables.php
- App\Http\Controllers\Controller
- Phase3GrowthAndInboxTest
- VoIPAdapterTest.php
- StatusBuilderController.php
- WebhookSystemTest.php
- .processInteraction
- CampaignEngine
- TelephonyAdapterInterface
- nginx
- DNCChecker
- App\Services\WebhookDispatcherService
- CreditNote
- Illuminate\Console\Command
- 0001_01_01_000002_create_jobs_table.php
- Phase1IntegrityTest
- .handle
- 0001_01_01_000001_create_cache_table.php
- BookingV4Controller.php
- Phase3CreditNoteTest
- 2026_12_17_000001_create_double_entry_ledger_tables.php
- 2026_11_19_000300_create_phase6_webhooks_tables.php

## God Nodes (most connected - your core abstractions)
1. `User` - 71 edges
2. `Button` - 62 edges
3. `react` - 56 edges
4. `toPersianDigits()` - 53 edges
5. `TestCase` - 50 edges
6. `Contact` - 48 edges
7. `Card()` - 48 edges
8. `Campaign` - 47 edges
9. `Badge()` - 42 edges
10. `Call` - 40 edges

## Surprising Connections (you probably didn't know these)
- `{closure#1}()` --calls--> `RoleAndPermissionSeeder`  [INFERRED]
  backend/app/Http/Controllers/Api/V1/SetupController.php → backend/database/seeders/RoleAndPermissionSeeder.php
- `{closure#2}()` --calls--> `OpenAICompatibleAdapter`  [INFERRED]
  backend/app/Providers/AppServiceProvider.php → backend/app/Services/AI/Adapters/OpenAICompatibleAdapter.php
- `InboxService` --references--> `SmsManager`  [EXTRACTED]
  backend/app/Services/Messaging/InboxService.php → backend/app/Services/Messaging/SmsManager.php
- `MessagingController` --references--> `MessageTemplateEngine`  [EXTRACTED]
  backend/app/Http/Controllers/Api/V1/MessagingController.php → backend/app/Services/Messaging/MessageTemplateEngine.php
- `SmsManager` --references--> `MessageTemplateEngine`  [EXTRACTED]
  backend/app/Services/Messaging/SmsManager.php → backend/app/Services/Messaging/MessageTemplateEngine.php

## Import Cycles
- None detected.

## Communities (155 total, 61 thin omitted)

### Community 0 - "types/index.ts"
Cohesion: 0.07
Nodes (30): InteractiveFlowCanvas(), AIInteractionSimulation, ApiToken, Appointment, AuditLogItem, CallEvent, CallQueue, Campaign (+22 more)

### Community 1 - "Appointments & Audit Models"
Cohesion: 0.05
Nodes (19): AppointmentReminder, AuditLog, CallEvent, CampaignWorkflow, Cheque, CompanyProfile, DoNotCall, Holiday (+11 more)

### Community 2 - "User"
Cohesion: 0.07
Nodes (8): User, AppointmentPolicy, BranchPolicy, CallPolicy, CampaignPolicy, ContactPolicy, {closure#1}(), {closure#2}()

### Community 3 - "Button"
Cohesion: 0.15
Nodes (52): InvoiceReceiptPrinter(), InvoiceReceiptPrinterProps, WebRtcSoftphoneBar(), DeleteButton(), OtpSettingsPanel(), SchedulerSettingsPanel(), Badge(), Button (+44 more)

### Community 4 - "LedgerService"
Cohesion: 0.20
Nodes (3): {closure#2}(), {closure#2}(), LedgerService

### Community 5 - "Illuminate\Database\Eloquent\Relations\BelongsTo"
Cohesion: 0.05
Nodes (9): AccountingLog, CampaignCallLog, ContactFile, ContactMerge, ContactNote, ConversationMessage, CreditNote, JournalLine (+1 more)

### Community 6 - "App\Models\Appointment"
Cohesion: 0.11
Nodes (7): AppointmentController, {closure#2}(), {closure#2}(), ReceptionQueueController, {closure#20}(), {closure#21}(), AppointmentCancellationService

### Community 7 - "App\Models\Invoice"
Cohesion: 0.10
Nodes (5): {closure#4}(), InvoiceController, InvoicePolicy, {closure#1}(), InvoiceService

### Community 8 - "mysql"
Cohesion: 0.12
Nodes (16): MYSQL_DATABASE, MYSQL_PASSWORD, MYSQL_ROOT_PASSWORD, MYSQL_USER, interval, retries, test, timeout (+8 more)

### Community 11 - "Illuminate\Http\Request"
Cohesion: 0.16
Nodes (3): LedgerController, PortalController, ReportController

### Community 12 - "Illuminate\Database\Eloquent\SoftDeletes"
Cohesion: 0.10
Nodes (12): ContactSourceEnum, CALL, CAMPAIGN, ONLINE, REFERRAL, WALK_IN, ContactStatusEnum, ACTIVE (+4 more)

### Community 14 - "Contact"
Cohesion: 0.09
Nodes (5): {closure#3}(), {closure#8}(), ContactController, Contact, ContactMergeService

### Community 16 - "Illuminate\Database\Eloquent\Builder"
Cohesion: 0.32
Nodes (3): {closure#2}(), {closure#1}(), HasOwnershipScope

### Community 18 - "with"
Cohesion: 0.09
Nodes (26): defaults, runs-on, steps, run, defaults, runs-on, steps, jobs (+18 more)

### Community 19 - "Commercial Database Migrations"
Cohesion: 0.17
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

### Community 25 - "react"
Cohesion: 0.10
Nodes (29): ContextMenu(), ContextMenuItem, ContextMenuProps, DeleteButtonProps, FileUpload(), FileUploadProps, DockItem, MenuDock() (+21 more)

### Community 27 - "react"
Cohesion: 0.08
Nodes (35): ActionItem, CommandPalette(), AppLayout(), Header(), NavItemConfig, PRESENCE_OPTIONS, Sidebar(), TwoFactorEnrollment (+27 more)

### Community 29 - "Illuminate\Http\JsonResponse"
Cohesion: 0.06
Nodes (10): BookingV4Controller, BranchController, CompanyController, DncController, MessagingController, NotificationV4Controller, RoleController, UserController (+2 more)

### Community 30 - "App.tsx"
Cohesion: 0.08
Nodes (35): AIReceptionistPage, App(), AppointmentsPage, BranchesPage, CallsHistoryPage, CampaignDetailPage, CampaignsPage, ContactProfilePage (+27 more)

### Community 32 - "tsconfig.node.json Module"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 33 - "StatefulWorkflowEngineService"
Cohesion: 0.13
Nodes (4): TaskController, {closure#1}(), {closure#2}(), StatefulWorkflowEngineService

### Community 34 - "AppServiceProvider Module"
Cohesion: 0.06
Nodes (11): AppServiceProvider, {closure#14}(), {closure#15}(), {closure#16}(), {closure#17}(), {closure#18}(), {closure#19}(), {closure#22}() (+3 more)

### Community 37 - "Illuminate\Support\Facades\Schema"
Cohesion: 0.11
Nodes (7): {closure#1}(), {closure#1}(), {closure#1}(), {closure#2}(), {closure#3}(), {closure#1}(), {closure#2}()

### Community 40 - "Invoice"
Cohesion: 0.12
Nodes (3): Branch, {closure#1}(), Invoice

### Community 41 - "tsconfig.json Module"
Cohesion: 0.14
Nodes (13): compilerOptions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+5 more)

### Community 42 - "lucide-react"
Cohesion: 0.08
Nodes (25): WebRtcSoftphoneBarProps, DEFAULT_FORM, OtpForm, INTERVAL_OPTIONS, SchedulerForm, SchedulerTaskDefinition, TASKS, BadgeProps (+17 more)

### Community 43 - "Call"
Cohesion: 0.08
Nodes (10): CallAnswered, CallEnded, CallMissed, CallRecorded, CallStarted, CallTransferred, CampaignCallCompleted, CampaignCallStarted (+2 more)

### Community 45 - "Illuminate\Database\Eloquent\Relations\HasMany"
Cohesion: 0.05
Nodes (5): CallQueue, Conversation, JournalEntry, LedgerAccount, Staff

### Community 46 - "0001_01_01_000000_create_users_table Module"
Cohesion: 0.17
Nodes (9): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+1 more)

### Community 47 - "Symfony\Component\HttpFoundation\Response"
Cohesion: 0.06
Nodes (11): AuditActivity, EnsureValidLicenseMiddleware, RequestContextMiddleware, RequestTelemetryMiddleware, SecurityHeadersMiddleware, LicenseVerifierService, RecordingCryptoService, {closure#1}() (+3 more)

### Community 48 - "CallStatusEnum"
Cohesion: 0.13
Nodes (9): CallStatusEnum, ACTIVE, ENDED, FAILED, MISSED, ON_HOLD, RINGING, TRANSFERRED (+1 more)

### Community 50 - "Tests\TestCase"
Cohesion: 0.08
Nodes (5): {closure#1}(), Phase2ReadinessTest, SchedulerOtpSettingsTest, SecurityAuthorizationAuditTest, WebhookSignatureTest

### Community 51 - "2026_11_18_000100_create_telephony_tables Module"
Cohesion: 0.20
Nodes (7): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}()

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

### Community 57 - "Illuminate\Support\Facades\DB"
Cohesion: 0.11
Nodes (4): DeveloperController, Webhook, SafeWebhookUrl, WebhookDispatcherService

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

### Community 64 - ".toMinor"
Cohesion: 0.19
Nodes (7): {closure#1}(), {closure#3}(), {closure#1}(), {closure#2}(), {closure#3}(), Money, {closure#2}()

### Community 65 - "pestphp/pest-plugin Module"
Cohesion: 0.29
Nodes (7): pestphp/pest-plugin, php-http/discovery, config, allow-plugins, optimize-autoloader, preferred-install, sort-packages

### Community 67 - "dependencies"
Cohesion: 0.09
Nodes (23): dependencies, axios@^1.21.1, clsx@^2.1.1, framer-motion@^14.14.0, lucide-react@^1.73.0, react@^19.3.1, react-dom@^19.3.1, react-is@^19.3.1 (+15 more)

### Community 68 - "InitialSystemSeeder.php"
Cohesion: 0.07
Nodes (11): CallDirectionEnum, INBOUND, OUTBOUND, CallTypeEnum, CAMPAIGN, IVR, MANUAL, {closure#1}() (+3 more)

### Community 69 - "NoteTypeEnum Module"
Cohesion: 0.33
Nodes (4): NoteTypeEnum, FOLLOW_UP, NOTE, TASK

### Community 70 - "CampaignCallJob"
Cohesion: 0.11
Nodes (12): CampaignStatusEnum, CANCELLED, COMPLETED, DRAFT, PAUSED, RUNNING, SCHEDULED, CampaignCallJob (+4 more)

### Community 71 - "App\Models\Contact"
Cohesion: 0.21
Nodes (4): PaymentGatewayController, {closure#1}(), {closure#3}(), PaymentService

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

### Community 77 - "BookingEngineV4Service.php"
Cohesion: 0.09
Nodes (5): {closure#3}(), {closure#2}(), BookingEngineV4Service, {closure#6}(), Phase3ProductTest

### Community 78 - "autoload Module"
Cohesion: 0.40
Nodes (5): autoload, psr-4, App\\, Database\\Factories\\, Database\\Seeders\\

### Community 82 - "Illuminate\Foundation\Testing\RefreshDatabase"
Cohesion: 0.06
Nodes (15): AIReceptionistFlowTest, AppointmentAvailabilityTest, CallWorkspaceTest, CompanyTest, ContactImportTest, DeveloperApiTokenTest, ExampleTest, FlowBuilderApiTest (+7 more)

### Community 83 - "OpenAICompatibleAdapter"
Cohesion: 0.18
Nodes (3): {closure#2}(), OpenAICompatibleAdapter, IntentDetector

### Community 84 - "server.mjs"
Cohesion: 0.32
Nodes (6): API_URL, BARGE_IN_RMS_THRESHOLD, computeRms(), PORT, sendAudioFrame(), server

### Community 89 - "autoload-dev Module"
Cohesion: 0.67
Nodes (3): autoload-dev, psr-4, Tests\\

### Community 90 - "extra Module"
Cohesion: 0.67
Nodes (3): extra, laravel, dont-discover

### Community 99 - "x-backend-env"
Cohesion: 0.10
Nodes (21): x-backend-env, APP_DEBUG, APP_ENV, BROADCAST_CONNECTION, CACHE_STORE, DB_CONNECTION, DB_DATABASE, DB_HOST (+13 more)

### Community 100 - "SmsManager"
Cohesion: 0.16
Nodes (4): ReminderScheduler, {closure#2}(), {closure#6}(), SmsManager

### Community 102 - "ReportsAnalyticsTest.php"
Cohesion: 0.22
Nodes (3): DatabaseSeeder, InitialSystemSeeder, ReportsAnalyticsTest

### Community 103 - "InteractiveFlowCanvas.tsx"
Cohesion: 0.33
Nodes (5): @xyflow/react@^13.0.3, FlowGraphEdge, FlowGraphNode, InteractiveFlowCanvasProps, @xyflow/react

### Community 108 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 110 - "RoleAndPermissionSeeder"
Cohesion: 0.09
Nodes (8): VoiceReachInstallCommand, UserStatusEnum, ACTIVE, INACTIVE, SUSPENDED, RoleAndPermissionSeeder, AuthTest, BranchTest

### Community 111 - "Laravel Application"
Cohesion: 0.50
Nodes (3): Agent Setup, Laravel Application, Prerequisites

### Community 112 - "services"
Cohesion: 0.11
Nodes (17): container_name, image, ports, restart, volumes, command, container_name, image (+9 more)

### Community 113 - "App\Models\Contact"
Cohesion: 0.10
Nodes (3): ClinicalVisitController, {closure#23}(), Phase3LedgerTest

### Community 114 - "mysql"
Cohesion: 0.17
Nodes (16): condition, depends_on, app, mysql, redis, condition, depends_on, condition (+8 more)

### Community 115 - "Laravel Application"
Cohesion: 0.50
Nodes (3): Agent Setup, Laravel Application, Prerequisites

### Community 116 - "RoleEnum"
Cohesion: 0.11
Nodes (9): RoleEnum, ACCOUNTANT, BRANCH_MANAGER, CALL_AGENT, DEVELOPER, MARKETING, OWNER, RECEPTIONIST (+1 more)

### Community 117 - "vite.config.ts"
Cohesion: 0.20
Nodes (6): laravel-vite-plugin@^3.1, @tailwindcss/vite@^4.3.5, vite@^8.3.6, laravel-vite-plugin, @tailwindcss/vite, vite

### Community 118 - "app"
Cohesion: 0.25
Nodes (8): build, container_name, image, restart, volumes, context, dockerfile, app

### Community 119 - "Campaign.php"
Cohesion: 0.10
Nodes (5): CampaignTypeEnum, AUDIO, IVR, TTS, ContactTag

### Community 123 - "React + TypeScript + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + TypeScript + Vite

### Community 124 - "App\Models\User"
Cohesion: 0.06
Nodes (14): {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), LeadController, Lead, LeadActivity, LeadStage (+6 more)

### Community 125 - "queue"
Cohesion: 0.33
Nodes (6): command, container_name, image, restart, volumes, queue

### Community 126 - "Integration"
Cohesion: 0.26
Nodes (3): VoipConfigController, Integration, TelephonyManager

### Community 128 - "2026_12_17_000004_create_growth_and_inbox_tables.php"
Cohesion: 0.20
Nodes (7): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}()

### Community 129 - "App\Http\Controllers\Controller"
Cohesion: 0.08
Nodes (5): FacilityProfileController, HealthController, ObservabilityController, {closure#1}(), SetupController

### Community 135 - ".processInteraction"
Cohesion: 0.18
Nodes (3): AIAdapterInterface, IVRFlowEngine, VoiceGuardrailService

### Community 136 - "CampaignEngine"
Cohesion: 0.33
Nodes (3): CallHoursValidator, CampaignEngine, CallHoursRestrictionTest

### Community 140 - "nginx"
Cohesion: 0.29
Nodes (7): container_name, depends_on, image, ports, restart, volumes, nginx

### Community 144 - "CreditNote"
Cohesion: 0.13
Nodes (3): CreditNoteController, {closure#1}(), CreditNoteService

### Community 145 - "Illuminate\Console\Command"
Cohesion: 0.14
Nodes (7): ProcessOverdueInvoicesCommand, SendNpsSurveysCommand, SendRetentionRecallsCommand, VoiceReachBackupCommand, VoiceReachHealthCommand, VoiceReachLicenseCommand, VoiceReachRestoreCommand

### Community 147 - "0001_01_01_000002_create_jobs_table.php"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 154 - "2026_12_17_000001_create_double_entry_ledger_tables.php"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

## Knowledge Gaps
- **60 isolated node(s):** `ACTIVE`, `INACTIVE`, `SUSPENDED`, `ACCOUNTANT`, `BRANCH_MANAGER` (+55 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 940 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **61 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Contact` connect `Contact` to `Appointments & Audit Models`, `User`, `InitialSystemSeeder.php`, `App\Models\Appointment`, `Invoice`, `TelephonyAdapterInterface`, `Illuminate\Http\Request`, `Illuminate\Database\Eloquent\SoftDeletes`, `Illuminate\Database\Eloquent\Relations\HasMany`, `Illuminate\Database\Eloquent\Builder`, `CreditNote`, `Illuminate\Foundation\Testing\RefreshDatabase`, `Tests\TestCase`, `Campaign.php`, `ContactTest.php`, `Illuminate\Http\JsonResponse`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **What connects `ACTIVE`, `INACTIVE`, `SUSPENDED` to the rest of the system?**
  _60 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `types/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07301587301587302 - nodes in this community are weakly interconnected._
- **Why does `User` connect `User` to `Appointments & Audit Models`, `VoIPAdapterTest.php`, `InitialSystemSeeder.php`, `CampaignCallJob`, `ReportsAnalyticsTest.php`, `Invoice`, `UserFactory.php`, `WebhookSystemTest.php`, `Illuminate\Database\Eloquent\Relations\HasMany`, `RoleAndPermissionSeeder`, `CallStatusEnum`, `Illuminate\Foundation\Testing\RefreshDatabase`, `ContactTest.php`, `Illuminate\Http\JsonResponse`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Should `Appointments & Audit Models` be split into smaller, more focused modules?**
  _Cohesion score 0.05070422535211268 - nodes in this community are weakly interconnected._
- **Why does `Call` connect `Call` to `Appointments & Audit Models`, `User`, `InitialSystemSeeder.php`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `Call`, `CallStatusEnum`, `Campaign.php`, `Payment`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **Should `User` be split into smaller, more focused modules?**
  _Cohesion score 0.07092198581560284 - nodes in this community are weakly interconnected._