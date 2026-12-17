# Graph Report - kari-voip  (2026-12-18)

## Corpus Check
- 411 files · ~168,517 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 39 file(s) not represented in the graph (top: (none) 22, .woff2 5, .css 3)

## Summary
- 2457 nodes · 5947 edges · 153 communities (96 shown, 57 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 133 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `48938026`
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
- NotificationV4Controller.php
- Illuminate\Database\Eloquent\SoftDeletes
- Call
- ContactController.php
- Symfony\Component\HttpFoundation\Response
- Call
- Illuminate\Http\JsonResponse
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
- BookingEngineV4Service.php
- Illuminate\Http\Request
- App.tsx
- CallController.php
- tsconfig.node.json Module
- StatefulWorkflowEngineService
- AppServiceProvider Module
- Campaign
- AsteriskAdapter
- 0001_01_01_000001_create_cache_table Module
- IVRFlowEngine.php
- Call.php
- JournalEntry
- tsconfig.json Module
- SettingsPage.tsx
- InitialSystemSeeder.php
- AutomationWorkflowController
- Contact
- 0001_01_01_000000_create_users_table Module
- Illuminate\Console\Command
- SetupController.php
- console.php
- Controller
- 2026_11_18_000100_create_telephony_tables Module
- CampaignController.php
- composer.json Module
- scripts Module
- 2026_11_15_070100_create_contacts_tables Module
- 2026_11_19_000100_create_campaigns_tables Module
- Webhook
- Invoice
- require Module
- require-dev Module
- 2026_11_15_065804_create_permission_tables Module
- VoiceReach REST API v1 Reference Module
- IssabelAdapter
- ModuleSettingsController.php
- pestphp/pest-plugin Module
- AuthTest Module
- dependencies
- Call.php
- NoteTypeEnum Module
- CampaignStatusEnum
- App\Models\Contact
- .oxlintrc.json Module
- environment
- Illuminate\Database\Eloquent\Builder
- backend/README.md
- 2026_11_28_000400_add_enterprise_composite_indexes.php
- AppointmentController.php
- autoload Module
- Illuminate\Support\Str
- Illuminate\Foundation\Testing\RefreshDatabase
- OpenAICompatibleAdapter
- server.mjs
- Phase1IntegrityTest
- ReportController.php
- Unit/ExampleTest Module
- autoload-dev Module
- extra Module
- x-backend-env
- CampaignCallJob.php
- App\Services\ModuleSettingsManager
- ReportsPage.tsx
- InteractiveFlowCanvas.tsx
- Commercial2026ReadinessTest
- UserController.php
- MedicalIntelligenceController.php
- scripts
- Phase0SecurityTest
- RoleAndPermissionSeeder
- Laravel Application
- services
- RecordingCryptoService
- mysql
- Laravel Application
- RoleEnum
- vite.config.ts
- app
- Payment
- VoiceReachInstallCommand.php
- Appointment
- React + TypeScript + Vite
- Phase3LedgerTest.php
- queue
- Integration
- ReceptionistWorkspacePage.tsx
- CampaignCallStarted
- App\Http\Controllers\Controller
- ClinicalVisitController.php
- Enterprise2026UpgradesTest
- CampaignTypeEnum
- bootstrap/app.php
- TaskController
- CampaignPolicy
- UserFactory.php
- nginx
- 0001_01_01_000002_create_jobs_table.php
- 2026_12_17_000001_create_double_entry_ledger_tables.php
- ContactTest.php
- AppServiceProvider
- CampaignCallCompleted
- AIReceptionistFlowTest
- DeveloperApiTokenTest.php
- ContactTag
- DNCEnforcementTest
- UserTest.php

## God Nodes (most connected - your core abstractions)
1. `User` - 77 edges
2. `Button` - 54 edges
3. `react` - 52 edges
4. `TestCase` - 50 edges
5. `toPersianDigits()` - 49 edges
6. `Campaign` - 47 edges
7. `Call` - 40 edges
8. `Card()` - 40 edges
9. `Contact` - 36 edges
10. `Badge()` - 36 edges

## Surprising Connections (you probably didn't know these)
- `{closure#1}()` --calls--> `RoleAndPermissionSeeder`  [INFERRED]
  backend/app/Http/Controllers/Api/V1/SetupController.php → backend/database/seeders/RoleAndPermissionSeeder.php
- `{closure#2}()` --calls--> `OpenAICompatibleAdapter`  [INFERRED]
  backend/app/Providers/AppServiceProvider.php → backend/app/Services/AI/Adapters/OpenAICompatibleAdapter.php
- `InvoiceController` --references--> `PaymentService`  [EXTRACTED]
  backend/app/Http/Controllers/Api/V1/InvoiceController.php → backend/app/Services/Billing/PaymentService.php
- `LedgerController` --references--> `LedgerService`  [EXTRACTED]
  backend/app/Http/Controllers/Api/V1/LedgerController.php → backend/app/Services/Accounting/LedgerService.php
- `{closure#1}()` --references--> `JournalEntry`  [EXTRACTED]
  backend/app/Services/Accounting/LedgerService.php → backend/app/Models/JournalEntry.php

## Import Cycles
- None detected.

## Communities (153 total, 57 thin omitted)

### Community 0 - "types/index.ts"
Cohesion: 0.07
Nodes (37): InvoiceReceiptPrinterProps, InteractiveFlowCanvas(), normalizeDigits(), TomanAmountInput(), TomanAmountInputProps, formatJalaliNumeric(), gregorianToJalali(), PERSIAN_MONTHS (+29 more)

### Community 1 - "Appointments & Audit Models"
Cohesion: 0.06
Nodes (18): AppointmentReminder, AuditLog, CallDisposition, CallEvent, CampaignWorkflow, CompanyProfile, DoNotCall, Holiday (+10 more)

### Community 2 - "User"
Cohesion: 0.07
Nodes (8): User, AppointmentPolicy, BranchPolicy, CallPolicy, ContactPolicy, InvoicePolicy, {closure#1}(), {closure#2}()

### Community 3 - "Button"
Cohesion: 0.31
Nodes (31): InvoiceReceiptPrinter(), WebRtcSoftphoneBar(), OtpSettingsPanel(), SchedulerSettingsPanel(), Badge(), Button, Card(), EmptyState() (+23 more)

### Community 4 - ".toMinor"
Cohesion: 0.15
Nodes (9): {closure#1}(), {closure#2}(), {closure#3}(), {closure#2}(), {closure#3}(), Money, {closure#1}(), {closure#2}() (+1 more)

### Community 5 - "Illuminate\Database\Eloquent\Relations\BelongsTo"
Cohesion: 0.06
Nodes (8): AccountingLog, CampaignCallLog, Cheque, ContactFile, ContactMerge, CreditNote, IvrSession, JournalLine

### Community 6 - "App\Models\Appointment"
Cohesion: 0.11
Nodes (5): AppointmentController, {closure#2}(), ReceptionQueueController, {closure#20}(), {closure#21}()

### Community 7 - "App\Models\Invoice"
Cohesion: 0.15
Nodes (4): {closure#4}(), InvoiceController, {closure#1}(), InvoiceService

### Community 8 - "mysql"
Cohesion: 0.12
Nodes (16): MYSQL_DATABASE, MYSQL_PASSWORD, MYSQL_ROOT_PASSWORD, MYSQL_USER, interval, retries, test, timeout (+8 more)

### Community 12 - "Illuminate\Database\Eloquent\SoftDeletes"
Cohesion: 0.10
Nodes (12): ContactSourceEnum, CALL, CAMPAIGN, ONLINE, REFERRAL, WALK_IN, ContactStatusEnum, ACTIVE (+4 more)

### Community 15 - "Symfony\Component\HttpFoundation\Response"
Cohesion: 0.17
Nodes (5): AuditActivity, EnsureValidLicenseMiddleware, RequestContextMiddleware, RequestTelemetryMiddleware, SecurityHeadersMiddleware

### Community 16 - "Call"
Cohesion: 0.08
Nodes (9): CallAnswered, CallEnded, CallMissed, CallRecorded, CallStarted, CallTransferred, DtmfReceived, VoipWebhookController (+1 more)

### Community 17 - "Illuminate\Http\JsonResponse"
Cohesion: 0.08
Nodes (6): AuthController, ContactController, NotificationV4Controller, RoleController, SetupController, TotpService

### Community 18 - "with"
Cohesion: 0.09
Nodes (26): defaults, runs-on, steps, run, defaults, runs-on, steps, jobs (+18 more)

### Community 19 - "Commercial Database Migrations"
Cohesion: 0.17
Nodes (18): {closure#1}(), {closure#10}(), {closure#11}(), {closure#12}(), {closure#13}(), {closure#14}(), {closure#15}(), {closure#16}() (+10 more)

### Community 20 - "frontend/package.json"
Cohesion: 0.17
Nodes (15): devDependencies, oxlint@^1.90.0, @types/node@^24.19.2, @types/react@^19.3.0, @types/react-dom@^19.3.0, typescript@~7.0.2, name, private (+7 more)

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
Cohesion: 0.15
Nodes (24): ContextMenu(), ContextMenuItem, ContextMenuProps, DeleteButton(), DeleteButtonProps, FileUpload(), FileUploadProps, MenuDockProps (+16 more)

### Community 27 - "react"
Cohesion: 0.08
Nodes (35): ActionItem, CommandPalette(), DockItem, MenuDock(), AppLayout(), Header(), MobileBottomDock(), Sidebar() (+27 more)

### Community 28 - "BookingEngineV4Service.php"
Cohesion: 0.10
Nodes (3): {closure#1}(), {closure#2}(), {closure#6}()

### Community 29 - "Illuminate\Http\Request"
Cohesion: 0.11
Nodes (3): BookingV4Controller, LedgerController, ReportController

### Community 30 - "App.tsx"
Cohesion: 0.08
Nodes (31): AIReceptionistPage, App(), AppointmentsPage, BranchesPage, CallsHistoryPage, CampaignDetailPage, CampaignsPage, ContactProfilePage (+23 more)

### Community 32 - "tsconfig.node.json Module"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 33 - "StatefulWorkflowEngineService"
Cohesion: 0.16
Nodes (3): {closure#1}(), {closure#2}(), StatefulWorkflowEngineService

### Community 34 - "AppServiceProvider Module"
Cohesion: 0.07
Nodes (9): {closure#14}(), {closure#15}(), {closure#16}(), {closure#17}(), {closure#19}(), {closure#23}(), {closure#24}(), {closure#25}() (+1 more)

### Community 35 - "Campaign"
Cohesion: 0.15
Nodes (3): CampaignController, Campaign, ContactListImporter

### Community 37 - "0001_01_01_000001_create_cache_table Module"
Cohesion: 0.12
Nodes (6): {closure#1}(), {closure#2}(), {closure#1}(), {closure#1}(), {closure#1}(), {closure#2}()

### Community 38 - "IVRFlowEngine.php"
Cohesion: 0.16
Nodes (4): IVRFlowEngine, VoiceGuardrailService, AppointmentCancellationService, BookingEngineV4Service

### Community 39 - "Call.php"
Cohesion: 0.13
Nodes (9): CallStatusEnum, ACTIVE, ENDED, FAILED, MISSED, ON_HOLD, RINGING, TRANSFERRED (+1 more)

### Community 40 - "JournalEntry"
Cohesion: 0.16
Nodes (3): {closure#2}(), JournalEntry, LedgerService

### Community 41 - "tsconfig.json Module"
Cohesion: 0.14
Nodes (13): compilerOptions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+5 more)

### Community 42 - "SettingsPage.tsx"
Cohesion: 0.11
Nodes (11): DEFAULT_FORM, OtpForm, INTERVAL_OPTIONS, SchedulerForm, SchedulerTaskDefinition, TASKS, TwoFactorEnrollment, VoipWizardModalProps (+3 more)

### Community 43 - "InitialSystemSeeder.php"
Cohesion: 0.09
Nodes (5): CampaignContact, InvoiceItem, MessageLog, Service, InitialSystemSeeder

### Community 45 - "Contact"
Cohesion: 0.06
Nodes (5): Branch, CallQueue, Contact, LedgerAccount, Staff

### Community 46 - "0001_01_01_000000_create_users_table Module"
Cohesion: 0.17
Nodes (9): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+1 more)

### Community 47 - "Illuminate\Console\Command"
Cohesion: 0.20
Nodes (4): VoiceReachBackupCommand, VoiceReachHealthCommand, VoiceReachLicenseCommand, VoiceReachRestoreCommand

### Community 48 - "SetupController.php"
Cohesion: 0.10
Nodes (3): Phase2ReadinessTest, SchedulerOtpSettingsTest, WebhookSignatureTest

### Community 49 - "console.php"
Cohesion: 0.05
Nodes (7): MessagingController, ReminderScheduler, MessageTemplateEngine, SmsManager, {closure#11}(), {closure#5}(), SMSAdapterTest

### Community 50 - "Controller"
Cohesion: 0.11
Nodes (4): BranchController, CompanyController, DncController, Controller

### Community 51 - "2026_11_18_000100_create_telephony_tables Module"
Cohesion: 0.20
Nodes (7): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}()

### Community 52 - "CampaignController.php"
Cohesion: 0.25
Nodes (4): CallHoursValidator, CampaignEngine, DNCChecker, CallHoursRestrictionTest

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

### Community 57 - "Webhook"
Cohesion: 0.12
Nodes (4): DeveloperController, Webhook, SafeWebhookUrl, WebhookDispatcherService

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
Nodes (23): dependencies, axios@^1.21.1, clsx@^2.1.1, framer-motion@^14.14.0, lucide-react@^1.73.0, react@^19.3.1, react-dom@^19.3.1, react-is@^19.3.1 (+15 more)

### Community 68 - "Call.php"
Cohesion: 0.14
Nodes (8): CallDirectionEnum, INBOUND, OUTBOUND, CallTypeEnum, CAMPAIGN, IVR, MANUAL, {closure#1}()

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

### Community 74 - "Illuminate\Database\Eloquent\Builder"
Cohesion: 0.32
Nodes (3): {closure#2}(), {closure#1}(), HasOwnershipScope

### Community 75 - "backend/README.md"
Cohesion: 0.25
Nodes (7): About Laravel, Agentic Development, Code of Conduct, Contributing, Learning Laravel, License, Security Vulnerabilities

### Community 76 - "2026_11_28_000400_add_enterprise_composite_indexes.php"
Cohesion: 0.18
Nodes (8): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}()

### Community 77 - "AppointmentController.php"
Cohesion: 0.15
Nodes (5): {closure#2}(), {closure#3}(), {closure#2}(), {closure#1}(), Phase3ProductTest

### Community 78 - "autoload Module"
Cohesion: 0.40
Nodes (5): autoload, psr-4, App\\, Database\\Factories\\, Database\\Seeders\\

### Community 82 - "Illuminate\Foundation\Testing\RefreshDatabase"
Cohesion: 0.07
Nodes (12): BranchTest, CallWorkspaceTest, CompanyTest, ContactImportTest, ExampleTest, InvoiceCalculationTest, ReceiptPrinterStagesTest, ReportsAnalyticsTest (+4 more)

### Community 83 - "OpenAICompatibleAdapter"
Cohesion: 0.12
Nodes (4): {closure#2}(), OpenAICompatibleAdapter, AIAdapterInterface, IntentDetector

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

### Community 100 - "CampaignCallJob.php"
Cohesion: 0.16
Nodes (5): CampaignCallJob, DispatchWebhookJob, SendSmsJob, {closure#1}(), {closure#2}()

### Community 101 - "App\Services\ModuleSettingsManager"
Cohesion: 0.14
Nodes (3): PortalController, SchedulerSettingsService, {closure#3}()

### Community 102 - "ReportsPage.tsx"
Cohesion: 0.20
Nodes (10): JalaliDatePicker(), JalaliDatePickerProps, jalaliDayNumFormatter, jalaliFormatter, jalaliMonthFormatter, toIso(), WEEKDAYS_FA, Branch (+2 more)

### Community 103 - "InteractiveFlowCanvas.tsx"
Cohesion: 0.33
Nodes (5): @xyflow/react@^13.0.3, FlowGraphEdge, FlowGraphNode, InteractiveFlowCanvasProps, @xyflow/react

### Community 108 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 110 - "RoleAndPermissionSeeder"
Cohesion: 0.12
Nodes (5): {closure#1}(), RoleAndPermissionSeeder, AppointmentAvailabilityTest, FlowBuilderApiTest, WebhookSystemTest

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
Cohesion: 0.10
Nodes (10): RoleEnum, ACCOUNTANT, BRANCH_MANAGER, CALL_AGENT, DEVELOPER, MARKETING, OWNER, RECEPTIONIST (+2 more)

### Community 117 - "vite.config.ts"
Cohesion: 0.18
Nodes (8): laravel-vite-plugin@^3.1, @tailwindcss/vite@^4.3.5, vite@^8.3.6, @vitejs/plugin-react@^6.1.2, laravel-vite-plugin, @tailwindcss/vite, vite, @vitejs/plugin-react

### Community 118 - "app"
Cohesion: 0.25
Nodes (8): build, container_name, image, restart, volumes, context, dockerfile, app

### Community 120 - "VoiceReachInstallCommand.php"
Cohesion: 0.20
Nodes (5): VoiceReachInstallCommand, UserStatusEnum, ACTIVE, INACTIVE, SUSPENDED

### Community 123 - "React + TypeScript + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + TypeScript + Vite

### Community 125 - "queue"
Cohesion: 0.33
Nodes (6): command, container_name, image, restart, volumes, queue

### Community 126 - "Integration"
Cohesion: 0.26
Nodes (3): VoipConfigController, Integration, TelephonyManager

### Community 127 - "ReceptionistWorkspacePage.tsx"
Cohesion: 0.39
Nodes (5): WebRtcSoftphoneBarProps, useCallSocket(), UseCallSocketOptions, Call, @tanstack/react-query

### Community 128 - "CampaignCallStarted"
Cohesion: 0.16
Nodes (3): CampaignCallStarted, RetryScheduler, CampaignRetryLogicTest

### Community 129 - "App\Http\Controllers\Controller"
Cohesion: 0.09
Nodes (4): FacilityProfileController, ObservabilityController, PaymentGatewayController, TreasurySettingsController

### Community 132 - "CampaignTypeEnum"
Cohesion: 0.33
Nodes (4): CampaignTypeEnum, AUDIO, IVR, TTS

### Community 134 - "bootstrap/app.php"
Cohesion: 0.16
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 140 - "nginx"
Cohesion: 0.29
Nodes (7): container_name, depends_on, image, ports, restart, volumes, nginx

### Community 141 - "0001_01_01_000002_create_jobs_table.php"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 143 - "2026_12_17_000001_create_double_entry_ledger_tables.php"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

## Knowledge Gaps
- **60 isolated node(s):** `ACCOUNTANT`, `BRANCH_MANAGER`, `CALL_AGENT`, `DEVELOPER`, `MARKETING` (+55 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 863 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **57 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `User` connect `User` to `Appointments & Audit Models`, `AuthTest Module`, `CampaignCallJob.php`, `Call.php`, `CampaignPolicy`, `UserController.php`, `UserFactory.php`, `InitialSystemSeeder.php`, `Contact`, `RoleAndPermissionSeeder`, `ContactTest.php`, `console.php`, `Illuminate\Foundation\Testing\RefreshDatabase`, `AIReceptionistFlowTest`, `DeveloperApiTokenTest.php`, `UserTest.php`, `VoiceReachInstallCommand.php`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **What connects `ACCOUNTANT`, `BRANCH_MANAGER`, `CALL_AGENT` to the rest of the system?**
  _60 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `types/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0726950354609929 - nodes in this community are weakly interconnected._
- **Why does `Call` connect `Call` to `Appointments & Audit Models`, `User`, `Call.php`, `Call.php`, `InitialSystemSeeder.php`, `Contact`, `Call`, `Payment`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Should `Appointments & Audit Models` be split into smaller, more focused modules?**
  _Cohesion score 0.05888376856118792 - nodes in this community are weakly interconnected._
- **Why does `Campaign` connect `Campaign` to `CampaignCallStarted`, `Appointments & Audit Models`, `CampaignCallJob.php`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `CampaignStatusEnum`, `CampaignPolicy`, `InitialSystemSeeder.php`, `Contact`, `Call`, `CampaignCallCompleted`, `Controller`, `CampaignController.php`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Should `User` be split into smaller, more focused modules?**
  _Cohesion score 0.07092198581560284 - nodes in this community are weakly interconnected._