# Graph Report - kari-voip  (2026-12-23)

## Corpus Check
- 472 files · ~197,899 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 41 file(s) not represented in the graph (top: (none) 22, .woff2 5, .css 3)

## Summary
- 3067 nodes · 7724 edges · 184 communities (97 shown, 87 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 181 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `21386777`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- types/index.ts
- Appointments & Audit Models
- App\Models\User
- Button
- LedgerService.php
- Illuminate\Database\Eloquent\Relations\BelongsTo
- Illuminate\Http\JsonResponse
- App\Models\Invoice
- mysql
- api.php
- IvrFlowController
- Campaign
- Illuminate\Database\Eloquent\SoftDeletes
- Call
- ContactController
- Conversation
- lucide-react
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
- App\Models\Campaign
- AsteriskAdapter
- Illuminate\Support\Facades\Schema
- CampaignCallJob.php
- .hasExplicitAllScope
- SmsManager
- tsconfig.json Module
- Button.tsx
- Call
- App\Models\AutomationWorkflow
- Illuminate\Database\Eloquent\Relations\HasMany
- 0001_01_01_000000_create_users_table Module
- Commercial2026ReadinessTest
- UserProfileController.php
- console.php
- Tests\TestCase
- 2026_11_18_000100_create_telephony_tables Module
- bootstrap/app.php
- composer.json Module
- scripts Module
- 2026_11_15_070100_create_contacts_tables Module
- 2026_11_19_000100_create_campaigns_tables Module
- Controller
- Appointment
- require Module
- require-dev Module
- 2026_11_15_065804_create_permission_tables Module
- VoiceReach REST API v1 Reference Module
- Invoice
- Payment
- pestphp/pest-plugin Module
- Illuminate\Console\Command
- dependencies
- Call.php
- NoteTypeEnum Module
- 2026_12_23_000001_create_growth_clinical_qa_tables.php
- ReportController
- .oxlintrc.json Module
- environment
- LedgerPage.tsx
- backend/README.md
- 2026_11_28_000400_add_enterprise_composite_indexes.php
- App\Models\Appointment
- autoload Module
- PatientEngagementService
- Illuminate\Foundation\Testing\RefreshDatabase
- OpenAICompatibleAdapter
- server.mjs
- App\Models\Contact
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
- MedicalIntelligenceController.php
- scripts
- Phase0SecurityTest
- Phase0HardeningTest
- Laravel Application
- services
- Phase3LedgerTest.php
- mysql
- Laravel Application
- ContactController.php
- vite.config.ts
- app
- CampaignCallCompleted
- App\Models\Lead
- PatientEngagementService.php
- React + TypeScript + Vite
- .toMinor
- queue
- LedgerController.php
- MessagingController.php
- 2026_12_17_000004_create_growth_and_inbox_tables.php
- Phase1IntegrityTest
- Phase3GrowthAndInboxTest
- DeveloperController.php
- UpdatePasswordRequest
- CreditNoteService.php
- .processInteraction
- SetupWizardTest
- CampaignStatusEnum
- DNCEnforcementTest.php
- nginx
- App\Models\DoNotCall
- PortalController
- AccountLockoutMiddleware
- .enforceBranchInput
- ReceptionistWorkspacePage.tsx
- IVRFlowEngine
- Campaign.php
- .update
- TotpService
- UserStatusEnum
- 2026_12_17_000002_create_lead_pipeline_tables.php
- SmsV4Controller.php
- InboxPage.tsx
- AccountingLog
- AppServiceProvider
- Contact.php
- 0001_01_01_000002_create_jobs_table.php
- 2026_12_17_000001_create_double_entry_ledger_tables.php
- .store
- ContactMerge
- VoIPAdapterTest.php
- InvoiceItem
- Phase2OpsTest
- MessageLog
- 2026_12_22_000001_make_payment_invoice_nullable_for_wallet_topups.php
- App\Http\Controllers\Controller
- ContactTag.php
- DoNotCall
- DeveloperController
- UserSession
- .handle

## God Nodes (most connected - your core abstractions)
1. `Button` - 62 edges
2. `Contact` - 59 edges
3. `react` - 57 edges
4. `toPersianDigits()` - 53 edges
5. `Card()` - 48 edges
6. `User` - 46 edges
7. `TestCase` - 42 edges
8. `Badge()` - 42 edges
9. `Input` - 40 edges
10. `lucide-react` - 38 edges

## Surprising Connections (you probably didn't know these)
- `{closure#23}()` --references--> `Contact`  [EXTRACTED]
  backend/app/Providers/AppServiceProvider.php → backend/app/Models/Contact.php
- `{closure#1}()` --calls--> `RoleAndPermissionSeeder`  [INFERRED]
  backend/app/Http/Controllers/Api/V1/SetupController.php → backend/database/seeders/RoleAndPermissionSeeder.php
- `{closure#2}()` --calls--> `OpenAICompatibleAdapter`  [INFERRED]
  backend/app/Providers/AppServiceProvider.php → backend/app/Services/AI/Adapters/OpenAICompatibleAdapter.php
- `{closure#1}()` --references--> `TreatmentPlan`  [EXTRACTED]
  backend/app/Http/Controllers/Api/V1/TreatmentPlanController.php → backend/app/Models/TreatmentPlan.php
- `{closure#1}()` --references--> `LoyaltyTransaction`  [EXTRACTED]
  backend/app/Services/CRM/LoyaltyService.php → backend/app/Models/LoyaltyTransaction.php

## Import Cycles
- None detected.

## Communities (184 total, 87 thin omitted)

### Community 0 - "types/index.ts"
Cohesion: 0.08
Nodes (32): FlowGraphEdge, FlowGraphNode, InteractiveFlowCanvas(), InteractiveFlowCanvasProps, AIInteractionSimulation, ApiToken, Appointment, AuditLogItem (+24 more)

### Community 1 - "Appointments & Audit Models"
Cohesion: 0.05
Nodes (23): AppointmentReminder, AuditLog, CallDisposition, CallEvent, CallQaScore, CampaignWorkflow, CompanyProfile, ContactList (+15 more)

### Community 2 - "App\Models\User"
Cohesion: 0.09
Nodes (7): AppointmentPolicy, CallPolicy, CampaignPolicy, ContactPolicy, InvoicePolicy, UserPolicy, DataScope

### Community 3 - "Button"
Cohesion: 0.20
Nodes (43): InvoiceReceiptPrinter(), WebRtcSoftphoneBar(), DeleteButton(), OtpSettingsPanel(), SchedulerSettingsPanel(), Badge(), Button, Card() (+35 more)

### Community 5 - "Illuminate\Database\Eloquent\Relations\BelongsTo"
Cohesion: 0.04
Nodes (10): Cheque, ContactFile, ContactInsurance, ConversationMessage, CreditNote, IvrSession, JournalEntry, JournalLine (+2 more)

### Community 6 - "Illuminate\Http\JsonResponse"
Cohesion: 0.07
Nodes (6): AppointmentController, BranchController, ContactFileController, InsuranceController, SetupController, UserController

### Community 8 - "mysql"
Cohesion: 0.12
Nodes (16): MYSQL_DATABASE, MYSQL_PASSWORD, MYSQL_ROOT_PASSWORD, MYSQL_USER, interval, retries, test, timeout (+8 more)

### Community 12 - "Illuminate\Database\Eloquent\SoftDeletes"
Cohesion: 0.12
Nodes (11): ContactSourceEnum, CALL, CAMPAIGN, ONLINE, REFERRAL, WALK_IN, ContactStatusEnum, ACTIVE (+3 more)

### Community 13 - "Call"
Cohesion: 0.10
Nodes (4): CallController, CallQaController, CallQaService, TelephonyAdapterInterface

### Community 16 - "lucide-react"
Cohesion: 0.07
Nodes (35): ContextMenu(), ContextMenuItem, ContextMenuProps, DeleteButtonProps, FileUpload(), FileUploadProps, DockItem, MenuDock() (+27 more)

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
Cohesion: 0.17
Nodes (3): GhasedakAdapter, KavenegarAdapter, SmsAdapterInterface

### Community 23 - "Backend Build & Tooling"
Cohesion: 0.13
Nodes (18): devDependencies, concurrently@^10.0.3, tailwindcss@^4.0.0, @tailwindcss/vite@^4.0.0, vite@^8.0.0, tailwindcss, @tailwindcss/vite, vite (+10 more)

### Community 24 - "TypeScript Compiler Config"
Cohesion: 0.10
Nodes (20): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+12 more)

