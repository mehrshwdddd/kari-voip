# Graph Report - kari-voip  (2026-12-18)

## Corpus Check
- 412 files · ~170,683 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 39 file(s) not represented in the graph (top: (none) 22, .woff2 5, .css 3)

## Summary
- 2474 nodes · 6015 edges · 148 communities (91 shown, 57 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 133 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b0ce18c8`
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
- Call
- Illuminate\Database\Eloquent\SoftDeletes
- Call
- ContactController.php
- Symfony\Component\HttpFoundation\Response
- Illuminate\Queue\SerializesModels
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
- SmsManager
- Illuminate\Http\JsonResponse
- App.tsx
- tsconfig.node.json Module
- StatefulWorkflowEngineService
- AppServiceProvider Module
- Campaign
- AsteriskAdapter
- 0001_01_01_000001_create_cache_table Module
- IVRFlowEngine.php
- RecordingAccessTest.php
- JournalEntry
- tsconfig.json Module
- SettingsPage.tsx
- MessagingController.php
- AutomationWorkflowController
- Contact
- 0001_01_01_000000_create_users_table Module
- Illuminate\Console\Command
- Webhook
- console.php
- Controller
- 2026_11_18_000100_create_telephony_tables Module
- DNCChecker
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
- TelephonyAdapterInterface
- pestphp/pest-plugin Module
- AuthTest Module
- dependencies
- InitialSystemSeeder.php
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
- Phase1IntegrityTest
- ReportController.php
- Unit/ExampleTest Module
- autoload-dev Module
- extra Module
- x-backend-env
- CampaignCallJob.php
- App\Services\ModuleSettingsManager
- cn
- InteractiveFlowCanvas.tsx
- Commercial2026ReadinessTest
- TreasurySettingsController
- MedicalIntelligenceController.php
- scripts
- SetupController.php
- WebhookSystemTest.php
- Laravel Application
- services
- RecordingCryptoService
- mysql
- Laravel Application
- RoleEnum
- vite.config.ts
- app
- Payment
- LedgerService.php
- Appointment
- React + TypeScript + Vite
- App\Models\User
- queue
- Integration
- .processInteraction
- .handle
- App\Http\Controllers\Controller
- ClinicalVisitController.php
- Enterprise2026UpgradesTest
- CampaignTypeEnum
- bootstrap/app.php
- CallRecorded
- CallHoursRestrictionTest.php
- .store
- nginx
- 0001_01_01_000002_create_jobs_table.php
- 2026_12_17_000001_create_double_entry_ledger_tables.php
- Contact
- CampaignCallJob

## God Nodes (most connected - your core abstractions)
1. `User` - 77 edges
2. `Button` - 56 edges
3. `react` - 53 edges
4. `toPersianDigits()` - 51 edges
5. `TestCase` - 50 edges
6. `Campaign` - 47 edges
7. `Card()` - 42 edges
8. `Call` - 40 edges
9. `Badge()` - 38 edges
10. `Input` - 38 edges

## Surprising Connections (you probably didn't know these)
- `{closure#1}()` --calls--> `RoleAndPermissionSeeder`  [INFERRED]
  backend/app/Http/Controllers/Api/V1/SetupController.php → backend/database/seeders/RoleAndPermissionSeeder.php
- `{closure#2}()` --calls--> `OpenAICompatibleAdapter`  [INFERRED]
  backend/app/Providers/AppServiceProvider.php → backend/app/Services/AI/Adapters/OpenAICompatibleAdapter.php
- `App()` --calls--> `AppLayout()`  [EXTRACTED]
  frontend/src/App.tsx → frontend/src/components/layout/AppLayout.tsx
- `Sidebar()` --calls--> `cn()`  [EXTRACTED]
  frontend/src/components/layout/Sidebar.tsx → frontend/src/lib/utils.ts
- `{closure#1}()` --references--> `CampaignCallJob`  [EXTRACTED]
  backend/tests/Feature/DNCEnforcementTest.php → backend/app/Jobs/CampaignCallJob.php

## Import Cycles
- None detected.

## Communities (148 total, 57 thin omitted)

### Community 0 - "types/index.ts"
Cohesion: 0.06
Nodes (43): InvoiceReceiptPrinterProps, WebRtcSoftphoneBarProps, InteractiveFlowCanvas(), BadgeProps, useCallSocket(), UseCallSocketOptions, formatJalaliNumeric(), gregorianToJalali() (+35 more)

### Community 1 - "Appointments & Audit Models"
Cohesion: 0.05
Nodes (20): AppointmentReminder, AuditLog, CallDisposition, CallEvent, CampaignWorkflow, CompanyProfile, ContactTag, DoNotCall (+12 more)

### Community 2 - "User"
Cohesion: 0.08
Nodes (7): User, BranchPolicy, CallPolicy, CampaignPolicy, ContactPolicy, {closure#1}(), {closure#2}()

### Community 3 - "Button"
Cohesion: 0.26
Nodes (35): InvoiceReceiptPrinter(), WebRtcSoftphoneBar(), DeleteButton(), OtpSettingsPanel(), SchedulerSettingsPanel(), Badge(), Button, Card() (+27 more)

### Community 4 - ".toMinor"
Cohesion: 0.19
Nodes (6): {closure#3}(), {closure#1}(), Money, {closure#1}(), {closure#2}(), {closure#3}()

### Community 5 - "Illuminate\Database\Eloquent\Relations\BelongsTo"
Cohesion: 0.06
Nodes (8): AccountingLog, CampaignCallLog, Cheque, ContactFile, ContactMerge, CreditNote, InvoiceItem, IvrSession

### Community 6 - "App\Models\Appointment"
Cohesion: 0.06
Nodes (10): AppointmentController, {closure#1}(), {closure#2}(), {closure#2}(), ReceptionQueueController, {closure#20}(), {closure#21}(), AppointmentCancellationService (+2 more)

### Community 7 - "App\Models\Invoice"
Cohesion: 0.11
Nodes (5): {closure#4}(), InvoiceController, {closure#2}(), {closure#3}(), InvoiceService

### Community 8 - "mysql"
Cohesion: 0.12
Nodes (16): MYSQL_DATABASE, MYSQL_PASSWORD, MYSQL_ROOT_PASSWORD, MYSQL_USER, interval, retries, test, timeout (+8 more)

### Community 11 - "Call"
Cohesion: 0.11
Nodes (3): CallEnded, CallTransferred, Call

### Community 12 - "Illuminate\Database\Eloquent\SoftDeletes"
Cohesion: 0.10
Nodes (12): ContactSourceEnum, CALL, CAMPAIGN, ONLINE, REFERRAL, WALK_IN, ContactStatusEnum, ACTIVE (+4 more)

### Community 14 - "ContactController.php"
Cohesion: 0.11
Nodes (4): {closure#3}(), {closure#2}(), {closure#1}(), HasOwnershipScope

### Community 15 - "Symfony\Component\HttpFoundation\Response"
Cohesion: 0.18
Nodes (5): AuditActivity, EnsureValidLicenseMiddleware, RequestContextMiddleware, RequestTelemetryMiddleware, SecurityHeadersMiddleware

### Community 16 - "Illuminate\Queue\SerializesModels"
Cohesion: 0.11
Nodes (6): CallAnswered, CallMissed, CallStarted, CampaignCallCompleted, CampaignCallStarted, DtmfReceived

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
Cohesion: 0.14
Nodes (3): GhasedakAdapter, KavenegarAdapter, SmsAdapterInterface

### Community 23 - "Backend Build & Tooling"
Cohesion: 0.13
Nodes (18): devDependencies, concurrently@^10.0.3, tailwindcss@^4.0.0, @tailwindcss/vite@^4.0.0, vite@^8.0.0, tailwindcss, @tailwindcss/vite, vite (+10 more)

### Community 24 - "TypeScript Compiler Config"
Cohesion: 0.10
Nodes (20): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+12 more)

### Community 25 - "react"
Cohesion: 0.15
Nodes (28): DeleteButtonProps, DEFAULT_FORM, OtpForm, INTERVAL_OPTIONS, SchedulerForm, SchedulerTaskDefinition, TASKS, TwoFactorEnrollment (+20 more)

### Community 27 - "react"
Cohesion: 0.13
Nodes (18): ActionItem, CommandPalette(), AppLayout(), Header(), NavItemConfig, PRESENCE_OPTIONS, Sidebar(), TwoFactorSettings() (+10 more)

### Community 28 - "SmsManager"
Cohesion: 0.20
Nodes (4): ReminderScheduler, MessageTemplateEngine, SmsManager, {closure#5}()

### Community 29 - "Illuminate\Http\JsonResponse"
Cohesion: 0.08
Nodes (5): BookingV4Controller, ContactController, MessagingController, NotificationV4Controller, UserController

### Community 30 - "App.tsx"
Cohesion: 0.08
Nodes (32): AIReceptionistPage, App(), AppointmentsPage, BranchesPage, CallsHistoryPage, CampaignDetailPage, CampaignsPage, ContactProfilePage (+24 more)

### Community 32 - "tsconfig.node.json Module"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 33 - "StatefulWorkflowEngineService"
Cohesion: 0.12
Nodes (4): TaskController, {closure#1}(), {closure#2}(), StatefulWorkflowEngineService

### Community 34 - "AppServiceProvider Module"
Cohesion: 0.06
Nodes (8): AppServiceProvider, {closure#14}(), {closure#15}(), {closure#16}(), {closure#17}(), {closure#18}(), {closure#19}(), {closure#24}()

### Community 37 - "0001_01_01_000001_create_cache_table Module"
Cohesion: 0.12
Nodes (6): {closure#1}(), {closure#2}(), {closure#1}(), {closure#1}(), {closure#1}(), {closure#2}()

### Community 38 - "IVRFlowEngine.php"
Cohesion: 0.31
Nodes (3): {closure#2}(), IVRFlowEngine, VoiceGuardrailService

### Community 40 - "JournalEntry"
Cohesion: 0.12
Nodes (4): {closure#2}(), LedgerController, JournalEntry, LedgerService

### Community 41 - "tsconfig.json Module"
Cohesion: 0.14
Nodes (13): compilerOptions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+5 more)

### Community 45 - "Contact"
Cohesion: 0.08
Nodes (5): BranchController, Branch, CallQueue, LedgerAccount, Staff

### Community 46 - "0001_01_01_000000_create_users_table Module"
Cohesion: 0.17
Nodes (9): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+1 more)

### Community 47 - "Illuminate\Console\Command"
Cohesion: 0.13
Nodes (5): VoiceReachBackupCommand, VoiceReachHealthCommand, VoiceReachLicenseCommand, VoiceReachRestoreCommand, SystemHealthCommandTest

### Community 50 - "Controller"
Cohesion: 0.14
Nodes (4): CompanyController, DncController, RoleController, Controller

### Community 51 - "2026_11_18_000100_create_telephony_tables Module"
Cohesion: 0.20
Nodes (7): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}()

### Community 52 - "DNCChecker"
Cohesion: 0.26
Nodes (3): {closure#25}(), {closure#26}(), DNCChecker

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

### Community 58 - "Invoice"
Cohesion: 0.14
Nodes (3): {closure#1}(), Invoice, InvoicePolicy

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

### Community 68 - "InitialSystemSeeder.php"
Cohesion: 0.06
Nodes (19): CallDirectionEnum, INBOUND, OUTBOUND, CallStatusEnum, ACTIVE, ENDED, FAILED, MISSED (+11 more)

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

### Community 77 - "BookingEngineV4Service.php"
Cohesion: 0.09
Nodes (5): {closure#2}(), {closure#3}(), {closure#1}(), Phase3ProductTest, WebhookSignatureTest

### Community 78 - "autoload Module"
Cohesion: 0.40
Nodes (5): autoload, psr-4, App\\, Database\\Factories\\, Database\\Seeders\\

### Community 82 - "Illuminate\Foundation\Testing\RefreshDatabase"
Cohesion: 0.05
Nodes (20): RoleAndPermissionSeeder, AIReceptionistFlowTest, AppointmentAvailabilityTest, BranchTest, CallWorkspaceTest, CampaignRetryLogicTest, CompanyTest, ContactImportTest (+12 more)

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
Cohesion: 0.16
Nodes (3): PortalController, SchedulerSettingsService, {closure#3}()

### Community 102 - "cn"
Cohesion: 0.09
Nodes (30): ContextMenu(), ContextMenuItem, ContextMenuProps, FileUpload(), FileUploadProps, DockItem, MenuDock(), MenuDockProps (+22 more)

### Community 103 - "InteractiveFlowCanvas.tsx"
Cohesion: 0.33
Nodes (5): @xyflow/react@^13.0.3, FlowGraphEdge, FlowGraphNode, InteractiveFlowCanvasProps, @xyflow/react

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
Cohesion: 0.06
Nodes (15): VoiceReachInstallCommand, RoleEnum, ACCOUNTANT, BRANCH_MANAGER, CALL_AGENT, DEVELOPER, MARKETING, OWNER (+7 more)

### Community 117 - "vite.config.ts"
Cohesion: 0.18
Nodes (8): laravel-vite-plugin@^3.1, @tailwindcss/vite@^4.3.5, vite@^8.3.6, @vitejs/plugin-react@^6.1.2, laravel-vite-plugin, @tailwindcss/vite, vite, @vitejs/plugin-react

### Community 118 - "app"
Cohesion: 0.25
Nodes (8): build, container_name, image, restart, volumes, context, dockerfile, app

### Community 120 - "LedgerService.php"
Cohesion: 0.22
Nodes (3): JournalLine, {closure#1}(), {closure#2}()

### Community 121 - "Appointment"
Cohesion: 0.13
Nodes (3): Appointment, {closure#1}(), AppointmentPolicy

### Community 123 - "React + TypeScript + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + TypeScript + Vite

### Community 124 - "App\Models\User"
Cohesion: 0.09
Nodes (4): UserPolicy, Phase2ReadinessTest, Phase3LedgerTest, SchedulerOtpSettingsTest

### Community 125 - "queue"
Cohesion: 0.33
Nodes (6): command, container_name, image, restart, volumes, queue

### Community 126 - "Integration"
Cohesion: 0.26
Nodes (3): VoipConfigController, Integration, TelephonyManager

### Community 129 - "App\Http\Controllers\Controller"
Cohesion: 0.07
Nodes (5): FacilityProfileController, ModuleSettingsController, ObservabilityController, SetupController, StatusBuilderController

### Community 132 - "CampaignTypeEnum"
Cohesion: 0.25
Nodes (4): CampaignTypeEnum, AUDIO, IVR, TTS

### Community 134 - "bootstrap/app.php"
Cohesion: 0.16
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 136 - "CallHoursRestrictionTest.php"
Cohesion: 0.43
Nodes (3): CallHoursValidator, CampaignEngine, CallHoursRestrictionTest

### Community 140 - "nginx"
Cohesion: 0.29
Nodes (7): container_name, depends_on, image, ports, restart, volumes, nginx

### Community 141 - "0001_01_01_000002_create_jobs_table.php"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 143 - "2026_12_17_000001_create_double_entry_ledger_tables.php"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 150 - "CampaignCallJob"
Cohesion: 0.25
Nodes (4): CampaignCallJob, {closure#1}(), {closure#2}(), DNCEnforcementTest

## Knowledge Gaps
- **60 isolated node(s):** `ACCOUNTANT`, `BRANCH_MANAGER`, `CALL_AGENT`, `DEVELOPER`, `MARKETING` (+55 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 864 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **57 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `User` connect `User` to `Appointments & Audit Models`, `InitialSystemSeeder.php`, `RecordingAccessTest.php`, `Contact`, `SetupController.php`, `WebhookSystemTest.php`, `Illuminate\Foundation\Testing\RefreshDatabase`, `RoleEnum`, `CampaignCallJob`, `Appointment`, `Invoice`, `Illuminate\Http\JsonResponse`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **What connects `ACCOUNTANT`, `BRANCH_MANAGER`, `CALL_AGENT` to the rest of the system?**
  _60 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `types/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06352087114337568 - nodes in this community are weakly interconnected._
- **Why does `Call` connect `Call` to `Appointments & Audit Models`, `User`, `InitialSystemSeeder.php`, `CallRecorded`, `RecordingAccessTest.php`, `Call`, `Illuminate\Queue\SerializesModels`, `Contact`, `Payment`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Should `Appointments & Audit Models` be split into smaller, more focused modules?**
  _Cohesion score 0.05413469735720375 - nodes in this community are weakly interconnected._
- **Why does `Campaign` connect `Campaign` to `.handle`, `Appointments & Audit Models`, `User`, `CampaignTypeEnum`, `CampaignCallJob.php`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `CampaignStatusEnum`, `InitialSystemSeeder.php`, `CallHoursRestrictionTest.php`, `Illuminate\Queue\SerializesModels`, `CampaignController.php`, `Controller`, `Illuminate\Foundation\Testing\RefreshDatabase`, `Contact`, `CampaignCallJob`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **Should `User` be split into smaller, more focused modules?**
  _Cohesion score 0.08013937282229965 - nodes in this community are weakly interconnected._