# Graph Report - kari-voip  (2026-12-18)

## Corpus Check
- 402 files · ~165,466 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 39 file(s) not represented in the graph (top: (none) 22, .woff2 5, .css 3)

## Summary
- 2388 nodes · 5753 edges · 143 communities (85 shown, 58 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 127 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `45b1ff67`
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
- Invoice
- mysql
- api.php
- IvrFlowController
- App\Http\Controllers\Controller
- Illuminate\Database\Eloquent\SoftDeletes
- Call
- App\Models\Contact
- Symfony\Component\HttpFoundation\Response
- Illuminate\Queue\SerializesModels
- Illuminate\Http\JsonResponse
- with
- Commercial Database Migrations
- frontend/package.json
- Illuminate\Support\Facades\DB
- AI Receptionist & SMS Adapters
- Backend Build & Tooling
- TypeScript Compiler Config
- ReportsPage.tsx
- GenericSipAdapter
- react
- Call
- Illuminate\Http\Request
- App.tsx
- CallController.php
- tsconfig.node.json Module
- StatefulWorkflowEngineService
- AppServiceProvider Module
- CampaignOutcomeEnum
- AsteriskAdapter
- 0001_01_01_000001_create_cache_table Module
- IVRFlowEngine.php
- Call.php
- AuthController
- tsconfig.json Module
- SettingsPage.tsx
- InitialSystemSeeder.php
- AutomationWorkflowController
- Contact
- 0001_01_01_000000_create_users_table Module
- SetupController.php
- SetupController.php
- console.php
- SmsManager
- 2026_11_18_000100_create_telephony_tables Module
- RecordingAccessTest.php
- composer.json Module
- scripts Module
- 2026_11_15_070100_create_contacts_tables Module
- 2026_11_19_000100_create_campaigns_tables Module
- Webhook
- BranchTest.php
- require Module
- require-dev Module
- 2026_11_15_065804_create_permission_tables Module
- VoiceReach REST API v1 Reference Module
- IssabelAdapter
- App\Services\ModuleSettingsManager
- pestphp/pest-plugin Module
- AuthTest Module
- dependencies
- Campaign.php
- NoteTypeEnum Module
- CampaignCallJob
- AIAdapterInterface
- .oxlintrc.json Module
- environment
- App\Models\User
- backend/README.md
- 2026_11_28_000400_add_enterprise_composite_indexes.php
- AppointmentController.php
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
- CampaignCallJob.php
- Illuminate\Support\Facades\Cache
- DeveloperController
- InteractiveFlowCanvas.tsx
- CampaignContact
- BookingEngineV4Service.php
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
- .clickToCall
- nginx
- Appointment
- React + TypeScript + Vite
- ContactTest.php
- queue
- Integration
- scripts
- TreasurySettingsController
- BookingV4Controller.php
- Enterprise2026UpgradesTest
- ContactTag
- bootstrap/app.php
- CallEnded
- CallRecorded
- CallTransferred

## God Nodes (most connected - your core abstractions)
1. `User` - 77 edges
2. `Button` - 54 edges
3. `Invoice` - 53 edges
4. `react` - 52 edges
5. `TestCase` - 50 edges
6. `toPersianDigits()` - 49 edges
7. `Campaign` - 47 edges
8. `Contact` - 43 edges
9. `Call` - 40 edges
10. `Card()` - 40 edges

## Surprising Connections (you probably didn't know these)
- `{closure#1}()` --calls--> `RoleAndPermissionSeeder`  [INFERRED]
  backend/app/Http/Controllers/Api/V1/SetupController.php → backend/database/seeders/RoleAndPermissionSeeder.php
- `{closure#2}()` --calls--> `OpenAICompatibleAdapter`  [INFERRED]
  backend/app/Providers/AppServiceProvider.php → backend/app/Services/AI/Adapters/OpenAICompatibleAdapter.php
- `IVRFlowEngine` --references--> `IntentDetector`  [EXTRACTED]
  backend/app/Services/AI/IVRFlowEngine.php → backend/app/Services/AI/IntentDetector.php
- `UseCallSocketOptions` --references--> `Call`  [EXTRACTED]
  frontend/src/hooks/useCallSocket.ts → frontend/src/types/index.ts
- `ReceptionistWorkspacePage()` --calls--> `useCallSocket()`  [EXTRACTED]
  frontend/src/features/calls/pages/ReceptionistWorkspacePage.tsx → frontend/src/hooks/useCallSocket.ts

## Import Cycles
- None detected.

## Communities (143 total, 58 thin omitted)

### Community 0 - "types/index.ts"
Cohesion: 0.06
Nodes (35): WebRtcSoftphoneBarProps, InteractiveFlowCanvas(), useCallSocket(), UseCallSocketOptions, AccountingLogEntry, AIInteractionSimulation, ApiToken, Appointment (+27 more)

### Community 1 - "Appointments & Audit Models"
Cohesion: 0.06
Nodes (16): AppointmentReminder, AuditLog, CallDisposition, CallEvent, CampaignWorkflow, CompanyProfile, DoNotCall, Holiday (+8 more)

### Community 2 - "User"
Cohesion: 0.06
Nodes (9): User, AppointmentPolicy, BranchPolicy, CallPolicy, CampaignPolicy, ContactPolicy, InvoicePolicy, {closure#1}() (+1 more)

### Community 3 - "Button"
Cohesion: 0.20
Nodes (42): InvoiceReceiptPrinter(), InvoiceReceiptPrinterProps, WebRtcSoftphoneBar(), DeleteButton(), Badge(), BadgeProps, Button, ButtonProps (+34 more)

### Community 4 - "VoiceReachInstallCommand.php"
Cohesion: 0.29
Nodes (4): UserStatusEnum, ACTIVE, INACTIVE, SUSPENDED

### Community 5 - "Illuminate\Database\Eloquent\Relations\BelongsTo"
Cohesion: 0.06
Nodes (7): AccountingLog, CampaignCallLog, Cheque, ContactFile, ContactMerge, CreditNote, IvrSession

### Community 6 - "App\Models\Appointment"
Cohesion: 0.09
Nodes (6): AppointmentController, {closure#2}(), ReceptionQueueController, {closure#20}(), {closure#21}(), BookingEngineV4Service

### Community 7 - "Invoice"
Cohesion: 0.06
Nodes (14): {closure#4}(), InvoiceController, PaymentGatewayController, Invoice, Payment, {closure#1}(), {closure#2}(), {closure#3}() (+6 more)

### Community 8 - "mysql"
Cohesion: 0.12
Nodes (16): MYSQL_DATABASE, MYSQL_PASSWORD, MYSQL_ROOT_PASSWORD, MYSQL_USER, interval, retries, test, timeout (+8 more)

### Community 11 - "App\Http\Controllers\Controller"
Cohesion: 0.10
Nodes (3): FacilityProfileController, ObservabilityController, StatusBuilderController

### Community 12 - "Illuminate\Database\Eloquent\SoftDeletes"
Cohesion: 0.10
Nodes (12): ContactSourceEnum, CALL, CAMPAIGN, ONLINE, REFERRAL, WALK_IN, ContactStatusEnum, ACTIVE (+4 more)

### Community 13 - "Call"
Cohesion: 0.12
Nodes (3): CallController, {closure#22}(), TelephonyAdapterInterface

### Community 14 - "App\Models\Contact"
Cohesion: 0.08
Nodes (4): ClinicalVisitController, {closure#3}(), ContactController, {closure#23}()

### Community 15 - "Symfony\Component\HttpFoundation\Response"
Cohesion: 0.17
Nodes (5): AuditActivity, EnsureValidLicenseMiddleware, RequestContextMiddleware, RequestTelemetryMiddleware, SecurityHeadersMiddleware

### Community 17 - "Illuminate\Http\JsonResponse"
Cohesion: 0.08
Nodes (8): BranchController, CompanyController, DncController, MessagingController, RoleController, SetupController, UserController, Controller

### Community 18 - "with"
Cohesion: 0.09
Nodes (26): defaults, runs-on, steps, run, defaults, runs-on, steps, jobs (+18 more)

### Community 19 - "Commercial Database Migrations"
Cohesion: 0.17
Nodes (18): {closure#1}(), {closure#10}(), {closure#11}(), {closure#12}(), {closure#13}(), {closure#14}(), {closure#15}(), {closure#16}() (+10 more)

### Community 20 - "frontend/package.json"
Cohesion: 0.15
Nodes (17): devDependencies, oxlint@^1.90.0, @types/node@^24.19.2, @types/react@^19.3.0, @types/react-dom@^19.3.0, typescript@~7.0.2, @vitejs/plugin-react@^6.1.2, name (+9 more)

### Community 21 - "Illuminate\Support\Facades\DB"
Cohesion: 0.16
Nodes (5): VoiceReachBackupCommand, VoiceReachHealthCommand, VoiceReachInstallCommand, VoiceReachLicenseCommand, VoiceReachRestoreCommand

### Community 22 - "AI Receptionist & SMS Adapters"
Cohesion: 0.16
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

### Community 28 - "Call"
Cohesion: 0.13
Nodes (4): CallAnswered, CallMissed, DtmfReceived, Call

### Community 29 - "Illuminate\Http\Request"
Cohesion: 0.14
Nodes (3): BookingV4Controller, NotificationV4Controller, ReportController

### Community 30 - "App.tsx"
Cohesion: 0.08
Nodes (31): AIReceptionistPage, App(), AppointmentsPage, BranchesPage, CallsHistoryPage, CampaignDetailPage, CampaignsPage, ContactProfilePage (+23 more)

### Community 32 - "tsconfig.node.json Module"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 33 - "StatefulWorkflowEngineService"
Cohesion: 0.10
Nodes (5): StatefulWorkflowController, TaskController, {closure#1}(), {closure#2}(), StatefulWorkflowEngineService

### Community 34 - "AppServiceProvider Module"
Cohesion: 0.06
Nodes (9): AppServiceProvider, {closure#14}(), {closure#15}(), {closure#16}(), {closure#17}(), {closure#18}(), {closure#24}(), {closure#25}() (+1 more)

### Community 35 - "CampaignOutcomeEnum"
Cohesion: 0.06
Nodes (18): CampaignOutcomeEnum, ANSWERED, BUSY, COMPLETED, DTMF_SELECTED, FAILED, HUMAN_TRANSFER_REQUESTED, INVALID_NUMBER (+10 more)

### Community 37 - "0001_01_01_000001_create_cache_table Module"
Cohesion: 0.11
Nodes (7): {closure#1}(), {closure#2}(), {closure#1}(), {closure#2}(), {closure#3}(), {closure#1}(), {closure#1}()

### Community 39 - "Call.php"
Cohesion: 0.07
Nodes (17): CallDirectionEnum, INBOUND, OUTBOUND, CallStatusEnum, ACTIVE, ENDED, FAILED, MISSED (+9 more)

### Community 41 - "tsconfig.json Module"
Cohesion: 0.14
Nodes (13): compilerOptions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+5 more)

### Community 42 - "SettingsPage.tsx"
Cohesion: 0.11
Nodes (14): DEFAULT_FORM, OtpForm, OtpSettingsPanel(), INTERVAL_OPTIONS, SchedulerForm, SchedulerSettingsPanel(), SchedulerTaskDefinition, TASKS (+6 more)

### Community 43 - "InitialSystemSeeder.php"
Cohesion: 0.10
Nodes (5): InvoiceItem, MessageLog, MessageTemplate, SmsProvider, InitialSystemSeeder

### Community 45 - "Contact"
Cohesion: 0.07
Nodes (5): Branch, CallQueue, Contact, {closure#1}(), Staff

### Community 46 - "0001_01_01_000000_create_users_table Module"
Cohesion: 0.17
Nodes (9): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+1 more)

### Community 48 - "SetupController.php"
Cohesion: 0.11
Nodes (3): Phase2ReadinessTest, SchedulerOtpSettingsTest, WebhookSignatureTest

### Community 50 - "SmsManager"
Cohesion: 0.14
Nodes (4): ReminderScheduler, MessageTemplateEngine, SmsManager, {closure#5}()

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

### Community 57 - "Webhook"
Cohesion: 0.17
Nodes (3): Webhook, WebhookDelivery, WebhookDispatcherService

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

### Community 64 - "App\Services\ModuleSettingsManager"
Cohesion: 0.16
Nodes (3): ModuleSettingsController, PortalController, {closure#3}()

### Community 65 - "pestphp/pest-plugin Module"
Cohesion: 0.29
Nodes (7): pestphp/pest-plugin, php-http/discovery, config, allow-plugins, optimize-autoloader, preferred-install, sort-packages

### Community 67 - "dependencies"
Cohesion: 0.09
Nodes (22): dependencies, axios@^1.21.1, clsx@^2.1.1, framer-motion@^14.14.0, lucide-react@^1.73.0, react@^19.3.1, react-dom@^19.3.1, react-is@^19.3.1 (+14 more)

### Community 68 - "Campaign.php"
Cohesion: 0.17
Nodes (4): CampaignTypeEnum, AUDIO, IVR, TTS

### Community 69 - "NoteTypeEnum Module"
Cohesion: 0.18
Nodes (5): NoteTypeEnum, FOLLOW_UP, NOTE, TASK, ContactNote

### Community 70 - "CampaignCallJob"
Cohesion: 0.11
Nodes (13): CampaignStatusEnum, CANCELLED, COMPLETED, DRAFT, PAUSED, RUNNING, SCHEDULED, CampaignCallJob (+5 more)

### Community 72 - ".oxlintrc.json Module"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 73 - "environment"
Cohesion: 0.29
Nodes (24): environment, APP_DEBUG, APP_ENV, BROADCAST_CONNECTION, CACHE_STORE, DB_CONNECTION, DB_DATABASE, DB_HOST (+16 more)

### Community 74 - "App\Models\User"
Cohesion: 0.19
Nodes (4): {closure#2}(), UserPolicy, {closure#1}(), HasOwnershipScope

### Community 75 - "backend/README.md"
Cohesion: 0.25
Nodes (7): About Laravel, Agentic Development, Code of Conduct, Contributing, Learning Laravel, License, Security Vulnerabilities

### Community 76 - "2026_11_28_000400_add_enterprise_composite_indexes.php"
Cohesion: 0.18
Nodes (8): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}()

### Community 77 - "AppointmentController.php"
Cohesion: 0.23
Nodes (4): {closure#2}(), {closure#3}(), {closure#2}(), {closure#1}()

### Community 78 - "autoload Module"
Cohesion: 0.40
Nodes (5): autoload, psr-4, App\\, Database\\Factories\\, Database\\Seeders\\

### Community 82 - "Illuminate\Foundation\Testing\RefreshDatabase"
Cohesion: 0.05
Nodes (17): RoleAndPermissionSeeder, AIReceptionistFlowTest, AppointmentAvailabilityTest, CallWorkspaceTest, CompanyTest, ContactImportTest, DeveloperApiTokenTest, ExampleTest (+9 more)

### Community 83 - "OpenAICompatibleAdapter"
Cohesion: 0.20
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

### Community 113 - "Commercial2026ReadinessTest"
Cohesion: 0.18
Nodes (3): LicenseVerifierService, RecordingCryptoService, Commercial2026ReadinessTest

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
Cohesion: 0.25
Nodes (5): @tailwindcss/vite@^4.3.5, vite@^8.3.6, laravel-vite-plugin, @tailwindcss/vite, vite

### Community 118 - "app"
Cohesion: 0.25
Nodes (8): build, container_name, image, restart, volumes, context, dockerfile, app

### Community 120 - "nginx"
Cohesion: 0.29
Nodes (7): container_name, depends_on, image, ports, restart, volumes, nginx

### Community 123 - "React + TypeScript + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + TypeScript + Vite

### Community 125 - "queue"
Cohesion: 0.33
Nodes (6): command, container_name, image, restart, volumes, queue

### Community 126 - "Integration"
Cohesion: 0.26
Nodes (3): VoipConfigController, Integration, TelephonyManager

### Community 127 - "scripts"
Cohesion: 0.67
Nodes (3): scripts, build, dev

### Community 134 - "bootstrap/app.php"
Cohesion: 0.16
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

## Knowledge Gaps
- **60 isolated node(s):** `ACCOUNTANT`, `BRANCH_MANAGER`, `CALL_AGENT`, `DEVELOPER`, `MARKETING` (+55 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 847 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **58 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `User` connect `User` to `Appointments & Audit Models`, `AuthTest Module`, `VoiceReachInstallCommand.php`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `CampaignCallJob`, `InitialSystemSeeder.php`, `Contact`, `WebhookSystemTest.php`, `SetupController.php`, `Illuminate\Http\JsonResponse`, `Illuminate\Foundation\Testing\RefreshDatabase`, `RecordingAccessTest.php`, `BranchTest.php`, `ContactTest.php`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **What connects `ACCOUNTANT`, `BRANCH_MANAGER`, `CALL_AGENT` to the rest of the system?**
  _60 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `types/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06463414634146342 - nodes in this community are weakly interconnected._
- **Why does `TelephonyAdapterInterface` connect `Call` to `Illuminate\Support\Str`, `CampaignOutcomeEnum`, `CampaignCallJob.php`, `.clickToCall`, `GenericSipAdapter`, `Integration`, `IssabelAdapter`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Should `Appointments & Audit Models` be split into smaller, more focused modules?**
  _Cohesion score 0.06453634085213032 - nodes in this community are weakly interconnected._
- **Why does `Campaign` connect `CampaignOutcomeEnum` to `StatefulWorkflowEngineService`, `Appointments & Audit Models`, `User`, `CampaignCallJob.php`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `Campaign.php`, `CampaignCallJob`, `CampaignContact`, `InitialSystemSeeder.php`, `Contact`, `Illuminate\Queue\SerializesModels`, `Illuminate\Http\JsonResponse`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `User` be split into smaller, more focused modules?**
  _Cohesion score 0.06429070580013976 - nodes in this community are weakly interconnected._