### Community 25 - "Lead"
Cohesion: 0.12
Nodes (3): Lead, LeadStage, LeadPipelineService

### Community 27 - "react"
Cohesion: 0.09
Nodes (35): ActionItem, CommandPalette(), AppLayout(), Header(), RoleGuardProps, NavItemConfig, PRESENCE_OPTIONS, Sidebar() (+27 more)

### Community 29 - "Illuminate\Http\Request"
Cohesion: 0.08
Nodes (7): BookingV4Controller, ClinicalResourceController, ClinicalVisitController, {closure#1}(), ReceptionQueueController, StatefulWorkflowController, TreatmentPlanController

### Community 30 - "App.tsx"
Cohesion: 0.08
Nodes (36): AIReceptionistPage, App(), AppointmentsPage, BranchesPage, CallsHistoryPage, CampaignDetailPage, CampaignsPage, ContactProfilePage (+28 more)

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
Cohesion: 0.06
Nodes (11): {closure#14}(), {closure#15}(), {closure#16}(), {closure#17}(), {closure#18}(), {closure#19}(), {closure#20}(), {closure#21}() (+3 more)

### Community 36 - "AsteriskAdapter"
Cohesion: 0.11
Nodes (3): AsteriskAdapter, GenericSipAdapter, IssabelAdapter

### Community 37 - "Illuminate\Support\Facades\Schema"
Cohesion: 0.08
Nodes (10): {closure#1}(), {closure#2}(), {closure#1}(), {closure#1}(), {closure#1}(), {closure#2}(), {closure#1}(), {closure#2}() (+2 more)

### Community 38 - "CampaignCallJob.php"
Cohesion: 0.14
Nodes (6): CampaignCallJob, DispatchWebhookJob, SendSmsJob, {closure#1}(), {closure#2}(), DNCEnforcementTest

### Community 40 - "SmsManager"
Cohesion: 0.19
Nodes (3): {closure#1}(), ReminderScheduler, SmsManager

### Community 41 - "tsconfig.json Module"
Cohesion: 0.14
Nodes (13): compilerOptions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+5 more)

### Community 42 - "Button.tsx"
Cohesion: 0.11
Nodes (12): ButtonProps, ACTIVITY_LABELS, Lead, LeadActivity, LeadStage, PipelineResponse, PRIORITY_MAP, SOURCE_LABELS (+4 more)

### Community 43 - "Call"
Cohesion: 0.08
Nodes (9): CallAnswered, CallEnded, CallMissed, CallRecorded, CallStarted, CallTransferred, CampaignCallStarted, DtmfReceived (+1 more)

### Community 45 - "Illuminate\Database\Eloquent\Relations\HasMany"
Cohesion: 0.05
Nodes (6): CallQueue, CampaignContact, Conversation, LedgerAccount, Staff, TreatmentPlan

### Community 46 - "0001_01_01_000000_create_users_table Module"
Cohesion: 0.17
Nodes (9): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+1 more)

### Community 47 - "Commercial2026ReadinessTest"
Cohesion: 0.09
Nodes (5): LicenseVerifierService, PlanLimitService, Commercial2026ReadinessTest, Phase1HardeningTest, Phase3FeaturesTest

### Community 50 - "Tests\TestCase"
Cohesion: 0.06
Nodes (7): Phase2ReadinessTest, Phase3LeadPipelineTest, Phase3ProductTest, RecordingAccessTest, SecurityAuthorizationAuditTest, UserTest, WebhookSignatureTest

### Community 51 - "2026_11_18_000100_create_telephony_tables Module"
Cohesion: 0.20
Nodes (7): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}()

### Community 52 - "bootstrap/app.php"
Cohesion: 0.16
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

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

### Community 57 - "Controller"
Cohesion: 0.08
Nodes (7): CompanyController, DncController, NotificationController, RoleController, VoipConfigController, Controller, TelephonyManager

### Community 58 - "Appointment"
Cohesion: 0.10
Nodes (4): Appointment, {closure#1}(), Branch, BranchPolicy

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
Cohesion: 0.11
Nodes (9): ProcessOverdueInvoicesCommand, SendNpsSurveysCommand, SendRetentionRecallsCommand, SetupTokenCommand, VoiceReachBackupCommand, VoiceReachHealthCommand, VoiceReachInstallCommand, VoiceReachLicenseCommand (+1 more)

### Community 67 - "dependencies"
Cohesion: 0.09
Nodes (22): dependencies, axios@^1.21.1, clsx@^2.1.1, framer-motion@^14.14.0, lucide-react@^1.73.0, react@^19.3.1, react-dom@^19.3.1, react-is@^19.3.1 (+14 more)

### Community 68 - "Call.php"
Cohesion: 0.08
Nodes (16): CallDirectionEnum, INBOUND, OUTBOUND, CallStatusEnum, ACTIVE, ENDED, FAILED, MISSED (+8 more)

### Community 69 - "NoteTypeEnum Module"
Cohesion: 0.18
Nodes (5): NoteTypeEnum, FOLLOW_UP, NOTE, TASK, ContactNote

### Community 70 - "2026_12_23_000001_create_growth_clinical_qa_tables.php"
Cohesion: 0.18
Nodes (8): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}()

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

### Community 77 - "App\Models\Appointment"
Cohesion: 0.07
Nodes (8): {closure#3}(), {closure#1}(), {closure#2}(), ObservabilityController, {closure#2}(), {closure#2}(), {closure#6}(), {closure#1}()

### Community 78 - "autoload Module"
Cohesion: 0.40
Nodes (5): autoload, psr-4, App\\, Database\\Factories\\, Database\\Seeders\\

### Community 82 - "Illuminate\Foundation\Testing\RefreshDatabase"
Cohesion: 0.04
Nodes (26): {closure#1}(), User, DatabaseSeeder, InitialSystemSeeder, RoleAndPermissionSeeder, {closure#1}(), {closure#2}(), AIReceptionistFlowTest (+18 more)

### Community 83 - "OpenAICompatibleAdapter"
Cohesion: 0.21
Nodes (3): {closure#2}(), OpenAICompatibleAdapter, IntentDetector

### Community 84 - "server.mjs"
Cohesion: 0.32
Nodes (6): API_URL, BARGE_IN_RMS_THRESHOLD, computeRms(), PORT, sendAudioFrame(), server

### Community 85 - "App\Models\Contact"
Cohesion: 0.05
Nodes (8): LoyaltyController, LoyaltyTransaction, {closure#2}(), ContactMergeService, {closure#1}(), {closure#1}(), {closure#2}(), LoyaltyService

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
Cohesion: 0.17
Nodes (5): {closure#1}(), InvoiceDunningService, AppointmentCancellationService, BookingEngineV4Service, SmsComplianceGuard

### Community 102 - "Symfony\Component\HttpFoundation\Response"
Cohesion: 0.16
Nodes (5): AuditActivity, EnsureValidLicenseMiddleware, RequestContextMiddleware, RequestTelemetryMiddleware, SecurityHeadersMiddleware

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

### Community 116 - "ContactController.php"
Cohesion: 0.05
Nodes (12): RoleEnum, ACCOUNTANT, BRANCH_MANAGER, CALL_AGENT, DEVELOPER, MARKETING, OWNER, RECEPTIONIST (+4 more)

### Community 117 - "vite.config.ts"
Cohesion: 0.20
Nodes (6): laravel-vite-plugin@^3.1, @tailwindcss/vite@^4.3.5, vite@^8.3.6, laravel-vite-plugin, @tailwindcss/vite, vite

### Community 118 - "app"
Cohesion: 0.25
Nodes (8): build, container_name, image, restart, volumes, context, dockerfile, app

### Community 120 - "App\Models\Lead"
Cohesion: 0.12
Nodes (6): {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), LeadController, LeadPolicy

### Community 123 - "React + TypeScript + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + TypeScript + Vite

### Community 124 - ".toMinor"
Cohesion: 0.17
Nodes (13): {closure#2}(), {closure#4}(), {closure#1}(), {closure#3}(), {closure#1}(), {closure#1}(), {closure#2}(), {closure#3}() (+5 more)

### Community 125 - "queue"
Cohesion: 0.33
Nodes (6): command, container_name, image, restart, volumes, queue

### Community 128 - "2026_12_17_000004_create_growth_and_inbox_tables.php"
Cohesion: 0.20
Nodes (7): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}()

### Community 136 - "CampaignStatusEnum"
Cohesion: 0.22
Nodes (7): CampaignStatusEnum, CANCELLED, COMPLETED, DRAFT, PAUSED, RUNNING, SCHEDULED

### Community 138 - "DNCEnforcementTest.php"
Cohesion: 0.36
Nodes (3): CallHoursValidator, CampaignEngine, CallHoursRestrictionTest

### Community 140 - "nginx"
Cohesion: 0.29
Nodes (7): container_name, depends_on, image, ports, restart, volumes, nginx

### Community 141 - "App\Models\DoNotCall"
Cohesion: 0.21
Nodes (3): {closure#25}(), {closure#26}(), DNCChecker

### Community 145 - ".enforceBranchInput"
Cohesion: 0.09
Nodes (3): FacilityProfileController, ModuleSettingsController, TreasurySettingsController

### Community 146 - "ReceptionistWorkspacePage.tsx"
Cohesion: 0.39
Nodes (5): WebRtcSoftphoneBarProps, useCallSocket(), UseCallSocketOptions, Call, @tanstack/react-query

### Community 148 - "Campaign.php"
Cohesion: 0.25
Nodes (4): CampaignTypeEnum, AUDIO, IVR, TTS

### Community 152 - "UserStatusEnum"
Cohesion: 0.33
Nodes (4): UserStatusEnum, ACTIVE, INACTIVE, SUSPENDED

### Community 153 - "2026_12_17_000002_create_lead_pipeline_tables.php"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 155 - "InboxPage.tsx"
Cohesion: 0.29
Nodes (6): Channel, channelLabels, channelTone, Conversation, InboxContact, InboxMessage

### Community 159 - "Contact.php"
Cohesion: 0.14
Nodes (9): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#6}(), {closure#7}(), RecordingCryptoService, {closure#1}() (+1 more)

### Community 160 - "0001_01_01_000002_create_jobs_table.php"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 161 - "2026_12_17_000001_create_double_entry_ledger_tables.php"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 170 - "App\Http\Controllers\Controller"
Cohesion: 0.07
Nodes (5): HealthController, VoipWebhookController, Contact, ContactObserver, SchedulerOtpSettingsTest

## Knowledge Gaps
- **60 isolated node(s):** `ACCOUNTANT`, `BRANCH_MANAGER`, `CALL_AGENT`, `DEVELOPER`, `MARKETING` (+55 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 959 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **87 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Contact` connect `App\Http\Controllers\Controller` to `Appointments & Audit Models`, `App\Models\User`, `Phase3GrowthAndInboxTest`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `Illuminate\Database\Eloquent\SoftDeletes`, `ContactController`, `Lead`, `SmsV4Controller.php`, `Illuminate\Http\Request`, `Illuminate\Database\Eloquent\Casts\Attribute`, `Contact.php`, `AppServiceProvider Module`, `Illuminate\Database\Eloquent\Relations\HasMany`, `Tests\TestCase`, `Appointment`, `App\Models\Appointment`, `Illuminate\Foundation\Testing\RefreshDatabase`, `SmsComplianceGuard`, `PatientEngagementService.php`, `MessagingController.php`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **What connects `ACCOUNTANT`, `BRANCH_MANAGER`, `CALL_AGENT` to the rest of the system?**
  _60 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `types/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07657657657657657 - nodes in this community are weakly interconnected._
- **Why does `CampaignCallCompleted` connect `CampaignCallCompleted` to `Call`, `Campaign`, `CampaignCallJob.php`?**
  _High betweenness centrality (0.016) - this node is a cross-community bridge._
- **Should `Appointments & Audit Models` be split into smaller, more focused modules?**
  _Cohesion score 0.04628704628704629 - nodes in this community are weakly interconnected._
- **Why does `User` connect `Illuminate\Foundation\Testing\RefreshDatabase` to `Appointments & Audit Models`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `Illuminate\Http\JsonResponse`, `.hasExplicitAllScope`, `Illuminate\Support\Str`, `DNCEnforcementTest.php`, `Illuminate\Database\Eloquent\Relations\HasMany`, `Commercial2026ReadinessTest`, `Tests\TestCase`, `App\Models\Contact`, `Appointment`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Should `App\Models\User` be split into smaller, more focused modules?**
  _Cohesion score 0.09393939393939393 - nodes in this community are weakly interconnected._