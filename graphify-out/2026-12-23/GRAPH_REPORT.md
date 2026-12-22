# Graph Report - kari-voip  (2026-12-23)

## Corpus Check
- 454 files · ~192,632 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 41 file(s) not represented in the graph (top: (none) 22, .woff2 5, .css 3)

## Summary
- 2909 nodes · 7279 edges · 199 communities (95 shown, 104 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 173 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2a5ccb8e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- types/index.ts
- Appointments & Audit Models
- .allowsBranch
- Button
- .toMinor
- Illuminate\Database\Eloquent\Relations\BelongsTo
- Illuminate\Http\JsonResponse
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
- Illuminate\Http\Request
- with
- Commercial Database Migrations
- frontend/package.json
- CampaignOutcomeEnum
- AI Receptionist & SMS Adapters
- Backend Build & Tooling
- TypeScript Compiler Config
- ReportsPage.tsx
- GenericSipAdapter
- react
- Phase3CreditNoteTest
- DataScope
- App.tsx
- Illuminate\Database\Schema\Blueprint
- tsconfig.node.json Module
- StatefulWorkflowEngineService
- AppServiceProvider Module
- Campaign
- AsteriskAdapter
- Illuminate\Support\Facades\Schema
- CampaignCallJob.php
- .hasExplicitAllScope
- UserProfileController.php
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
- Illuminate\Support\Facades\DB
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
- Carbon\CarbonInterface
- Phase3LeadPipelineTest
- .oxlintrc.json Module
- environment
- LedgerPage.tsx
- backend/README.md
- 2026_11_28_000400_add_enterprise_composite_indexes.php
- BookingEngineV4Service.php
- autoload Module
- PatientEngagementService
- Illuminate\Foundation\Testing\RefreshDatabase
- Lead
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
- UserFactory.php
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
- LeadPolicy
- bootstrap/app.php
- React + TypeScript + Vite
- App\Models\User
- queue
- Controller
- SmsManager
- 2026_12_17_000004_create_growth_and_inbox_tables.php
- Phase1IntegrityTest
- Phase3GrowthAndInboxTest
- WebhookDispatcherService
- StatusBuilderController.php
- SetupWizardTest
- DNCEnforcementTest.php
- TelephonyAdapterInterface
- ConcurrentSessionMiddleware.php
- nginx
- DNCChecker
- ReceptionQueueController.php
- CallEnded
- AccountLockoutMiddleware
- TotpService
- RoleController.php
- PermissionCatalogService
- LedgerController
- InboxPage.tsx
- 2026_12_17_000002_create_lead_pipeline_tables.php
- CallStarted
- User
- DtmfReceived
- CreditNote
- AppointmentPolicy
- Contact.php
- 2026_12_17_000003_add_refund_fields_to_credit_notes.php
- 2026_12_17_000001_create_double_entry_ledger_tables.php
- DoNotCall
- ContactMerge
- VoIPAdapterTest.php
- InvoiceItem
- SafeWebhookUrl
- 2026_12_17_000005_add_sms_consent_to_contacts.php
- 2026_12_22_000001_make_payment_invoice_nullable_for_wallet_topups.php
- SchedulerOtpSettingsTest
- Phase2ReadinessTest
- scripts

## God Nodes (most connected - your core abstractions)
1. `Contact` - 79 edges
2. `Button` - 62 edges
3. `react` - 56 edges
4. `toPersianDigits()` - 53 edges
5. `Card()` - 48 edges
6. `TestCase` - 44 edges
7. `User` - 42 edges
8. `Badge()` - 42 edges
9. `Input` - 40 edges
10. `lucide-react` - 38 edges

## Surprising Connections (you probably didn't know these)
- `{closure#1}()` --calls--> `RoleAndPermissionSeeder`  [INFERRED]
  backend/app/Http/Controllers/Api/V1/SetupController.php → backend/database/seeders/RoleAndPermissionSeeder.php
- `{closure#23}()` --references--> `Contact`  [EXTRACTED]
  backend/app/Providers/AppServiceProvider.php → backend/app/Models/Contact.php
- `{closure#2}()` --calls--> `OpenAICompatibleAdapter`  [INFERRED]
  backend/app/Providers/AppServiceProvider.php → backend/app/Services/AI/Adapters/OpenAICompatibleAdapter.php
- `BookingV4Controller` --references--> `InvoiceService`  [EXTRACTED]
  backend/app/Http/Controllers/Api/V1/BookingV4Controller.php → backend/app/Services/Billing/InvoiceService.php
- `InvoiceController` --references--> `SmsManager`  [EXTRACTED]
  backend/app/Http/Controllers/Api/V1/InvoiceController.php → backend/app/Services/Messaging/SmsManager.php

## Import Cycles
- None detected.

## Communities (199 total, 104 thin omitted)

### Community 0 - "types/index.ts"
Cohesion: 0.06
Nodes (36): WebRtcSoftphoneBarProps, FlowGraphEdge, FlowGraphNode, InteractiveFlowCanvas(), InteractiveFlowCanvasProps, useCallSocket(), UseCallSocketOptions, AIInteractionSimulation (+28 more)

### Community 1 - "Appointments & Audit Models"
Cohesion: 0.05
Nodes (20): AppointmentReminder, AuditLog, CallDisposition, CallEvent, CampaignWorkflow, CompanyProfile, ContactList, Holiday (+12 more)

### Community 3 - "Button"
Cohesion: 0.23
Nodes (39): InvoiceReceiptPrinter(), WebRtcSoftphoneBar(), DeleteButton(), OtpSettingsPanel(), SchedulerSettingsPanel(), Badge(), Button, Card() (+31 more)

### Community 4 - ".toMinor"
Cohesion: 0.06
Nodes (15): {closure#2}(), {closure#1}(), {closure#2}(), {closure#3}(), LedgerService, {closure#1}(), {closure#1}(), {closure#2}() (+7 more)

### Community 5 - "Illuminate\Database\Eloquent\Relations\BelongsTo"
Cohesion: 0.05
Nodes (10): AccountingLog, CampaignCallLog, Cheque, ContactFile, ConversationMessage, IvrSession, JournalLine, LeadActivity (+2 more)

### Community 6 - "Illuminate\Http\JsonResponse"
Cohesion: 0.09
Nodes (4): AppointmentController, BookingV4Controller, CompanyController, AppointmentCancellationService

### Community 7 - "App\Models\Invoice"
Cohesion: 0.12
Nodes (5): CreditNoteController, {closure#4}(), InvoiceController, CreditNoteService, InvoiceService

### Community 8 - "mysql"
Cohesion: 0.12
Nodes (16): MYSQL_DATABASE, MYSQL_PASSWORD, MYSQL_ROOT_PASSWORD, MYSQL_USER, interval, retries, test, timeout (+8 more)

### Community 11 - "Branch"
Cohesion: 0.16
Nodes (3): BranchController, Branch, BranchPolicy

### Community 12 - "Illuminate\Database\Eloquent\SoftDeletes"
Cohesion: 0.12
Nodes (11): ContactSourceEnum, CALL, CAMPAIGN, ONLINE, REFERRAL, WALK_IN, ContactStatusEnum, ACTIVE (+3 more)

### Community 16 - "react"
Cohesion: 0.16
Nodes (30): InvoiceReceiptPrinterProps, DEFAULT_FORM, OtpForm, BadgeProps, ButtonProps, CardProps, EmptyStateProps, InputProps (+22 more)

### Community 17 - "Illuminate\Http\Request"
Cohesion: 0.06
Nodes (4): AuthController, LeadController, PortalController, ReportController

### Community 18 - "with"
Cohesion: 0.09
Nodes (26): defaults, runs-on, steps, run, defaults, runs-on, steps, jobs (+18 more)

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
Cohesion: 0.12
Nodes (3): GhasedakAdapter, KavenegarAdapter, SmsAdapterInterface

### Community 23 - "Backend Build & Tooling"
Cohesion: 0.17
Nodes (15): devDependencies, concurrently@^10.0.3, tailwindcss@^4.0.0, @tailwindcss/vite@^4.0.0, vite@^8.0.0, tailwindcss, @tailwindcss/vite, vite (+7 more)

### Community 24 - "TypeScript Compiler Config"
Cohesion: 0.10
Nodes (20): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+12 more)

### Community 25 - "ReportsPage.tsx"
Cohesion: 0.15
Nodes (13): ContextMenu(), ContextMenuItem, ContextMenuProps, JalaliDatePicker(), JalaliDatePickerProps, jalaliDayNumFormatter, jalaliFormatter, jalaliMonthFormatter (+5 more)

### Community 27 - "react"
Cohesion: 0.07
Nodes (44): ActionItem, CommandPalette(), DeleteButtonProps, FileUpload(), FileUploadProps, DockItem, MenuDock(), MenuDockProps (+36 more)

### Community 29 - "DataScope"
Cohesion: 0.09
Nodes (5): {closure#1}(), {closure#2}(), ClinicalResourceController, TreasurySettingsController, DataScope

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
Cohesion: 0.21
Nodes (3): {closure#1}(), {closure#2}(), StatefulWorkflowEngineService

### Community 34 - "AppServiceProvider Module"
Cohesion: 0.05
Nodes (13): ContactObserver, AppServiceProvider, {closure#14}(), {closure#15}(), {closure#16}(), {closure#17}(), {closure#18}(), {closure#19}() (+5 more)

### Community 37 - "Illuminate\Support\Facades\Schema"
Cohesion: 0.09
Nodes (9): {closure#1}(), {closure#2}(), {closure#1}(), {closure#2}(), {closure#3}(), {closure#1}(), {closure#1}(), {closure#1}() (+1 more)

### Community 38 - "CampaignCallJob.php"
Cohesion: 0.14
Nodes (5): CampaignCallJob, DispatchWebhookJob, SendSmsJob, {closure#1}(), {closure#2}()

### Community 41 - "tsconfig.json Module"
Cohesion: 0.14
Nodes (13): compilerOptions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+5 more)

### Community 42 - "SettingsPage.tsx"
Cohesion: 0.12
Nodes (6): INTERVAL_OPTIONS, SchedulerForm, SchedulerTaskDefinition, TASKS, Company, VoipIntegration

### Community 43 - "Call"
Cohesion: 0.13
Nodes (5): CallMissed, CallRecorded, CallTransferred, CampaignCallCompleted, CampaignCallStarted

### Community 44 - "AutomationWorkflowController"
Cohesion: 0.11
Nodes (3): AutomationWorkflowController, ClinicalVisitController, StatefulWorkflowController

### Community 45 - "Illuminate\Database\Eloquent\Relations\HasMany"
Cohesion: 0.05
Nodes (6): CallQueue, CampaignContact, Conversation, JournalEntry, LedgerAccount, Staff

### Community 46 - "0001_01_01_000000_create_users_table Module"
Cohesion: 0.17
Nodes (9): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+1 more)

### Community 48 - "CallStatusEnum"
Cohesion: 0.20
Nodes (8): CallStatusEnum, ACTIVE, ENDED, FAILED, MISSED, ON_HOLD, RINGING, TRANSFERRED

### Community 50 - "InitialSystemSeeder.php"
Cohesion: 0.09
Nodes (4): {closure#3}(), {closure#2}(), {closure#1}(), Phase3ProductTest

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

### Community 58 - "Appointment"
Cohesion: 0.10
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

### Community 65 - "pestphp/pest-plugin Module"
Cohesion: 0.29
Nodes (7): pestphp/pest-plugin, php-http/discovery, config, allow-plugins, optimize-autoloader, preferred-install, sort-packages

### Community 66 - "Illuminate\Console\Command"
Cohesion: 0.13
Nodes (7): ProcessOverdueInvoicesCommand, SetupTokenCommand, VoiceReachBackupCommand, VoiceReachHealthCommand, VoiceReachInstallCommand, VoiceReachLicenseCommand, VoiceReachRestoreCommand

### Community 67 - "dependencies"
Cohesion: 0.09
Nodes (23): dependencies, axios@^1.21.1, clsx@^2.1.1, framer-motion@^14.14.0, lucide-react@^1.73.0, react@^19.3.1, react-dom@^19.3.1, react-is@^19.3.1 (+15 more)

### Community 68 - "Call.php"
Cohesion: 0.09
Nodes (10): CallDirectionEnum, INBOUND, OUTBOUND, CallTypeEnum, CAMPAIGN, IVR, MANUAL, {closure#1}() (+2 more)

### Community 69 - "NoteTypeEnum Module"
Cohesion: 0.18
Nodes (5): NoteTypeEnum, FOLLOW_UP, NOTE, TASK, ContactNote

### Community 71 - "Phase3LeadPipelineTest"
Cohesion: 0.11
Nodes (3): Phase3LeadPipelineTest, SecurityAuthorizationAuditTest, WebhookSignatureTest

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

### Community 81 - "PatientEngagementService"
Cohesion: 0.21
Nodes (4): SendNpsSurveysCommand, SendRetentionRecallsCommand, FeedbackController, PatientEngagementService

### Community 82 - "Illuminate\Foundation\Testing\RefreshDatabase"
Cohesion: 0.05
Nodes (20): {closure#1}(), RoleAndPermissionSeeder, AIReceptionistFlowTest, AppointmentAvailabilityTest, BranchTest, CallWorkspaceTest, CampaignRetryLogicTest, CompanyTest (+12 more)

### Community 83 - "Lead"
Cohesion: 0.05
Nodes (14): {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), Lead, LeadStage, {closure#2}(), OpenAICompatibleAdapter (+6 more)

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

### Community 102 - "Symfony\Component\HttpFoundation\Response"
Cohesion: 0.15
Nodes (5): AuditActivity, EnsureValidLicenseMiddleware, RequestContextMiddleware, RequestTelemetryMiddleware, SecurityHeadersMiddleware

### Community 107 - "App\Http\Controllers\Controller"
Cohesion: 0.06
Nodes (7): FacilityProfileController, HealthController, MedicalIntelligenceController, ModuleSettingsController, ObservabilityController, PaymentGatewayController, SetupController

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
Cohesion: 0.18
Nodes (9): RoleEnum, ACCOUNTANT, BRANCH_MANAGER, CALL_AGENT, DEVELOPER, MARKETING, OWNER, RECEPTIONIST (+1 more)

### Community 117 - "vite.config.ts"
Cohesion: 0.20
Nodes (6): laravel-vite-plugin@^3.1, @tailwindcss/vite@^4.3.5, vite@^8.3.6, laravel-vite-plugin, @tailwindcss/vite, vite

### Community 118 - "app"
Cohesion: 0.25
Nodes (8): build, container_name, image, restart, volumes, context, dockerfile, app

### Community 119 - "Campaign"
Cohesion: 0.10
Nodes (5): CampaignTypeEnum, AUDIO, IVR, TTS, Campaign

### Community 121 - "bootstrap/app.php"
Cohesion: 0.16
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 123 - "React + TypeScript + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + TypeScript + Vite

### Community 124 - "App\Models\User"
Cohesion: 0.16
Nodes (3): CampaignPolicy, InvoicePolicy, UserPolicy

### Community 125 - "queue"
Cohesion: 0.33
Nodes (6): command, container_name, image, restart, volumes, queue

### Community 126 - "Controller"
Cohesion: 0.33
Nodes (3): VoipConfigController, Controller, TelephonyManager

### Community 127 - "SmsManager"
Cohesion: 0.07
Nodes (8): MessagingController, SmsV4Controller, {closure#1}(), {closure#1}(), {closure#2}(), {closure#6}(), MessageTemplateEngine, SmsManager

### Community 128 - "2026_12_17_000004_create_growth_and_inbox_tables.php"
Cohesion: 0.20
Nodes (7): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}()

### Community 136 - "DNCEnforcementTest.php"
Cohesion: 0.11
Nodes (11): CampaignStatusEnum, CANCELLED, COMPLETED, DRAFT, PAUSED, RUNNING, SCHEDULED, CallHoursValidator (+3 more)

### Community 140 - "nginx"
Cohesion: 0.29
Nodes (7): container_name, depends_on, image, ports, restart, volumes, nginx

### Community 141 - "DNCChecker"
Cohesion: 0.18
Nodes (4): DncController, {closure#25}(), {closure#26}(), DNCChecker

### Community 143 - "ReceptionQueueController.php"
Cohesion: 0.19
Nodes (5): {closure#2}(), {closure#1}(), {closure#2}(), ReceptionQueueController, ReminderScheduler

### Community 152 - "InboxPage.tsx"
Cohesion: 0.29
Nodes (6): Channel, channelLabels, channelTone, Conversation, InboxContact, InboxMessage

### Community 153 - "2026_12_17_000002_create_lead_pipeline_tables.php"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 155 - "User"
Cohesion: 0.10
Nodes (8): UserStatusEnum, ACTIVE, INACTIVE, SUSPENDED, User, {closure#1}(), {closure#2}(), AuthTest

### Community 159 - "Contact.php"
Cohesion: 0.11
Nodes (10): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#6}(), {closure#7}(), ContactTag, RecordingCryptoService (+2 more)

### Community 161 - "2026_12_17_000001_create_double_entry_ledger_tables.php"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 172 - "scripts"
Cohesion: 0.67
Nodes (3): scripts, build, dev

## Knowledge Gaps
- **60 isolated node(s):** `ACTIVE`, `INACTIVE`, `SUSPENDED`, `ACCOUNTANT`, `BRANCH_MANAGER` (+55 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 940 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **104 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Contact` connect `Contact` to `Appointments & Audit Models`, `.allowsBranch`, `Phase3GrowthAndInboxTest`, `.toMinor`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `CampaignController.php`, `App\Models\Invoice`, `Illuminate\Database\Eloquent\SoftDeletes`, `ContactController.php`, `ReceptionQueueController.php`, `Illuminate\Http\Request`, `DataScope`, `Contact.php`, `AppServiceProvider Module`, `.hasExplicitAllScope`, `AutomationWorkflowController`, `Illuminate\Database\Eloquent\Relations\HasMany`, `InitialSystemSeeder.php`, `Appointment`, `Carbon\CarbonInterface`, `Illuminate\Foundation\Testing\RefreshDatabase`, `CallController.php`, `ReportController.php`, `SmsComplianceGuard`, `Campaign`, `PatientEngagementService.php`, `SmsManager`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._
- **What connects `ACTIVE`, `INACTIVE`, `SUSPENDED` to the rest of the system?**
  _60 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `types/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06201550387596899 - nodes in this community are weakly interconnected._
- **Why does `User` connect `User` to `Appointments & Audit Models`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `UserProfileController.php`, `UserFactory.php`, `DNCEnforcementTest.php`, `Branch`, `Illuminate\Database\Eloquent\Relations\HasMany`, `Illuminate\Foundation\Testing\RefreshDatabase`, `ReportsAnalyticsTest.php`, `Appointment`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `Appointments & Audit Models` be split into smaller, more focused modules?**
  _Cohesion score 0.05413469735720375 - nodes in this community are weakly interconnected._
- **Why does `Campaign` connect `Campaign` to `Appointments & Audit Models`, `Campaign`, `Carbon\CarbonInterface`, `DNCEnforcementTest.php`, `Call`, `DNCChecker`, `Illuminate\Foundation\Testing\RefreshDatabase`, `Appointment`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **Should `.toMinor` be split into smaller, more focused modules?**
  _Cohesion score 0.06453028972783142 - nodes in this community are weakly interconnected._