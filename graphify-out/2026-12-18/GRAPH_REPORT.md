# Graph Report - kari-voip  (2026-12-18)

## Corpus Check
- 395 files · ~163,551 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 36 file(s) not represented in the graph (top: (none) 22, .woff2 5, .css 3)

## Summary
- 2322 nodes · 5629 edges · 140 communities (85 shown, 55 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 127 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d711e395`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- types/index.ts
- Appointments & Audit Models
- User
- Button
- VoiceReachInstallCommand.php
- Illuminate\Database\Eloquent\Relations\BelongsTo
- App\Models\Appointment
- Billing & Invoice Controller
- mysql
- IvrFlowController
- App\Http\Controllers\Controller
- Illuminate\Database\Eloquent\SoftDeletes
- Call
- App\Models\Contact
- DeveloperController
- Call
- Illuminate\Http\JsonResponse
- .toMinor
- Commercial Database Migrations
- frontend/package.json
- Payment
- AI Receptionist & SMS Adapters
- Backend Build & Tooling
- TypeScript Compiler Config
- ReportsPage.tsx
- GenericSipAdapter
- react
- Campaign
- Illuminate\Http\Request
- App.tsx
- tsconfig.node.json Module
- StatefulWorkflowEngineService
- AppServiceProvider Module
- CampaignOutcomeEnum
- AsteriskAdapter
- 0001_01_01_000001_create_cache_table Module
- IVRFlowEngine.php
- Call.php
- RoleAndPermissionSeeder
- tsconfig.json Module
- SettingsPage.tsx
- InitialSystemSeeder.php
- AutomationWorkflowController
- Contact
- 0001_01_01_000000_create_users_table Module
- SetupController.php
- console.php
- SmsManager
- 2026_11_18_000100_create_telephony_tables Module
- CallStatusEnum
- composer.json Module
- scripts Module
- 2026_11_15_070100_create_contacts_tables Module
- 2026_11_19_000100_create_campaigns_tables Module
- PaymentService
- Branch
- require Module
- require-dev Module
- 2026_11_15_065804_create_permission_tables Module
- VoiceReach REST API v1 Reference Module
- TelephonyAdapterInterface
- MessagingController
- pestphp/pest-plugin Module
- AuthTest Module
- dependencies
- CampaignTypeEnum
- NoteTypeEnum Module
- CampaignCallJob
- AIAdapterInterface
- .oxlintrc.json Module
- environment
- App\Models\User
- backend/README.md
- 2026_11_28_000400_add_enterprise_composite_indexes.php
- BookingEngineV4Service.php
- autoload Module
- 2026_11_19_000300_create_phase6_webhooks_tables Module
- Illuminate\Foundation\Testing\RefreshDatabase
- OpenAICompatibleAdapter
- server.mjs
- Phase1IntegrityTest
- ReportController.php
- Unit/ExampleTest Module
- autoload-dev Module
- extra Module
- x-backend-env
- Illuminate\Support\Facades\Cache
- UserFactory.php
- InteractiveFlowCanvas.tsx
- CampaignContact
- StatusBuilderController.php
- MedicalIntelligenceController.php
- scripts
- Phase0SecurityTest
- WebhookSystemTest.php
- Laravel Application
- services
- Commercial2026ReadinessTest
- mysql
- Laravel Application
- RoleEnum
- vite.config.ts
- app
- nginx
- reverb
- React + TypeScript + Vite
- ContactTest.php
- queue
- scheduler
- scripts
- InvoiceController.php
- InvoiceItem
- AIReceptionistFlowTest
- ContactTag

## God Nodes (most connected - your core abstractions)
1. `User` - 77 edges
2. `Invoice` - 54 edges
3. `Button` - 54 edges
4. `react` - 52 edges
5. `TestCase` - 50 edges
6. `toPersianDigits()` - 49 edges
7. `Campaign` - 47 edges
8. `Contact` - 45 edges
9. `Call` - 40 edges
10. `Card()` - 40 edges

## Surprising Connections (you probably didn't know these)
- `{closure#1}()` --references--> `CampaignCallJob`  [EXTRACTED]
  backend/tests/Feature/DNCEnforcementTest.php → backend/app/Jobs/CampaignCallJob.php
- `{closure#2}()` --references--> `CampaignCallJob`  [EXTRACTED]
  backend/tests/Feature/DNCEnforcementTest.php → backend/app/Jobs/CampaignCallJob.php
- `{closure#1}()` --calls--> `RoleAndPermissionSeeder`  [INFERRED]
  backend/app/Http/Controllers/Api/V1/SetupController.php → backend/database/seeders/RoleAndPermissionSeeder.php
- `{closure#2}()` --calls--> `OpenAICompatibleAdapter`  [INFERRED]
  backend/app/Providers/AppServiceProvider.php → backend/app/Services/AI/Adapters/OpenAICompatibleAdapter.php
- `BookingV4Controller` --references--> `InvoiceService`  [EXTRACTED]
  backend/app/Http/Controllers/Api/V1/BookingV4Controller.php → backend/app/Services/Billing/InvoiceService.php

## Import Cycles
- None detected.

## Communities (140 total, 55 thin omitted)

### Community 0 - "types/index.ts"
Cohesion: 0.06
Nodes (35): WebRtcSoftphoneBarProps, InteractiveFlowCanvas(), useCallSocket(), UseCallSocketOptions, AccountingLogEntry, AIInteractionSimulation, ApiToken, Appointment (+27 more)

### Community 1 - "Appointments & Audit Models"
Cohesion: 0.06
Nodes (16): AppointmentReminder, AuditLog, CallEvent, CampaignWorkflow, CompanyProfile, CreditNote, Holiday, InvoiceTemplate (+8 more)

### Community 2 - "User"
Cohesion: 0.07
Nodes (8): User, AppointmentPolicy, CallPolicy, CampaignPolicy, ContactPolicy, InvoicePolicy, {closure#1}(), {closure#2}()

### Community 3 - "Button"
Cohesion: 0.20
Nodes (42): InvoiceReceiptPrinter(), InvoiceReceiptPrinterProps, WebRtcSoftphoneBar(), DeleteButton(), Badge(), BadgeProps, Button, ButtonProps (+34 more)

### Community 4 - "VoiceReachInstallCommand.php"
Cohesion: 0.25
Nodes (4): UserStatusEnum, ACTIVE, INACTIVE, SUSPENDED

### Community 5 - "Illuminate\Database\Eloquent\Relations\BelongsTo"
Cohesion: 0.06
Nodes (8): AccountingLog, Appointment, {closure#1}(), CampaignCallLog, Cheque, ContactFile, ContactMerge, IvrSession

### Community 6 - "App\Models\Appointment"
Cohesion: 0.07
Nodes (8): AppointmentController, {closure#1}(), {closure#2}(), {closure#2}(), ReceptionQueueController, {closure#20}(), {closure#21}(), BookingEngineV4Service

### Community 7 - "Billing & Invoice Controller"
Cohesion: 0.11
Nodes (4): InvoiceController, {closure#1}(), Invoice, InvoiceService

### Community 8 - "mysql"
Cohesion: 0.12
Nodes (16): MYSQL_DATABASE, MYSQL_PASSWORD, MYSQL_ROOT_PASSWORD, MYSQL_USER, interval, retries, test, timeout (+8 more)

### Community 11 - "App\Http\Controllers\Controller"
Cohesion: 0.08
Nodes (4): FacilityProfileController, ModuleSettingsController, TreasurySettingsController, VoipWebhookController

### Community 12 - "Illuminate\Database\Eloquent\SoftDeletes"
Cohesion: 0.10
Nodes (12): ContactSourceEnum, CALL, CAMPAIGN, ONLINE, REFERRAL, WALK_IN, ContactStatusEnum, ACTIVE (+4 more)

### Community 14 - "App\Models\Contact"
Cohesion: 0.08
Nodes (4): ClinicalVisitController, {closure#3}(), ContactController, {closure#23}()

### Community 15 - "DeveloperController"
Cohesion: 0.06
Nodes (11): DeveloperController, AuditActivity, EnsureValidLicenseMiddleware, RequestContextMiddleware, SecurityHeadersMiddleware, Webhook, SafeWebhookUrl, WebhookDispatcherService (+3 more)

### Community 16 - "Call"
Cohesion: 0.06
Nodes (14): CallAnswered, CallEnded, CallMissed, CallRecorded, CallStarted, CallTransferred, CampaignCallCompleted, CampaignCallStarted (+6 more)

### Community 17 - "Illuminate\Http\JsonResponse"
Cohesion: 0.07
Nodes (9): AuthController, BranchController, CompanyController, DncController, NotificationV4Controller, RoleController, SetupController, Controller (+1 more)

### Community 18 - ".toMinor"
Cohesion: 0.17
Nodes (7): {closure#1}(), {closure#2}(), {closure#3}(), Money, {closure#1}(), {closure#2}(), {closure#3}()

### Community 19 - "Commercial Database Migrations"
Cohesion: 0.17
Nodes (18): {closure#1}(), {closure#10}(), {closure#11}(), {closure#12}(), {closure#13}(), {closure#14}(), {closure#15}(), {closure#16}() (+10 more)

### Community 20 - "frontend/package.json"
Cohesion: 0.15
Nodes (17): devDependencies, oxlint@^1.90.0, @types/node@^24.19.2, @types/react@^19.3.0, @types/react-dom@^19.3.0, typescript@~7.0.2, @vitejs/plugin-react@^6.1.2, name (+9 more)

### Community 22 - "AI Receptionist & SMS Adapters"
Cohesion: 0.11
Nodes (3): GhasedakAdapter, KavenegarAdapter, SmsAdapterInterface

### Community 23 - "Backend Build & Tooling"
Cohesion: 0.15
Nodes (16): devDependencies, concurrently@^10.0.3, laravel-vite-plugin@^3.1, tailwindcss@^4.0.0, @tailwindcss/vite@^4.0.0, vite@^8.0.0, tailwindcss, @tailwindcss/vite (+8 more)

### Community 24 - "TypeScript Compiler Config"
Cohesion: 0.10
Nodes (20): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+12 more)

### Community 25 - "ReportsPage.tsx"
Cohesion: 0.09
Nodes (30): ContextMenu(), ContextMenuItem, ContextMenuProps, DeleteButtonProps, FileUpload(), FileUploadProps, CardProps, IdentityKind (+22 more)

### Community 27 - "react"
Cohesion: 0.09
Nodes (33): ActionItem, CommandPalette(), DockItem, MenuDock(), MenuDockProps, AppLayout(), Header(), MobileBottomDock() (+25 more)

### Community 28 - "Campaign"
Cohesion: 0.11
Nodes (3): CampaignController, Campaign, ContactListImporter

### Community 29 - "Illuminate\Http\Request"
Cohesion: 0.12
Nodes (3): BookingV4Controller, PortalController, ReportController

### Community 30 - "App.tsx"
Cohesion: 0.08
Nodes (31): AIReceptionistPage, App(), AppointmentsPage, BranchesPage, CallsHistoryPage, CampaignDetailPage, CampaignsPage, ContactProfilePage (+23 more)

### Community 32 - "tsconfig.node.json Module"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 33 - "StatefulWorkflowEngineService"
Cohesion: 0.12
Nodes (4): TaskController, {closure#1}(), {closure#2}(), StatefulWorkflowEngineService

### Community 34 - "AppServiceProvider Module"
Cohesion: 0.06
Nodes (8): AppServiceProvider, {closure#14}(), {closure#15}(), {closure#16}(), {closure#17}(), {closure#18}(), {closure#19}(), {closure#24}()

### Community 35 - "CampaignOutcomeEnum"
Cohesion: 0.05
Nodes (25): CampaignOutcomeEnum, ANSWERED, BUSY, COMPLETED, DTMF_SELECTED, FAILED, HUMAN_TRANSFER_REQUESTED, INVALID_NUMBER (+17 more)

### Community 37 - "0001_01_01_000001_create_cache_table Module"
Cohesion: 0.11
Nodes (7): {closure#1}(), {closure#2}(), {closure#1}(), {closure#2}(), {closure#3}(), {closure#1}(), {closure#1}()

### Community 39 - "Call.php"
Cohesion: 0.12
Nodes (7): CallDirectionEnum, INBOUND, OUTBOUND, CallTypeEnum, CAMPAIGN, IVR, MANUAL

### Community 40 - "RoleAndPermissionSeeder"
Cohesion: 0.13
Nodes (6): {closure#1}(), DatabaseSeeder, InitialSystemSeeder, RoleAndPermissionSeeder, ReportsAnalyticsTest, UserTest

### Community 41 - "tsconfig.json Module"
Cohesion: 0.14
Nodes (13): compilerOptions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+5 more)

### Community 42 - "SettingsPage.tsx"
Cohesion: 0.11
Nodes (14): DEFAULT_FORM, OtpForm, OtpSettingsPanel(), INTERVAL_OPTIONS, SchedulerForm, SchedulerSettingsPanel(), SchedulerTaskDefinition, TASKS (+6 more)

### Community 43 - "InitialSystemSeeder.php"
Cohesion: 0.07
Nodes (7): CallDisposition, CallQueue, DoNotCall, Integration, MessageLog, MessageTemplate, SmsProvider

### Community 46 - "0001_01_01_000000_create_users_table Module"
Cohesion: 0.17
Nodes (9): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+1 more)

### Community 48 - "SetupController.php"
Cohesion: 0.11
Nodes (3): Enterprise2026UpgradesTest, SchedulerOtpSettingsTest, WebhookSignatureTest

### Community 50 - "SmsManager"
Cohesion: 0.25
Nodes (3): ReminderScheduler, SmsManager, {closure#5}()

### Community 51 - "2026_11_18_000100_create_telephony_tables Module"
Cohesion: 0.20
Nodes (7): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}()

### Community 52 - "CallStatusEnum"
Cohesion: 0.13
Nodes (9): CallStatusEnum, ACTIVE, ENDED, FAILED, MISSED, ON_HOLD, RINGING, TRANSFERRED (+1 more)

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

### Community 58 - "Branch"
Cohesion: 0.14
Nodes (3): Branch, BranchPolicy, BranchTest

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

### Community 63 - "TelephonyAdapterInterface"
Cohesion: 0.09
Nodes (4): VoipConfigController, IssabelAdapter, TelephonyAdapterInterface, TelephonyManager

### Community 65 - "pestphp/pest-plugin Module"
Cohesion: 0.29
Nodes (7): pestphp/pest-plugin, php-http/discovery, config, allow-plugins, optimize-autoloader, preferred-install, sort-packages

### Community 67 - "dependencies"
Cohesion: 0.09
Nodes (22): dependencies, axios@^1.21.1, clsx@^2.1.1, framer-motion@^14.14.0, lucide-react@^1.73.0, react@^19.3.1, react-dom@^19.3.1, react-is@^19.3.1 (+14 more)

### Community 68 - "CampaignTypeEnum"
Cohesion: 0.33
Nodes (4): CampaignTypeEnum, AUDIO, IVR, TTS

### Community 69 - "NoteTypeEnum Module"
Cohesion: 0.18
Nodes (5): NoteTypeEnum, FOLLOW_UP, NOTE, TASK, ContactNote

### Community 70 - "CampaignCallJob"
Cohesion: 0.25
Nodes (3): {closure#1}(), {closure#2}(), DNCEnforcementTest

### Community 72 - ".oxlintrc.json Module"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 73 - "environment"
Cohesion: 0.38
Nodes (17): environment, APP_DEBUG, APP_ENV, CACHE_STORE, DB_CONNECTION, DB_DATABASE, DB_HOST, DB_PASSWORD (+9 more)

### Community 74 - "App\Models\User"
Cohesion: 0.19
Nodes (4): {closure#2}(), UserPolicy, {closure#1}(), HasOwnershipScope

### Community 75 - "backend/README.md"
Cohesion: 0.25
Nodes (7): About Laravel, Agentic Development, Code of Conduct, Contributing, Learning Laravel, License, Security Vulnerabilities

### Community 76 - "2026_11_28_000400_add_enterprise_composite_indexes.php"
Cohesion: 0.18
Nodes (8): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}()

### Community 77 - "BookingEngineV4Service.php"
Cohesion: 0.11
Nodes (5): {closure#2}(), {closure#3}(), {closure#2}(), {closure#6}(), {closure#1}()

### Community 78 - "autoload Module"
Cohesion: 0.40
Nodes (5): autoload, psr-4, App\\, Database\\Factories\\, Database\\Seeders\\

### Community 82 - "Illuminate\Foundation\Testing\RefreshDatabase"
Cohesion: 0.06
Nodes (15): AppointmentAvailabilityTest, CallWorkspaceTest, CampaignRetryLogicTest, CompanyTest, ContactImportTest, DeveloperApiTokenTest, ExampleTest, FlowBuilderApiTest (+7 more)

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
Cohesion: 0.14
Nodes (14): x-backend-env, APP_DEBUG, APP_ENV, CACHE_STORE, DB_CONNECTION, DB_DATABASE, DB_HOST, DB_PASSWORD (+6 more)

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
Cohesion: 0.18
Nodes (10): container_name, image, ports, restart, volumes, services, redis, volumes (+2 more)

### Community 113 - "Commercial2026ReadinessTest"
Cohesion: 0.10
Nodes (7): VoiceReachBackupCommand, VoiceReachHealthCommand, VoiceReachInstallCommand, VoiceReachLicenseCommand, LicenseVerifierService, RecordingCryptoService, Commercial2026ReadinessTest

### Community 114 - "mysql"
Cohesion: 0.31
Nodes (10): condition, depends_on, app, mysql, redis, condition, depends_on, condition (+2 more)

### Community 115 - "Laravel Application"
Cohesion: 0.50
Nodes (3): Agent Setup, Laravel Application, Prerequisites

### Community 116 - "RoleEnum"
Cohesion: 0.12
Nodes (9): RoleEnum, ACCOUNTANT, BRANCH_MANAGER, CALL_AGENT, DEVELOPER, MARKETING, OWNER, RECEPTIONIST (+1 more)

### Community 117 - "vite.config.ts"
Cohesion: 0.25
Nodes (5): @tailwindcss/vite@^4.3.5, vite@^8.3.6, laravel-vite-plugin, @tailwindcss/vite, vite

### Community 118 - "app"
Cohesion: 0.25
Nodes (8): build, container_name, image, restart, volumes, context, dockerfile, app

### Community 120 - "nginx"
Cohesion: 0.29
Nodes (7): container_name, depends_on, image, ports, restart, volumes, nginx

### Community 121 - "reverb"
Cohesion: 0.29
Nodes (7): command, container_name, image, ports, restart, volumes, reverb

### Community 123 - "React + TypeScript + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + TypeScript + Vite

### Community 125 - "queue"
Cohesion: 0.33
Nodes (6): command, container_name, image, restart, volumes, queue

### Community 126 - "scheduler"
Cohesion: 0.33
Nodes (6): command, container_name, image, restart, volumes, scheduler

### Community 127 - "scripts"
Cohesion: 0.67
Nodes (3): scripts, build, dev

## Knowledge Gaps
- **60 isolated node(s):** `ACCOUNTANT`, `BRANCH_MANAGER`, `CALL_AGENT`, `DEVELOPER`, `MARKETING` (+55 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 822 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **55 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `User` connect `User` to `Appointments & Audit Models`, `AIReceptionistFlowTest`, `VoiceReachInstallCommand.php`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `UserFactory.php`, `CampaignCallJob`, `RoleAndPermissionSeeder`, `StatusBuilderController.php`, `InitialSystemSeeder.php`, `WebhookSystemTest.php`, `SetupController.php`, `Illuminate\Foundation\Testing\RefreshDatabase`, `CallStatusEnum`, `Branch`, `ContactTest.php`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **What connects `ACCOUNTANT`, `BRANCH_MANAGER`, `CALL_AGENT` to the rest of the system?**
  _60 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `types/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06463414634146342 - nodes in this community are weakly interconnected._
- **Why does `Invoice` connect `Billing & Invoice Controller` to `InvoiceController.php`, `Appointments & Audit Models`, `User`, `InvoiceService.php`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `App\Models\Appointment`, `InitialSystemSeeder.php`, `BookingEngineV4Service.php`, `.toMinor`, `Payment`, `PaymentService`, `Illuminate\Http\Request`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Should `Appointments & Audit Models` be split into smaller, more focused modules?**
  _Cohesion score 0.06312098188194039 - nodes in this community are weakly interconnected._
- **Why does `Call` connect `Call` to `Appointments & Audit Models`, `User`, `Call.php`, `InitialSystemSeeder.php`, `Contact`, `Call`, `CallStatusEnum`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `User` be split into smaller, more focused modules?**
  _Cohesion score 0.06588235294117648 - nodes in this community are weakly interconnected._