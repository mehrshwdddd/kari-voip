# Graph Report - kari-voip  (2026-12-18)

## Corpus Check
- 444 files · ~185,198 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 41 file(s) not represented in the graph (top: (none) 22, .woff2 5, .css 3)

## Summary
- 2749 nodes · 6735 edges · 162 communities (95 shown, 67 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 155 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0db52cd9`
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
- ContactController.php
- Conversation
- Contact
- TotpService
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
- CallController.php
- tsconfig.node.json Module
- StatefulWorkflowEngineService
- AppServiceProvider Module
- Campaign
- AsteriskAdapter
- Illuminate\Support\Facades\Schema
- AppointmentController.php
- Lead
- Branch
- tsconfig.json Module
- SettingsPage.tsx
- Call
- AutomationWorkflowController
- Illuminate\Database\Eloquent\Relations\HasMany
- 0001_01_01_000000_create_users_table Module
- Symfony\Component\HttpFoundation\Response
- ReportsPage.tsx
- console.php
- Tests\TestCase
- 2026_11_18_000100_create_telephony_tables Module
- InitialSystemSeeder.php
- composer.json Module
- scripts Module
- 2026_11_15_070100_create_contacts_tables Module
- 2026_11_19_000100_create_campaigns_tables Module
- Illuminate\Support\Facades\DB
- Invoice
- require Module
- require-dev Module
- 2026_11_15_065804_create_permission_tables Module
- VoiceReach REST API v1 Reference Module
- IssabelAdapter
- .toMinor
- pestphp/pest-plugin Module
- PatientEngagementService
- dependencies
- Call.php
- NoteTypeEnum Module
- CampaignStatusEnum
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
- MessagingController
- ReportController.php
- Unit/ExampleTest Module
- autoload-dev Module
- extra Module
- x-backend-env
- SmsManager
- App\Services\ModuleSettingsManager
- ReceptionistWorkspacePage.tsx
- InteractiveFlowCanvas.tsx
- PaymentService.php
- Enterprise2026UpgradesTest
- MedicalIntelligenceController.php
- scripts
- Phase0SecurityTest
- VoiceReachInstallCommand.php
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
- 2026_12_17_000004_create_growth_and_inbox_tables.php
- App\Http\Controllers\Controller
- Phase3GrowthAndInboxTest
- LeadController.php
- StatusBuilderController.php
- LeadPipelineService
- .processInteraction
- CampaignEngine
- TelephonyAdapterInterface
- Phase3LedgerTest.php
- nginx
- DNCChecker
- App\Services\WebhookDispatcherService
- CreditNote
- Illuminate\Console\Command
- 0001_01_01_000002_create_jobs_table.php
- Phase1IntegrityTest
- InvoiceController.php
- .handle
- 0001_01_01_000001_create_cache_table.php
- BookingV4Controller.php
- Phase3CreditNoteTest
- 2026_12_17_000001_create_double_entry_ledger_tables.php
- HealthController.php
- 2026_11_19_000300_create_phase6_webhooks_tables.php
- AuthTest
- DNCEnforcementTest

## God Nodes (most connected - your core abstractions)
1. `User` - 71 edges
2. `Button` - 62 edges
3. `react` - 56 edges
4. `toPersianDigits()` - 53 edges
5. `Contact` - 51 edges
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

## Communities (162 total, 67 thin omitted)

### Community 0 - "types/index.ts"
Cohesion: 0.06
Nodes (38): InvoiceReceiptPrinterProps, InteractiveFlowCanvas(), CreditNoteItem, formatJalaliNumeric(), gregorianToJalali(), PERSIAN_MONTHS, AccountingLogEntry, AIInteractionSimulation (+30 more)

### Community 1 - "Appointments & Audit Models"
Cohesion: 0.05
Nodes (19): AppointmentReminder, AuditLog, CallDisposition, CallEvent, CampaignWorkflow, Cheque, CompanyProfile, ContactMerge (+11 more)

### Community 2 - "User"
Cohesion: 0.07
Nodes (8): User, AppointmentPolicy, BranchPolicy, CallPolicy, CampaignPolicy, ContactPolicy, {closure#1}(), {closure#2}()

### Community 3 - "Button"
Cohesion: 0.18
Nodes (45): InvoiceReceiptPrinter(), WebRtcSoftphoneBar(), DeleteButton(), DEFAULT_FORM, OtpForm, OtpSettingsPanel(), SchedulerSettingsPanel(), Badge() (+37 more)

### Community 5 - "Illuminate\Database\Eloquent\Relations\BelongsTo"
Cohesion: 0.05
Nodes (9): AccountingLog, CampaignCallLog, ContactFile, ConversationMessage, CreditNote, IvrSession, JournalLine, LeadActivity (+1 more)

### Community 6 - "App\Models\Appointment"
Cohesion: 0.21
Nodes (3): AppointmentController, {closure#20}(), {closure#21}()

### Community 8 - "mysql"
Cohesion: 0.12
Nodes (16): MYSQL_DATABASE, MYSQL_PASSWORD, MYSQL_ROOT_PASSWORD, MYSQL_USER, interval, retries, test, timeout (+8 more)

### Community 11 - "Illuminate\Http\Request"
Cohesion: 0.12
Nodes (4): AuthController, LedgerController, NotificationV4Controller, ReportController

### Community 12 - "Illuminate\Database\Eloquent\SoftDeletes"
Cohesion: 0.10
Nodes (12): ContactSourceEnum, CALL, CAMPAIGN, ONLINE, REFERRAL, WALK_IN, ContactStatusEnum, ACTIVE (+4 more)

### Community 14 - "ContactController.php"
Cohesion: 0.12
Nodes (3): {closure#3}(), {closure#8}(), ContactMergeService

### Community 16 - "Contact"
Cohesion: 0.11
Nodes (4): {closure#2}(), Contact, {closure#1}(), HasOwnershipScope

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
Cohesion: 0.14
Nodes (22): ContextMenu(), ContextMenuItem, ContextMenuProps, DeleteButtonProps, FileUpload(), FileUploadProps, DockItem, MenuDock() (+14 more)

### Community 27 - "react"
Cohesion: 0.09
Nodes (31): ActionItem, CommandPalette(), AppLayout(), Header(), MobileBottomDock(), NavItemConfig, PRESENCE_OPTIONS, Sidebar() (+23 more)

### Community 29 - "Illuminate\Http\JsonResponse"
Cohesion: 0.10
Nodes (4): BookingV4Controller, ContactController, RoleController, UserController

### Community 30 - "App.tsx"
Cohesion: 0.08
Nodes (35): AIReceptionistPage, App(), AppointmentsPage, BranchesPage, CallsHistoryPage, CampaignDetailPage, CampaignsPage, ContactProfilePage (+27 more)

### Community 31 - "CallController.php"
Cohesion: 0.08
Nodes (3): VoipWebhookController, {closure#18}(), {closure#19}()

### Community 32 - "tsconfig.node.json Module"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 33 - "StatefulWorkflowEngineService"
Cohesion: 0.13
Nodes (4): TaskController, {closure#1}(), {closure#2}(), StatefulWorkflowEngineService

### Community 34 - "AppServiceProvider Module"
Cohesion: 0.06
Nodes (8): AppServiceProvider, {closure#14}(), {closure#15}(), {closure#16}(), {closure#17}(), {closure#22}(), {closure#25}(), {closure#26}()

### Community 37 - "Illuminate\Support\Facades\Schema"
Cohesion: 0.11
Nodes (7): {closure#1}(), {closure#1}(), {closure#1}(), {closure#2}(), {closure#3}(), {closure#1}(), {closure#2}()

### Community 38 - "AppointmentController.php"
Cohesion: 0.15
Nodes (5): {closure#2}(), {closure#3}(), {closure#2}(), ReceptionQueueController, {closure#2}()

### Community 40 - "Branch"
Cohesion: 0.11
Nodes (5): BranchController, CompanyController, DncController, Controller, Branch

### Community 41 - "tsconfig.json Module"
Cohesion: 0.14
Nodes (13): compilerOptions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+5 more)

### Community 42 - "SettingsPage.tsx"
Cohesion: 0.12
Nodes (7): INTERVAL_OPTIONS, SchedulerForm, SchedulerTaskDefinition, TASKS, VoipWizardModalProps, Company, VoipIntegration

### Community 43 - "Call"
Cohesion: 0.05
Nodes (17): CallAnswered, CallEnded, CallMissed, CallRecorded, CallStarted, CallTransferred, CampaignCallCompleted, CampaignCallStarted (+9 more)

### Community 45 - "Illuminate\Database\Eloquent\Relations\HasMany"
Cohesion: 0.06
Nodes (5): CallQueue, CampaignContact, Conversation, JournalEntry, Staff

### Community 46 - "0001_01_01_000000_create_users_table Module"
Cohesion: 0.17
Nodes (9): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+1 more)

### Community 47 - "Symfony\Component\HttpFoundation\Response"
Cohesion: 0.06
Nodes (11): AuditActivity, EnsureValidLicenseMiddleware, RequestContextMiddleware, RequestTelemetryMiddleware, SecurityHeadersMiddleware, LicenseVerifierService, RecordingCryptoService, {closure#1}() (+3 more)

### Community 48 - "ReportsPage.tsx"
Cohesion: 0.12
Nodes (20): IdentityKind, IranianIdentityInput(), IranianIdentityInputProps, isValidIranianNationalId(), normalize(), PLACEHOLDERS, validateIranianIdentity(), JalaliDatePicker() (+12 more)

### Community 49 - "console.php"
Cohesion: 0.08
Nodes (3): ObservabilityController, {closure#11}(), {closure#5}()

### Community 50 - "Tests\TestCase"
Cohesion: 0.06
Nodes (8): {closure#1}(), Phase2ReadinessTest, Phase3LeadPipelineTest, Phase3ProductTest, SchedulerOtpSettingsTest, SecurityAuthorizationAuditTest, SMSAdapterTest, WebhookSignatureTest

### Community 51 - "2026_11_18_000100_create_telephony_tables Module"
Cohesion: 0.20
Nodes (7): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}()

### Community 52 - "InitialSystemSeeder.php"
Cohesion: 0.08
Nodes (6): ContactTag, DoNotCall, InvoiceItem, MessageLog, StaffSchedule, InitialSystemSeeder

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
Cohesion: 0.12
Nodes (3): DeveloperController, Webhook, SafeWebhookUrl

### Community 58 - "Invoice"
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

### Community 64 - ".toMinor"
Cohesion: 0.21
Nodes (8): {closure#1}(), {closure#3}(), {closure#1}(), {closure#2}(), Money, {closure#1}(), {closure#2}(), {closure#3}()

### Community 65 - "pestphp/pest-plugin Module"
Cohesion: 0.29
Nodes (7): pestphp/pest-plugin, php-http/discovery, config, allow-plugins, optimize-autoloader, preferred-install, sort-packages

### Community 67 - "dependencies"
Cohesion: 0.09
Nodes (22): dependencies, axios@^1.21.1, clsx@^2.1.1, framer-motion@^14.14.0, lucide-react@^1.73.0, react@^19.3.1, react-dom@^19.3.1, react-is@^19.3.1 (+14 more)

### Community 68 - "Call.php"
Cohesion: 0.08
Nodes (16): CallDirectionEnum, INBOUND, OUTBOUND, CallStatusEnum, ACTIVE, ENDED, FAILED, MISSED (+8 more)

### Community 69 - "NoteTypeEnum Module"
Cohesion: 0.18
Nodes (5): NoteTypeEnum, FOLLOW_UP, NOTE, TASK, ContactNote

### Community 70 - "CampaignStatusEnum"
Cohesion: 0.18
Nodes (7): CampaignStatusEnum, CANCELLED, COMPLETED, DRAFT, PAUSED, RUNNING, SCHEDULED

### Community 72 - ".oxlintrc.json Module"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 73 - "environment"
Cohesion: 0.29
Nodes (24): environment, APP_DEBUG, APP_ENV, BROADCAST_CONNECTION, CACHE_STORE, DB_CONNECTION, DB_DATABASE, DB_HOST (+16 more)

### Community 74 - "LedgerPage.tsx"
Cohesion: 0.15
Nodes (10): ACCOUNT_TYPE_LABELS, DraftLine, emptyLine(), JournalEntry, JournalLine, LedgerAccount, PaginatedResponse, REFERENCE_LABELS (+2 more)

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
Cohesion: 0.04
Nodes (22): RoleAndPermissionSeeder, AIReceptionistFlowTest, AppointmentAvailabilityTest, BranchTest, CallHoursRestrictionTest, CallWorkspaceTest, CampaignRetryLogicTest, CompanyTest (+14 more)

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
Cohesion: 0.16
Nodes (5): ReminderScheduler, {closure#2}(), {closure#6}(), MessageTemplateEngine, SmsManager

### Community 101 - "App\Services\ModuleSettingsManager"
Cohesion: 0.11
Nodes (4): ModuleSettingsController, PortalController, SchedulerSettingsService, {closure#4}()

### Community 102 - "ReceptionistWorkspacePage.tsx"
Cohesion: 0.16
Nodes (12): WebRtcSoftphoneBarProps, Channel, channelLabels, channelTone, Conversation, InboxContact, InboxMessage, useCallSocket() (+4 more)

### Community 103 - "InteractiveFlowCanvas.tsx"
Cohesion: 0.33
Nodes (5): @xyflow/react@^13.0.3, FlowGraphEdge, FlowGraphNode, InteractiveFlowCanvasProps, @xyflow/react

### Community 108 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 110 - "VoiceReachInstallCommand.php"
Cohesion: 0.15
Nodes (5): UserStatusEnum, ACTIVE, INACTIVE, SUSPENDED, UserFactory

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
Cohesion: 0.09
Nodes (10): RoleEnum, ACCOUNTANT, BRANCH_MANAGER, CALL_AGENT, DEVELOPER, MARKETING, OWNER, RECEPTIONIST (+2 more)

### Community 117 - "vite.config.ts"
Cohesion: 0.20
Nodes (6): laravel-vite-plugin@^3.1, @tailwindcss/vite@^4.3.5, vite@^8.3.6, laravel-vite-plugin, @tailwindcss/vite, vite

### Community 118 - "app"
Cohesion: 0.25
Nodes (8): build, container_name, image, restart, volumes, context, dockerfile, app

### Community 119 - "Campaign.php"
Cohesion: 0.17
Nodes (4): CampaignTypeEnum, AUDIO, IVR, TTS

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

### Community 128 - "2026_12_17_000004_create_growth_and_inbox_tables.php"
Cohesion: 0.20
Nodes (7): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}()

### Community 129 - "App\Http\Controllers\Controller"
Cohesion: 0.08
Nodes (4): FacilityProfileController, PaymentGatewayController, {closure#1}(), SetupController

### Community 131 - "LeadController.php"
Cohesion: 0.20
Nodes (5): {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), LeadStage

### Community 135 - ".processInteraction"
Cohesion: 0.17
Nodes (3): AIAdapterInterface, IVRFlowEngine, VoiceGuardrailService

### Community 140 - "nginx"
Cohesion: 0.29
Nodes (7): container_name, depends_on, image, ports, restart, volumes, nginx

### Community 144 - "CreditNote"
Cohesion: 0.20
Nodes (3): CreditNoteController, {closure#1}(), CreditNoteService

### Community 145 - "Illuminate\Console\Command"
Cohesion: 0.13
Nodes (8): ProcessOverdueInvoicesCommand, SendNpsSurveysCommand, SendRetentionRecallsCommand, VoiceReachBackupCommand, VoiceReachHealthCommand, VoiceReachInstallCommand, VoiceReachLicenseCommand, VoiceReachRestoreCommand

### Community 147 - "0001_01_01_000002_create_jobs_table.php"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 154 - "2026_12_17_000001_create_double_entry_ledger_tables.php"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

## Knowledge Gaps
- **60 isolated node(s):** `ACTIVE`, `INACTIVE`, `SUSPENDED`, `ACCOUNTANT`, `BRANCH_MANAGER` (+55 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 940 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **67 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Contact` connect `Contact` to `Appointments & Audit Models`, `User`, `Phase3GrowthAndInboxTest`, `App\Services\ModuleSettingsManager`, `AppointmentController.php`, `PaymentService.php`, `Illuminate\Database\Eloquent\SoftDeletes`, `ContactController.php`, `Illuminate\Foundation\Testing\RefreshDatabase`, `Tests\TestCase`, `InitialSystemSeeder.php`, `MessagingController`, `Campaign.php`, `ContactTest.php`, `Invoice`, `Illuminate\Http\JsonResponse`, `CampaignController.php`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **What connects `ACTIVE`, `INACTIVE`, `SUSPENDED` to the rest of the system?**
  _60 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `types/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06262626262626263 - nodes in this community are weakly interconnected._
- **Why does `User` connect `User` to `Appointments & Audit Models`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `Illuminate\Database\Eloquent\Relations\HasMany`, `VoiceReachInstallCommand.php`, `Illuminate\Foundation\Testing\RefreshDatabase`, `Tests\TestCase`, `InitialSystemSeeder.php`, `ContactTest.php`, `Invoice`, `Illuminate\Http\JsonResponse`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Should `Appointments & Audit Models` be split into smaller, more focused modules?**
  _Cohesion score 0.05200341005967604 - nodes in this community are weakly interconnected._
- **Why does `Campaign` connect `Campaign` to `Appointments & Audit Models`, `User`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `CampaignStatusEnum`, `Branch`, `CampaignEngine`, `Call`, `Illuminate\Database\Eloquent\Relations\HasMany`, `DNCChecker`, `Illuminate\Foundation\Testing\RefreshDatabase`, `InitialSystemSeeder.php`, `.handle`, `Campaign.php`, `Invoice`, `CampaignController.php`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Should `User` be split into smaller, more focused modules?**
  _Cohesion score 0.0730804810360777 - nodes in this community are weakly interconnected._