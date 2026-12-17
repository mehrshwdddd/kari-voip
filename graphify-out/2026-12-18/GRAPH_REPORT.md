# Graph Report - kari-voip  (2026-12-18)

## Corpus Check
- 425 files · ~178,135 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 39 file(s) not represented in the graph (top: (none) 22, .woff2 5, .css 3)

## Summary
- 2606 nodes · 6385 edges · 153 communities (93 shown, 60 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 142 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `313f9f1e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- types/index.ts
- Appointments & Audit Models
- User
- Button
- .toMinor
- Illuminate\Database\Eloquent\Relations\BelongsTo
- App\Models\Appointment
- App\Models\Invoice
- mysql
- api.php
- IvrFlowController
- Lead
- Illuminate\Database\Eloquent\SoftDeletes
- Call
- App\Models\Contact
- Symfony\Component\HttpFoundation\Response
- App\Models\Invoice
- AuthController.php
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
- Illuminate\Database\Migrations\Migration
- IVRFlowEngine.php
- CallStatusEnum
- JournalEntry
- tsconfig.json Module
- SettingsPage.tsx
- Call
- AutomationWorkflowController
- Illuminate\Database\Eloquent\Relations\HasMany
- 0001_01_01_000000_create_users_table Module
- Commercial2026ReadinessTest
- Illuminate\Support\Facades\Cache
- console.php
- Tests\TestCase
- 2026_11_18_000100_create_telephony_tables Module
- Controller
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
- WebhookDispatcherService.php
- pestphp/pest-plugin Module
- BookingV4Controller.php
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
- Illuminate\Foundation\Testing\RefreshDatabase
- OpenAICompatibleAdapter
- server.mjs
- TaskController
- ReportController.php
- Unit/ExampleTest Module
- autoload-dev Module
- extra Module
- x-backend-env
- LedgerController
- App\Services\ModuleSettingsManager
- JalaliDatePicker.tsx
- InteractiveFlowCanvas.tsx
- CampaignPolicy
- Enterprise2026UpgradesTest
- MedicalIntelligenceController.php
- scripts
- Phase0SecurityTest
- VoiceReachInstallCommand.php
- Laravel Application
- services
- Phase3CreditNoteTest
- mysql
- Laravel Application
- RoleEnum
- vite.config.ts
- app
- LeadPipelineService
- Appointment
- BranchTest.php
- React + TypeScript + Vite
- App\Models\User
- queue
- Integration
- InvoiceController.php
- InitialSystemSeeder.php
- App\Http\Controllers\Controller
- bootstrap/app.php
- CallStarted
- .handle
- LeadController.php
- .processInteraction
- CampaignEngine
- TelephonyAdapterInterface
- 2026_12_17_000002_create_lead_pipeline_tables.php
- nginx
- DNCChecker
- .handle
- CreditNote
- scripts
- 0001_01_01_000002_create_jobs_table.php
- Contact
- DNCEnforcementTest.php
- 0001_01_01_000001_create_cache_table.php
- 2026_12_17_000003_add_refund_fields_to_credit_notes.php
- App\Services\Licensing\LicenseVerifierService

## God Nodes (most connected - your core abstractions)
1. `User` - 71 edges
2. `Button` - 58 edges
3. `react` - 54 edges
4. `toPersianDigits()` - 53 edges
5. `TestCase` - 50 edges
6. `Campaign` - 47 edges
7. `Card()` - 44 edges
8. `Call` - 40 edges
9. `Badge()` - 40 edges
10. `Input` - 40 edges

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

## Communities (153 total, 60 thin omitted)

### Community 0 - "types/index.ts"
Cohesion: 0.08
Nodes (33): WebRtcSoftphoneBarProps, InteractiveFlowCanvas(), useCallSocket(), UseCallSocketOptions, AIInteractionSimulation, ApiToken, Appointment, AuditLogItem (+25 more)

### Community 1 - "Appointments & Audit Models"
Cohesion: 0.06
Nodes (17): AppointmentReminder, AuditLog, CallDisposition, CallEvent, CampaignWorkflow, CompanyProfile, Holiday, InvoiceTemplate (+9 more)

### Community 2 - "User"
Cohesion: 0.08
Nodes (7): User, AppointmentPolicy, BranchPolicy, CallPolicy, ContactPolicy, {closure#1}(), {closure#2}()

### Community 3 - "Button"
Cohesion: 0.19
Nodes (42): InvoiceReceiptPrinter(), WebRtcSoftphoneBar(), OtpSettingsPanel(), SchedulerSettingsPanel(), Badge(), Button, Card(), EmptyState() (+34 more)

### Community 4 - ".toMinor"
Cohesion: 0.14
Nodes (9): {closure#1}(), {closure#3}(), {closure#1}(), {closure#2}(), {closure#3}(), Money, {closure#1}(), {closure#2}() (+1 more)

### Community 5 - "Illuminate\Database\Eloquent\Relations\BelongsTo"
Cohesion: 0.05
Nodes (9): AccountingLog, CampaignCallLog, Cheque, ContactFile, ContactMerge, CreditNote, IvrSession, JournalLine (+1 more)

### Community 6 - "App\Models\Appointment"
Cohesion: 0.08
Nodes (7): AppointmentController, {closure#2}(), ReceptionQueueController, {closure#20}(), {closure#21}(), AppointmentCancellationService, BookingEngineV4Service

### Community 8 - "mysql"
Cohesion: 0.12
Nodes (16): MYSQL_DATABASE, MYSQL_PASSWORD, MYSQL_ROOT_PASSWORD, MYSQL_USER, interval, retries, test, timeout (+8 more)

### Community 12 - "Illuminate\Database\Eloquent\SoftDeletes"
Cohesion: 0.10
Nodes (12): ContactSourceEnum, CALL, CAMPAIGN, ONLINE, REFERRAL, WALK_IN, ContactStatusEnum, ACTIVE (+4 more)

### Community 14 - "App\Models\Contact"
Cohesion: 0.11
Nodes (3): ClinicalVisitController, {closure#3}(), {closure#23}()

### Community 15 - "Symfony\Component\HttpFoundation\Response"
Cohesion: 0.20
Nodes (3): RequestContextMiddleware, RequestTelemetryMiddleware, SecurityHeadersMiddleware

### Community 17 - "AuthController.php"
Cohesion: 0.10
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
Cohesion: 0.16
Nodes (3): GhasedakAdapter, KavenegarAdapter, SmsAdapterInterface

### Community 23 - "Backend Build & Tooling"
Cohesion: 0.15
Nodes (16): devDependencies, concurrently@^10.0.3, laravel-vite-plugin@^3.1, tailwindcss@^4.0.0, @tailwindcss/vite@^4.0.0, vite@^8.0.0, tailwindcss, @tailwindcss/vite (+8 more)

### Community 24 - "TypeScript Compiler Config"
Cohesion: 0.10
Nodes (20): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+12 more)

### Community 25 - "react"
Cohesion: 0.13
Nodes (36): ContextMenu(), ContextMenuItem, ContextMenuProps, DeleteButton(), DeleteButtonProps, FileUpload(), FileUploadProps, DockItem (+28 more)

### Community 27 - "react"
Cohesion: 0.09
Nodes (31): ActionItem, CommandPalette(), AppLayout(), Header(), NavItemConfig, PRESENCE_OPTIONS, Sidebar(), TwoFactorEnrollment (+23 more)

### Community 29 - "Illuminate\Http\JsonResponse"
Cohesion: 0.09
Nodes (4): BookingV4Controller, ContactController, SetupController, UserController

### Community 30 - "App.tsx"
Cohesion: 0.08
Nodes (33): AIReceptionistPage, App(), AppointmentsPage, BranchesPage, CallsHistoryPage, CampaignDetailPage, CampaignsPage, ContactProfilePage (+25 more)

### Community 32 - "tsconfig.node.json Module"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 33 - "StatefulWorkflowEngineService"
Cohesion: 0.15
Nodes (3): {closure#1}(), {closure#2}(), StatefulWorkflowEngineService

### Community 34 - "AppServiceProvider Module"
Cohesion: 0.07
Nodes (9): AppServiceProvider, {closure#14}(), {closure#15}(), {closure#16}(), {closure#17}(), {closure#18}(), {closure#24}(), {closure#25}() (+1 more)

### Community 37 - "Illuminate\Database\Migrations\Migration"
Cohesion: 0.11
Nodes (7): {closure#1}(), {closure#1}(), {closure#1}(), {closure#2}(), {closure#1}(), {closure#2}(), {closure#3}()

### Community 38 - "IVRFlowEngine.php"
Cohesion: 0.23
Nodes (3): {closure#2}(), IVRFlowEngine, VoiceGuardrailService

### Community 39 - "CallStatusEnum"
Cohesion: 0.20
Nodes (8): CallStatusEnum, ACTIVE, ENDED, FAILED, MISSED, ON_HOLD, RINGING, TRANSFERRED

### Community 41 - "tsconfig.json Module"
Cohesion: 0.14
Nodes (13): compilerOptions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+5 more)

### Community 42 - "SettingsPage.tsx"
Cohesion: 0.12
Nodes (6): INTERVAL_OPTIONS, SchedulerForm, SchedulerTaskDefinition, TASKS, Company, VoipIntegration

### Community 43 - "Call"
Cohesion: 0.05
Nodes (16): CallAnswered, CallEnded, CallMissed, CallRecorded, CallStarted, CallTransferred, CampaignCallCompleted, CampaignCallStarted (+8 more)

### Community 45 - "Illuminate\Database\Eloquent\Relations\HasMany"
Cohesion: 0.06
Nodes (5): CallQueue, Contact, JournalEntry, LedgerAccount, Staff

### Community 46 - "0001_01_01_000000_create_users_table Module"
Cohesion: 0.17
Nodes (9): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+1 more)

### Community 47 - "Commercial2026ReadinessTest"
Cohesion: 0.09
Nodes (8): VoiceReachBackupCommand, VoiceReachHealthCommand, VoiceReachInstallCommand, VoiceReachLicenseCommand, VoiceReachRestoreCommand, LicenseVerifierService, RecordingCryptoService, Commercial2026ReadinessTest

### Community 49 - "console.php"
Cohesion: 0.05
Nodes (6): MessagingController, ReminderScheduler, MessageTemplateEngine, SmsManager, {closure#11}(), {closure#5}()

### Community 50 - "Tests\TestCase"
Cohesion: 0.08
Nodes (5): Phase2ReadinessTest, Phase3LeadPipelineTest, Phase3LedgerTest, Phase3ProductTest, WebhookSignatureTest

### Community 51 - "2026_11_18_000100_create_telephony_tables Module"
Cohesion: 0.20
Nodes (7): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}()

### Community 52 - "Controller"
Cohesion: 0.10
Nodes (5): BranchController, CompanyController, DncController, RoleController, Controller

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
Cohesion: 0.16
Nodes (3): DeveloperController, Webhook, WebhookDispatcherService

### Community 58 - "Invoice"
Cohesion: 0.13
Nodes (3): Branch, {closure#1}(), Invoice

### Community 59 - "require Module"
Cohesion: 0.25
Nodes (8): require, laravel/framework, laravel/horizon, laravel/reverb, laravel/sanctum, laravel/tinker, php, spatie/laravel-permission

### Community 60 - "require-dev Module"
Cohesion: 0.25
Nodes (8): require-dev, fakerphp/faker, laravel/pail, laravel/pao, laravel/pint, mockery/mockery, nunomaduro/collision, phpunit/phpunit

### Community 61 - "2026_11_15_065804_create_permission_tables Module"
Cohesion: 0.25
Nodes (5): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}()

### Community 62 - "VoiceReach REST API v1 Reference Module"
Cohesion: 0.25
Nodes (8): VoiceReach REST API v1 Reference, Pre-Dispatch DNC List Enforcement, dqnamo 7-Stage Thermal Receipt Printer, HMAC-SHA256 Signed Webhooks, Deployment & PBX Installation Guide, Jalali Calendar & Availability Engine, Single-Tenant Multi-Branch Architecture, VoiceReach OS Architecture

### Community 65 - "pestphp/pest-plugin Module"
Cohesion: 0.29
Nodes (7): pestphp/pest-plugin, php-http/discovery, config, allow-plugins, optimize-autoloader, preferred-install, sort-packages

### Community 67 - "dependencies"
Cohesion: 0.09
Nodes (22): dependencies, axios@^1.21.1, clsx@^2.1.1, framer-motion@^14.14.0, lucide-react@^1.73.0, react@^19.3.1, react-dom@^19.3.1, react-is@^19.3.1 (+14 more)

### Community 68 - "Call.php"
Cohesion: 0.09
Nodes (10): CallDirectionEnum, INBOUND, OUTBOUND, CallTypeEnum, CAMPAIGN, IVR, MANUAL, {closure#1}() (+2 more)

### Community 69 - "NoteTypeEnum Module"
Cohesion: 0.18
Nodes (5): NoteTypeEnum, FOLLOW_UP, NOTE, TASK, ContactNote

### Community 70 - "CampaignStatusEnum"
Cohesion: 0.15
Nodes (7): CampaignStatusEnum, CANCELLED, COMPLETED, DRAFT, PAUSED, RUNNING, SCHEDULED

### Community 72 - ".oxlintrc.json Module"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 73 - "environment"
Cohesion: 0.29
Nodes (24): environment, APP_DEBUG, APP_ENV, BROADCAST_CONNECTION, CACHE_STORE, DB_CONNECTION, DB_DATABASE, DB_HOST (+16 more)

### Community 74 - "LedgerPage.tsx"
Cohesion: 0.07
Nodes (21): InvoiceReceiptPrinterProps, normalizeDigits(), TomanAmountInput(), TomanAmountInputProps, ACCOUNT_TYPE_LABELS, DraftLine, emptyLine(), JournalEntry (+13 more)

### Community 75 - "backend/README.md"
Cohesion: 0.25
Nodes (7): About Laravel, Agentic Development, Code of Conduct, Contributing, Learning Laravel, License, Security Vulnerabilities

### Community 76 - "2026_11_28_000400_add_enterprise_composite_indexes.php"
Cohesion: 0.18
Nodes (8): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}()

### Community 77 - "BookingEngineV4Service.php"
Cohesion: 0.08
Nodes (5): {closure#2}(), {closure#3}(), {closure#6}(), {closure#1}(), Phase1IntegrityTest

### Community 78 - "autoload Module"
Cohesion: 0.40
Nodes (5): autoload, psr-4, App\\, Database\\Factories\\, Database\\Seeders\\

### Community 82 - "Illuminate\Foundation\Testing\RefreshDatabase"
Cohesion: 0.04
Nodes (22): RoleAndPermissionSeeder, AIReceptionistFlowTest, AppointmentAvailabilityTest, CallWorkspaceTest, CampaignRetryLogicTest, CompanyTest, ContactImportTest, ContactTest (+14 more)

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

### Community 101 - "App\Services\ModuleSettingsManager"
Cohesion: 0.10
Nodes (5): ModuleSettingsController, PortalController, InvoiceService, SchedulerSettingsService, {closure#3}()

### Community 102 - "JalaliDatePicker.tsx"
Cohesion: 0.29
Nodes (7): JalaliDatePicker(), JalaliDatePickerProps, jalaliDayNumFormatter, jalaliFormatter, jalaliMonthFormatter, toIso(), WEEKDAYS_FA

### Community 103 - "InteractiveFlowCanvas.tsx"
Cohesion: 0.33
Nodes (5): @xyflow/react@^13.0.3, FlowGraphEdge, FlowGraphNode, InteractiveFlowCanvasProps, @xyflow/react

### Community 108 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 110 - "VoiceReachInstallCommand.php"
Cohesion: 0.10
Nodes (6): UserStatusEnum, ACTIVE, INACTIVE, SUSPENDED, {closure#1}(), UserFactory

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
Cohesion: 0.25
Nodes (5): @tailwindcss/vite@^4.3.5, vite@^8.3.6, laravel-vite-plugin, @tailwindcss/vite, vite

### Community 118 - "app"
Cohesion: 0.25
Nodes (8): build, container_name, image, restart, volumes, context, dockerfile, app

### Community 123 - "React + TypeScript + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + TypeScript + Vite

### Community 124 - "App\Models\User"
Cohesion: 0.14
Nodes (3): LeadPolicy, UserPolicy, PermissionCatalogService

### Community 125 - "queue"
Cohesion: 0.33
Nodes (6): command, container_name, image, restart, volumes, queue

### Community 126 - "Integration"
Cohesion: 0.26
Nodes (3): VoipConfigController, Integration, TelephonyManager

### Community 128 - "InitialSystemSeeder.php"
Cohesion: 0.10
Nodes (5): DoNotCall, InvoiceItem, MessageLog, StaffSchedule, InitialSystemSeeder

### Community 129 - "App\Http\Controllers\Controller"
Cohesion: 0.11
Nodes (3): FacilityProfileController, ObservabilityController, StatusBuilderController

### Community 130 - "bootstrap/app.php"
Cohesion: 0.16
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 134 - "LeadController.php"
Cohesion: 0.20
Nodes (5): {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), LeadStage

### Community 138 - "2026_12_17_000002_create_lead_pipeline_tables.php"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 140 - "nginx"
Cohesion: 0.29
Nodes (7): container_name, depends_on, image, ports, restart, volumes, nginx

### Community 144 - "CreditNote"
Cohesion: 0.20
Nodes (3): CreditNoteController, {closure#1}(), CreditNoteService

### Community 145 - "scripts"
Cohesion: 0.67
Nodes (3): scripts, build, dev

### Community 147 - "0001_01_01_000002_create_jobs_table.php"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 149 - "Contact"
Cohesion: 0.09
Nodes (8): CampaignTypeEnum, AUDIO, IVR, TTS, {closure#2}(), ContactTag, {closure#1}(), HasOwnershipScope

## Knowledge Gaps
- **60 isolated node(s):** `ACTIVE`, `INACTIVE`, `SUSPENDED`, `ACCOUNTANT`, `BRANCH_MANAGER` (+55 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 897 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **60 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `User` connect `User` to `InitialSystemSeeder.php`, `Appointments & Audit Models`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `CampaignPolicy`, `Illuminate\Database\Eloquent\Relations\HasMany`, `VoiceReachInstallCommand.php`, `Illuminate\Support\Facades\Cache`, `Illuminate\Foundation\Testing\RefreshDatabase`, `DNCEnforcementTest.php`, `BranchTest.php`, `Invoice`, `Illuminate\Http\JsonResponse`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **What connects `ACTIVE`, `INACTIVE`, `SUSPENDED` to the rest of the system?**
  _60 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `types/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07682926829268293 - nodes in this community are weakly interconnected._
- **Why does `Campaign` connect `Campaign` to `InitialSystemSeeder.php`, `Appointments & Audit Models`, `CampaignStatusEnum`, `CampaignPolicy`, `CampaignEngine`, `Call`, `DNCChecker`, `Symfony\Component\HttpFoundation\Response`, `.handle`, `Illuminate\Foundation\Testing\RefreshDatabase`, `Controller`, `Contact`, `DNCEnforcementTest.php`, `Invoice`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Should `Appointments & Audit Models` be split into smaller, more focused modules?**
  _Cohesion score 0.061581920903954805 - nodes in this community are weakly interconnected._
- **Why does `Contact` connect `Illuminate\Database\Eloquent\Relations\HasMany` to `InitialSystemSeeder.php`, `Appointments & Audit Models`, `User`, `App\Services\ModuleSettingsManager`, `CampaignStatusEnum`, `App\Models\Appointment`, `Illuminate\Database\Eloquent\SoftDeletes`, `BookingEngineV4Service.php`, `console.php`, `Illuminate\Foundation\Testing\RefreshDatabase`, `Contact`, `Invoice`, `Illuminate\Http\JsonResponse`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Should `User` be split into smaller, more focused modules?**
  _Cohesion score 0.08461538461538462 - nodes in this community are weakly interconnected._