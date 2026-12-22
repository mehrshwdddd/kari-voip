# Graph Report - kari-voip  (2026-12-18)

## Corpus Check
- 446 files · ~186,140 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 41 file(s) not represented in the graph (top: (none) 22, .woff2 5, .css 3)

## Summary
- 2770 nodes · 6799 edges · 167 communities (99 shown, 68 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 159 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `832a896f`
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
- Branch
- Illuminate\Database\Eloquent\SoftDeletes
- Call
- Contact
- Conversation
- Lead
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
- App\Models\Contact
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
- App\Services\ModuleSettingsManager
- AppointmentController.php
- tsconfig.json Module
- lucide-react
- Call
- AutomationWorkflowController
- Illuminate\Database\Eloquent\Relations\HasMany
- 0001_01_01_000000_create_users_table Module
- Commercial2026ReadinessTest
- CallStatusEnum
- console.php
- Tests\TestCase
- 2026_11_18_000100_create_telephony_tables Module
- ReportsAnalyticsTest.php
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
- PaymentService.php
- pestphp/pest-plugin Module
- PatientEngagementService.php
- dependencies
- Call.php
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
- CallController.php
- ReportController.php
- Unit/ExampleTest Module
- autoload-dev Module
- extra Module
- x-backend-env
- SmsManager
- App\Services\ModuleSettingsManager
- Symfony\Component\HttpFoundation\Response
- InteractiveFlowCanvas.tsx
- UserFactory.php
- Enterprise2026UpgradesTest
- MedicalIntelligenceController.php
- scripts
- Phase0SecurityTest
- UserStatusEnum
- Laravel Application
- services
- Phase3LedgerTest.php
- mysql
- Laravel Application
- RoleEnum
- vite.config.ts
- app
- CampaignTypeEnum
- Payment
- bootstrap/app.php
- React + TypeScript + Vite
- App\Models\User
- queue
- Integration
- MessagingController
- 2026_12_17_000004_create_growth_and_inbox_tables.php
- HealthController
- Phase3GrowthAndInboxTest
- LeadPipelineService
- StatusBuilderController.php
- CampaignStatusEnum
- .processInteraction
- CallHoursRestrictionTest.php
- TelephonyAdapterInterface
- LeadController.php
- nginx
- DNCChecker
- ReceptionQueueController.php
- CreditNote
- 0001_01_01_000002_create_jobs_table.php
- BookingV4Controller.php
- LedgerController
- 0001_01_01_000001_create_cache_table.php
- RecordingCryptoService
- 2026_12_17_000002_create_lead_pipeline_tables.php
- ContactTest.php
- RoleAndPermissionSeeder
- 2026_11_19_000300_create_phase6_webhooks_tables.php
- VoiceReachInstallCommand.php
- Contact.php
- 2026_12_17_000003_add_refund_fields_to_credit_notes.php
- AIReceptionistFlowTest
- DeveloperApiTokenTest.php
- VoIPAdapterTest.php
- CompanyTest.php

## God Nodes (most connected - your core abstractions)
1. `User` - 71 edges
2. `Button` - 62 edges
3. `Contact` - 56 edges
4. `react` - 56 edges
5. `toPersianDigits()` - 53 edges
6. `TestCase` - 50 edges
7. `Card()` - 48 edges
8. `Campaign` - 47 edges
9. `Badge()` - 42 edges
10. `Call` - 40 edges

## Surprising Connections (you probably didn't know these)
- `{closure#1}()` --calls--> `RoleAndPermissionSeeder`  [INFERRED]
  backend/app/Http/Controllers/Api/V1/SetupController.php → backend/database/seeders/RoleAndPermissionSeeder.php
- `{closure#3}()` --references--> `Lead`  [EXTRACTED]
  backend/app/Http/Controllers/Api/V1/LeadController.php → backend/app/Models/Lead.php
- `{closure#4}()` --references--> `Lead`  [EXTRACTED]
  backend/app/Http/Controllers/Api/V1/LeadController.php → backend/app/Models/Lead.php
- `{closure#5}()` --references--> `Lead`  [EXTRACTED]
  backend/app/Http/Controllers/Api/V1/LeadController.php → backend/app/Models/Lead.php
- `{closure#2}()` --calls--> `OpenAICompatibleAdapter`  [INFERRED]
  backend/app/Providers/AppServiceProvider.php → backend/app/Services/AI/Adapters/OpenAICompatibleAdapter.php

## Import Cycles
- None detected.

## Communities (167 total, 68 thin omitted)

### Community 0 - "types/index.ts"
Cohesion: 0.07
Nodes (30): InteractiveFlowCanvas(), AIInteractionSimulation, ApiToken, Appointment, AuditLogItem, CallEvent, CallQueue, Campaign (+22 more)

### Community 1 - "Appointments & Audit Models"
Cohesion: 0.04
Nodes (23): AppointmentReminder, AuditLog, CallDisposition, CallEvent, CampaignWorkflow, CompanyProfile, ContactFile, DoNotCall (+15 more)

### Community 2 - "User"
Cohesion: 0.07
Nodes (8): User, AppointmentPolicy, BranchPolicy, CallPolicy, CampaignPolicy, ContactPolicy, {closure#1}(), {closure#2}()

### Community 3 - "Button"
Cohesion: 0.15
Nodes (52): InvoiceReceiptPrinter(), InvoiceReceiptPrinterProps, WebRtcSoftphoneBar(), DeleteButton(), OtpSettingsPanel(), SchedulerSettingsPanel(), Badge(), Button (+44 more)

### Community 4 - "LedgerService"
Cohesion: 0.13
Nodes (7): {closure#2}(), {closure#1}(), {closure#2}(), {closure#3}(), LedgerService, {closure#1}(), Money

### Community 5 - "Illuminate\Database\Eloquent\Relations\BelongsTo"
Cohesion: 0.04
Nodes (10): AccountingLog, CampaignCallLog, Cheque, ContactMerge, ConversationMessage, CreditNote, JournalEntry, JournalLine (+2 more)

### Community 6 - "App\Models\Appointment"
Cohesion: 0.20
Nodes (3): AppointmentController, {closure#20}(), {closure#21}()

### Community 7 - "App\Models\Invoice"
Cohesion: 0.18
Nodes (3): {closure#4}(), InvoiceController, InvoiceService

### Community 8 - "mysql"
Cohesion: 0.12
Nodes (16): MYSQL_DATABASE, MYSQL_PASSWORD, MYSQL_ROOT_PASSWORD, MYSQL_USER, interval, retries, test, timeout (+8 more)

### Community 11 - "Branch"
Cohesion: 0.10
Nodes (5): BranchController, CompanyController, DncController, Controller, Branch

### Community 12 - "Illuminate\Database\Eloquent\SoftDeletes"
Cohesion: 0.10
Nodes (12): ContactSourceEnum, CALL, CAMPAIGN, ONLINE, REFERRAL, WALK_IN, ContactStatusEnum, ACTIVE (+4 more)

### Community 14 - "Contact"
Cohesion: 0.08
Nodes (4): {closure#3}(), {closure#8}(), ContactController, Contact

### Community 17 - "AuthController"
Cohesion: 0.11
Nodes (4): AuthController, NotificationV4Controller, ReportController, TotpService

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
Cohesion: 0.14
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

### Community 28 - "App\Models\Contact"
Cohesion: 0.13
Nodes (3): ClinicalVisitController, {closure#23}(), Phase3CreditNoteTest

### Community 29 - "Illuminate\Http\JsonResponse"
Cohesion: 0.09
Nodes (5): BookingV4Controller, RoleController, SetupController, TreasurySettingsController, UserController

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
Nodes (10): AppServiceProvider, {closure#14}(), {closure#15}(), {closure#16}(), {closure#17}(), {closure#19}(), {closure#22}(), {closure#24}() (+2 more)

### Community 37 - "Illuminate\Support\Facades\Schema"
Cohesion: 0.11
Nodes (7): {closure#1}(), {closure#1}(), {closure#1}(), {closure#2}(), {closure#3}(), {closure#1}(), {closure#2}()

### Community 39 - "App\Services\ModuleSettingsManager"
Cohesion: 0.10
Nodes (3): ModuleSettingsController, PortalController, {closure#4}()

### Community 40 - "AppointmentController.php"
Cohesion: 0.21
Nodes (3): {closure#2}(), {closure#3}(), {closure#2}()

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
Cohesion: 0.06
Nodes (5): CallQueue, CampaignContact, Conversation, LedgerAccount, Staff

### Community 46 - "0001_01_01_000000_create_users_table Module"
Cohesion: 0.17
Nodes (9): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+1 more)

### Community 48 - "CallStatusEnum"
Cohesion: 0.13
Nodes (9): CallStatusEnum, ACTIVE, ENDED, FAILED, MISSED, ON_HOLD, RINGING, TRANSFERRED (+1 more)

### Community 50 - "Tests\TestCase"
Cohesion: 0.05
Nodes (7): {closure#1}(), Phase1IntegrityTest, Phase3LeadPipelineTest, Phase3ProductTest, SchedulerOtpSettingsTest, SecurityAuthorizationAuditTest, WebhookSignatureTest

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

### Community 57 - "Illuminate\Support\Facades\DB"
Cohesion: 0.11
Nodes (4): DeveloperController, Webhook, SafeWebhookUrl, WebhookDispatcherService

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

### Community 64 - "PaymentService.php"
Cohesion: 0.13
Nodes (6): {closure#2}(), {closure#3}(), {closure#1}(), {closure#2}(), {closure#3}(), ContactMergeService

### Community 65 - "pestphp/pest-plugin Module"
Cohesion: 0.29
Nodes (7): pestphp/pest-plugin, php-http/discovery, config, allow-plugins, optimize-autoloader, preferred-install, sort-packages

### Community 66 - "PatientEngagementService.php"
Cohesion: 0.05
Nodes (13): ProcessOverdueInvoicesCommand, SendNpsSurveysCommand, SendRetentionRecallsCommand, VoiceReachBackupCommand, VoiceReachHealthCommand, VoiceReachLicenseCommand, VoiceReachRestoreCommand, FeedbackController (+5 more)

### Community 67 - "dependencies"
Cohesion: 0.09
Nodes (23): dependencies, axios@^1.21.1, clsx@^2.1.1, framer-motion@^14.14.0, lucide-react@^1.73.0, react@^19.3.1, react-dom@^19.3.1, react-is@^19.3.1 (+15 more)

### Community 68 - "Call.php"
Cohesion: 0.10
Nodes (8): CallDirectionEnum, INBOUND, OUTBOUND, CallTypeEnum, CAMPAIGN, IVR, MANUAL, {closure#1}()

### Community 69 - "NoteTypeEnum Module"
Cohesion: 0.18
Nodes (5): NoteTypeEnum, FOLLOW_UP, NOTE, TASK, ContactNote

### Community 70 - "CampaignCallJob"
Cohesion: 0.18
Nodes (6): CampaignCallJob, RetryScheduler, CampaignRetryLogicTest, {closure#1}(), {closure#2}(), DNCEnforcementTest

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

### Community 78 - "autoload Module"
Cohesion: 0.40
Nodes (5): autoload, psr-4, App\\, Database\\Factories\\, Database\\Seeders\\

### Community 82 - "Illuminate\Foundation\Testing\RefreshDatabase"
Cohesion: 0.07
Nodes (12): AppointmentAvailabilityTest, BranchTest, CallWorkspaceTest, ContactImportTest, ExampleTest, FlowBuilderApiTest, InvoiceCalculationTest, ReceiptPrinterStagesTest (+4 more)

### Community 83 - "OpenAICompatibleAdapter"
Cohesion: 0.21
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
Cohesion: 0.21
Nodes (4): {closure#1}(), {closure#2}(), {closure#6}(), {closure#5}()

### Community 102 - "Symfony\Component\HttpFoundation\Response"
Cohesion: 0.17
Nodes (5): AuditActivity, EnsureValidLicenseMiddleware, RequestContextMiddleware, RequestTelemetryMiddleware, SecurityHeadersMiddleware

### Community 103 - "InteractiveFlowCanvas.tsx"
Cohesion: 0.33
Nodes (5): @xyflow/react@^13.0.3, FlowGraphEdge, FlowGraphNode, InteractiveFlowCanvasProps, @xyflow/react

### Community 108 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 110 - "UserStatusEnum"
Cohesion: 0.33
Nodes (4): UserStatusEnum, ACTIVE, INACTIVE, SUSPENDED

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
Cohesion: 0.18
Nodes (9): RoleEnum, ACCOUNTANT, BRANCH_MANAGER, CALL_AGENT, DEVELOPER, MARKETING, OWNER, RECEPTIONIST (+1 more)

### Community 117 - "vite.config.ts"
Cohesion: 0.20
Nodes (6): laravel-vite-plugin@^3.1, @tailwindcss/vite@^4.3.5, vite@^8.3.6, laravel-vite-plugin, @tailwindcss/vite, vite

### Community 118 - "app"
Cohesion: 0.25
Nodes (8): build, container_name, image, restart, volumes, context, dockerfile, app

### Community 119 - "CampaignTypeEnum"
Cohesion: 0.33
Nodes (4): CampaignTypeEnum, AUDIO, IVR, TTS

### Community 121 - "bootstrap/app.php"
Cohesion: 0.16
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 123 - "React + TypeScript + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + TypeScript + Vite

### Community 124 - "App\Models\User"
Cohesion: 0.11
Nodes (4): InvoicePolicy, LeadPolicy, UserPolicy, PermissionCatalogService

### Community 125 - "queue"
Cohesion: 0.33
Nodes (6): command, container_name, image, restart, volumes, queue

### Community 126 - "Integration"
Cohesion: 0.26
Nodes (3): VoipConfigController, Integration, TelephonyManager

### Community 127 - "MessagingController"
Cohesion: 0.15
Nodes (5): MessagingController, ReminderScheduler, MessageTemplateEngine, SmsManager, SMSAdapterTest

### Community 128 - "2026_12_17_000004_create_growth_and_inbox_tables.php"
Cohesion: 0.20
Nodes (7): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}()

### Community 132 - "StatusBuilderController.php"
Cohesion: 0.14
Nodes (3): FacilityProfileController, ObservabilityController, StatusBuilderController

### Community 134 - "CampaignStatusEnum"
Cohesion: 0.15
Nodes (7): CampaignStatusEnum, CANCELLED, COMPLETED, DRAFT, PAUSED, RUNNING, SCHEDULED

### Community 136 - "CallHoursRestrictionTest.php"
Cohesion: 0.19
Nodes (3): CallHoursValidator, CampaignEngine, CallHoursRestrictionTest

### Community 138 - "LeadController.php"
Cohesion: 0.20
Nodes (5): {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), LeadStage

### Community 140 - "nginx"
Cohesion: 0.29
Nodes (7): container_name, depends_on, image, ports, restart, volumes, nginx

### Community 144 - "CreditNote"
Cohesion: 0.20
Nodes (3): CreditNoteController, {closure#1}(), CreditNoteService

### Community 147 - "0001_01_01_000002_create_jobs_table.php"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 153 - "2026_12_17_000002_create_lead_pipeline_tables.php"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 155 - "RoleAndPermissionSeeder"
Cohesion: 0.15
Nodes (3): RoleAndPermissionSeeder, AuthTest, WebhookSystemTest

### Community 159 - "Contact.php"
Cohesion: 0.16
Nodes (4): {closure#2}(), ContactTag, {closure#1}(), HasOwnershipScope

## Knowledge Gaps
- **60 isolated node(s):** `ACTIVE`, `INACTIVE`, `SUSPENDED`, `ACCOUNTANT`, `BRANCH_MANAGER` (+55 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 946 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **68 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Contact` connect `Contact` to `PaymentService.php`, `Appointments & Audit Models`, `User`, `PatientEngagementService.php`, `Call.php`, `SmsManager`, `CampaignStatusEnum`, `App\Services\ModuleSettingsManager`, `ContactTest.php`, `Enterprise2026UpgradesTest`, `Phase3GrowthAndInboxTest`, `Illuminate\Database\Eloquent\SoftDeletes`, `Illuminate\Database\Eloquent\Relations\HasMany`, `ReceptionQueueController.php`, `Illuminate\Foundation\Testing\RefreshDatabase`, `Appointment`, `MessagingController`, `Contact.php`?**
  _High betweenness centrality (0.065) - this node is a cross-community bridge._
- **What connects `ACTIVE`, `INACTIVE`, `SUSPENDED` to the rest of the system?**
  _60 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `types/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07301587301587302 - nodes in this community are weakly interconnected._
- **Why does `User` connect `User` to `Appointments & Audit Models`, `AIReceptionistFlowTest`, `DeveloperApiTokenTest.php`, `VoIPAdapterTest.php`, `CompanyTest.php`, `ContactTest.php`, `UserFactory.php`, `CampaignCallJob`, `Illuminate\Database\Eloquent\Relations\HasMany`, `CallStatusEnum`, `Illuminate\Foundation\Testing\RefreshDatabase`, `ReportsAnalyticsTest.php`, `Appointment`, `RoleAndPermissionSeeder`, `Illuminate\Http\JsonResponse`, `VoiceReachInstallCommand.php`, `MessagingController`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Should `Appointments & Audit Models` be split into smaller, more focused modules?**
  _Cohesion score 0.04383854584335739 - nodes in this community are weakly interconnected._
- **Why does `Campaign` connect `Campaign` to `Appointments & Audit Models`, `User`, `Call.php`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `CampaignStatusEnum`, `CampaignCallJob.php`, `CallHoursRestrictionTest.php`, `CampaignCallJob`, `Call`, `Branch`, `Illuminate\Database\Eloquent\Relations\HasMany`, `DNCChecker`, `Appointment`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `User` be split into smaller, more focused modules?**
  _Cohesion score 0.07092198581560284 - nodes in this community are weakly interconnected._