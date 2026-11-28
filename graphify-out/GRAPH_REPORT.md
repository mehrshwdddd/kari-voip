# Graph Report - kari-voip  (2026-11-28)

## Corpus Check
- 256 files · ~87,881 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 34 file(s) not represented in the graph (top: (none) 21, .woff2 5, .css 3)

## Summary
- 1660 nodes · 4191 edges · 124 communities (64 shown, 60 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 86 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ff057dda`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- React Frontend & UI Components
- Appointments & Audit Models
- User
- TestCase
- RoleEnum
- Illuminate\Database\Eloquent\Relations\BelongsTo
- Illuminate\Http\JsonResponse
- Billing & Invoice Controller
- Docker Compose & Infrastructure
- Company & DNC Management
- IvrFlowController
- Contact
- ContactSourceEnum
- Call Workspace & Telephony Controller
- Customer 360 Contact Controller
- Developer API & Webhook System
- Real-Time Reverb Call Events
- Illuminate\Http\Request
- Campaigns & Executive Reports
- Commercial Database Migrations
- frontend/package.json
- Telephony & Call Enums
- AI Receptionist & SMS Adapters
- Backend Build & Tooling
- TypeScript Compiler Config
- AsteriskAdapter
- CampaignCallJob
- CampaignController Module
- Controller
- RoleAndPermissionSeeder
- AccountingLog
- tsconfig.node.json Module
- InitialSystemSeeder.php
- AppServiceProvider Module
- CampaignOutcomeEnum Module
- MessageLog
- 0001_01_01_000001_create_cache_table Module
- .__construct() Module
- {closure#2}() Module
- Staff
- tsconfig.json Module
- CallMissed Module
- .__construct() Module
- CampaignCallJob.php
- .__construct() Module
- 0001_01_01_000000_create_users_table Module
- CampaignStatusEnum Module
- Enterprise2026UpgradesTest.php
- SmsManager
- VoiceReachInstallCommand.php
- 2026_11_18_000100_create_telephony_tables Module
- VoIPAdapterTest.php
- composer.json Module
- scripts Module
- 2026_11_15_070100_create_contacts_tables Module
- 2026_11_19_000100_create_campaigns_tables Module
- .handle() Module
- Payment Module
- require Module
- require-dev Module
- 2026_11_15_065804_create_permission_tables Module
- VoiceReach REST API v1 Reference Module
- CampaignPolicy Module
- CallHoursValidator Module
- pestphp/pest-plugin Module
- AuthTest Module
- Illuminate\Database\Eloquent\SoftDeletes
- NoteTypeEnum Module
- 0001_01_01_000002_create_jobs_table Module
- ContactTest Module
- .oxlintrc.json Module
- CallAnswered Module
- CallEnded Module
- backend/README.md
- CallStarted
- ContactStatusEnum
- autoload Module
- 2026_11_19_000300_create_phase6_webhooks_tables Module
- Illuminate\Foundation\Testing\RefreshDatabase
- RecordingAccessTest Module
- VoiceReachHealthCommand.php
- WebhookSignatureTest Module
- AppointmentPolicy
- Unit/ExampleTest Module
- autoload-dev Module
- extra Module
- BranchPolicy
- ContactPolicy
- InvoicePolicy
- UserFactory.php
- UserStatusEnum
- CallQueue
- ContactList
- ContactMerge
- IvrSession
- BranchTest.php
- DeveloperApiTokenTest.php
- WebhookSystemTest.php
- Laravel Application
- CallEvent
- ContactTag
- StaffTimeOff
- Laravel Application
- Illuminate\Database\Seeder
- ContactImportTest.php
- FlowBuilderApiTest.php
- InvoiceCalculationTest.php
- ReceiptPrinterStagesTest.php
- ReportsAnalyticsTest.php
- UserTest.php
- React + TypeScript + Vite

## God Nodes (most connected - your core abstractions)
1. `User` - 94 edges
2. `Call` - 57 edges
3. `TestCase` - 54 edges
4. `Campaign` - 48 edges
5. `Contact` - 48 edges
6. `Button` - 48 edges
7. `toPersianDigits()` - 45 edges
8. `react` - 42 edges
9. `Invoice` - 41 edges
10. `Appointment` - 39 edges

## Surprising Connections (you probably didn't know these)
- `{closure#9}()` --references--> `CallEnded`  [EXTRACTED]
  backend/app/Providers/AppServiceProvider.php → backend/app/Events/CallEnded.php
- `{closure#8}()` --references--> `CallStarted`  [EXTRACTED]
  backend/app/Providers/AppServiceProvider.php → backend/app/Events/CallStarted.php
- `{closure#2}()` --references--> `User`  [EXTRACTED]
  backend/app/Http/Controllers/Api/V1/ReportController.php → backend/app/Models/User.php
- `{closure#1}()` --references--> `DispatchWebhookJob`  [EXTRACTED]
  backend/tests/Feature/Enterprise2026UpgradesTest.php → backend/app/Jobs/DispatchWebhookJob.php
- `{closure#10}()` --references--> `Appointment`  [EXTRACTED]
  backend/app/Providers/AppServiceProvider.php → backend/app/Models/Appointment.php

## Import Cycles
- None detected.

## Communities (124 total, 60 thin omitted)

### Community 0 - "React Frontend & UI Components"
Cohesion: 0.06
Nodes (137): AIReceptionistPage, App(), AppointmentsPage, BranchesPage, CallsHistoryPage, CampaignDetailPage, CampaignsPage, ContactProfilePage (+129 more)

### Community 1 - "Appointments & Audit Models"
Cohesion: 0.08
Nodes (14): {closure#1}(), AppointmentReminder, AuditLog, CallDisposition, CompanyProfile, Holiday, {closure#1}(), InvoiceTemplate (+6 more)

### Community 2 - "User"
Cohesion: 0.12
Nodes (5): User, CallPolicy, UserPolicy, {closure#1}(), {closure#2}()

### Community 3 - "TestCase"
Cohesion: 0.19
Nodes (4): CompanyTest, ExampleTest, SystemHealthCommandTest, TestCase

### Community 4 - "RoleEnum"
Cohesion: 0.18
Nodes (9): RoleEnum, ACCOUNTANT, BRANCH_MANAGER, CALL_AGENT, DEVELOPER, MARKETING, OWNER, RECEPTIONIST (+1 more)

### Community 5 - "Illuminate\Database\Eloquent\Relations\BelongsTo"
Cohesion: 0.07
Nodes (4): CampaignCallLog, ContactFile, CreditNote, InvoiceItem

### Community 6 - "Illuminate\Http\JsonResponse"
Cohesion: 0.11
Nodes (5): AppointmentController, {closure#2}(), {closure#2}(), ReportController, Appointment

### Community 7 - "Billing & Invoice Controller"
Cohesion: 0.13
Nodes (5): InvoiceController, Invoice, {closure#1}(), InvoiceService, PaymentService

### Community 8 - "Docker Compose & Infrastructure"
Cohesion: 0.06
Nodes (39): build, depends_on, environment, volumes, context, dockerfile, MYSQL_DATABASE, MYSQL_PASSWORD (+31 more)

### Community 12 - "ContactSourceEnum"
Cohesion: 0.25
Nodes (6): ContactSourceEnum, CALL, CAMPAIGN, ONLINE, REFERRAL, WALK_IN

### Community 13 - "Call Workspace & Telephony Controller"
Cohesion: 0.13
Nodes (3): CallController, Call, TelephonyAdapterInterface

### Community 15 - "Developer API & Webhook System"
Cohesion: 0.11
Nodes (4): DeveloperController, Webhook, SafeWebhookUrl, WebhookDispatcherService

### Community 16 - "Real-Time Reverb Call Events"
Cohesion: 0.20
Nodes (3): CallTransferred, CampaignCallCompleted, CampaignCallStarted

### Community 18 - "Campaigns & Executive Reports"
Cohesion: 0.18
Nodes (5): AuditActivity, RequestContextMiddleware, {closure#1}(), {closure#2}(), {closure#3}()

### Community 19 - "Commercial Database Migrations"
Cohesion: 0.17
Nodes (18): {closure#1}(), {closure#10}(), {closure#11}(), {closure#12}(), {closure#13}(), {closure#14}(), {closure#15}(), {closure#16}() (+10 more)

### Community 20 - "frontend/package.json"
Cohesion: 0.05
Nodes (47): dependencies, axios@^1.21.1, clsx@^2.1.1, framer-motion@^14.14.0, lucide-react@^1.73.0, react@^19.3.1, react-dom@^19.3.1, react-is@^19.3.1 (+39 more)

### Community 21 - "Telephony & Call Enums"
Cohesion: 0.06
Nodes (16): CallDirectionEnum, INBOUND, OUTBOUND, CallStatusEnum, ACTIVE, ENDED, FAILED, MISSED (+8 more)

### Community 22 - "AI Receptionist & SMS Adapters"
Cohesion: 0.17
Nodes (3): GhasedakAdapter, KavenegarAdapter, SmsAdapterInterface

### Community 23 - "Backend Build & Tooling"
Cohesion: 0.09
Nodes (20): devDependencies, concurrently@^10.0.3, laravel-vite-plugin@^3.1, tailwindcss@^4.0.0, @tailwindcss/vite@^4.0.0, vite@^8.0.0, tailwindcss, @tailwindcss/vite (+12 more)

### Community 24 - "TypeScript Compiler Config"
Cohesion: 0.10
Nodes (20): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+12 more)

### Community 26 - "AsteriskAdapter"
Cohesion: 0.05
Nodes (6): VoipConfigController, Integration, AsteriskAdapter, GenericSipAdapter, IssabelAdapter, TelephonyManager

### Community 27 - "CampaignCallJob"
Cohesion: 0.19
Nodes (5): CampaignCallJob, CampaignRetryLogicTest, {closure#1}(), {closure#2}(), DNCEnforcementTest

### Community 29 - "Controller"
Cohesion: 0.12
Nodes (5): BranchController, CompanyController, DncController, Controller, Branch

### Community 30 - "RoleAndPermissionSeeder"
Cohesion: 0.29
Nodes (3): {closure#1}(), RoleAndPermissionSeeder, AppointmentAvailabilityTest

### Community 31 - "AccountingLog"
Cohesion: 0.12
Nodes (3): AccountingLog, Cheque, {closure#1}()

### Community 32 - "tsconfig.node.json Module"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 33 - "InitialSystemSeeder.php"
Cohesion: 0.13
Nodes (4): CampaignWorkflow, DoNotCall, IvrFlow, InitialSystemSeeder

### Community 34 - "AppServiceProvider Module"
Cohesion: 0.11
Nodes (9): AppServiceProvider, {closure#10}(), {closure#11}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+1 more)

### Community 35 - "CampaignOutcomeEnum Module"
Cohesion: 0.13
Nodes (11): CampaignOutcomeEnum, ANSWERED, BUSY, COMPLETED, DTMF_SELECTED, FAILED, HUMAN_TRANSFER_REQUESTED, INVALID_NUMBER (+3 more)

### Community 37 - "0001_01_01_000001_create_cache_table Module"
Cohesion: 0.15
Nodes (4): {closure#1}(), {closure#2}(), {closure#1}(), {closure#1}()

### Community 39 - "{closure#2}() Module"
Cohesion: 0.17
Nodes (3): {closure#2}(), OpenAICompatibleAdapter, IntentDetector

### Community 40 - "Staff"
Cohesion: 0.17
Nodes (3): Service, Staff, {closure#2}()

### Community 41 - "tsconfig.json Module"
Cohesion: 0.14
Nodes (13): compilerOptions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+5 more)

### Community 42 - "CallMissed Module"
Cohesion: 0.13
Nodes (4): CallMissed, CallRecorded, DtmfReceived, VoipWebhookController

### Community 45 - ".__construct() Module"
Cohesion: 0.18
Nodes (4): AIAdapterInterface, IVRFlowEngine, VoiceGuardrailService, AvailabilityEngine

### Community 46 - "0001_01_01_000000_create_users_table Module"
Cohesion: 0.17
Nodes (9): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+1 more)

### Community 47 - "CampaignStatusEnum Module"
Cohesion: 0.18
Nodes (7): CampaignStatusEnum, CANCELLED, COMPLETED, DRAFT, PAUSED, RUNNING, SCHEDULED

### Community 49 - "SmsManager"
Cohesion: 0.15
Nodes (5): MessagingController, MessageTemplate, MessageTemplateEngine, SmsManager, SMSAdapterTest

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

### Community 58 - "Payment Module"
Cohesion: 0.20
Nodes (3): {closure#1}(), Payment, {closure#12}()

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

### Community 64 - "CallHoursValidator Module"
Cohesion: 0.39
Nodes (3): CallHoursValidator, CampaignEngine, CallHoursRestrictionTest

### Community 65 - "pestphp/pest-plugin Module"
Cohesion: 0.29
Nodes (7): pestphp/pest-plugin, php-http/discovery, config, allow-plugins, optimize-autoloader, preferred-install, sort-packages

### Community 68 - "Illuminate\Database\Eloquent\SoftDeletes"
Cohesion: 0.13
Nodes (4): CampaignTypeEnum, AUDIO, IVR, TTS

### Community 69 - "NoteTypeEnum Module"
Cohesion: 0.18
Nodes (5): NoteTypeEnum, FOLLOW_UP, NOTE, TASK, ContactNote

### Community 70 - "0001_01_01_000002_create_jobs_table Module"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 72 - ".oxlintrc.json Module"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 75 - "backend/README.md"
Cohesion: 0.25
Nodes (7): About Laravel, Agentic Development, Code of Conduct, Contributing, Learning Laravel, License, Security Vulnerabilities

### Community 77 - "ContactStatusEnum"
Cohesion: 0.29
Nodes (5): ContactStatusEnum, ACTIVE, BLOCKED, INACTIVE, VIP

### Community 78 - "autoload Module"
Cohesion: 0.40
Nodes (5): autoload, psr-4, App\\, Database\\Factories\\, Database\\Seeders\\

### Community 82 - "Illuminate\Foundation\Testing\RefreshDatabase"
Cohesion: 0.19
Nodes (3): AIReceptionistFlowTest, CallWorkspaceTest, SetupWizardTest

### Community 89 - "autoload-dev Module"
Cohesion: 0.67
Nodes (3): autoload-dev, psr-4, Tests\\

### Community 90 - "extra Module"
Cohesion: 0.67
Nodes (3): extra, laravel, dont-discover

### Community 103 - "UserStatusEnum"
Cohesion: 0.33
Nodes (4): UserStatusEnum, ACTIVE, INACTIVE, SUSPENDED

### Community 111 - "Laravel Application"
Cohesion: 0.50
Nodes (3): Agent Setup, Laravel Application, Prerequisites

### Community 115 - "Laravel Application"
Cohesion: 0.50
Nodes (3): Agent Setup, Laravel Application, Prerequisites

### Community 123 - "React + TypeScript + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + TypeScript + Vite

## Knowledge Gaps
- **60 isolated node(s):** `INBOUND`, `OUTBOUND`, `RINGING`, `ACTIVE`, `ON_HOLD` (+55 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 559 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **60 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `User` connect `User` to `Appointments & Audit Models`, `TestCase`, `Illuminate\Http\JsonResponse`, `Contact`, `Illuminate\Http\Request`, `CampaignCallJob`, `RoleAndPermissionSeeder`, `InitialSystemSeeder.php`, `Enterprise2026UpgradesTest.php`, `SmsManager`, `VoiceReachInstallCommand.php`, `VoIPAdapterTest.php`, `CampaignPolicy Module`, `AuthTest Module`, `Illuminate\Database\Eloquent\SoftDeletes`, `ContactTest Module`, `Illuminate\Foundation\Testing\RefreshDatabase`, `RecordingAccessTest Module`, `AppointmentPolicy`, `BranchPolicy`, `ContactPolicy`, `InvoicePolicy`, `UserFactory.php`, `BranchTest.php`, `DeveloperApiTokenTest.php`, `WebhookSystemTest.php`, `ContactImportTest.php`, `FlowBuilderApiTest.php`, `InvoiceCalculationTest.php`, `ReceiptPrinterStagesTest.php`, `ReportsAnalyticsTest.php`, `UserTest.php`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._
- **What connects `INBOUND`, `OUTBOUND`, `RINGING` to the rest of the system?**
  _60 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `React Frontend & UI Components` be split into smaller, more focused modules?**
  _Cohesion score 0.05713159968479117 - nodes in this community are weakly interconnected._
- **Why does `Call` connect `Call Workspace & Telephony Controller` to `Appointments & Audit Models`, `User`, `InitialSystemSeeder.php`, `Illuminate\Database\Eloquent\SoftDeletes`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `Illuminate\Http\JsonResponse`, `CallAnswered Module`, `CallEnded Module`, `CallMissed Module`, `CallStarted`, `.__construct() Module`, `Real-Time Reverb Call Events`, `RecordingAccessTest Module`, `Telephony & Call Enums`, `Payment Module`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Should `Appointments & Audit Models` be split into smaller, more focused modules?**
  _Cohesion score 0.07922705314009662 - nodes in this community are weakly interconnected._
- **Why does `Campaign` connect `CampaignController Module` to `CallHoursValidator Module`, `Appointments & Audit Models`, `InitialSystemSeeder.php`, `Illuminate\Database\Eloquent\SoftDeletes`, `.__construct() Module`, `Illuminate\Http\JsonResponse`, `.__construct() Module`, `CampaignCallJob.php`, `CampaignStatusEnum Module`, `Real-Time Reverb Call Events`, `.handle() Module`, `CampaignCallJob`, `Controller`, `CampaignPolicy Module`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Should `User` be split into smaller, more focused modules?**
  _Cohesion score 0.11965811965811966 - nodes in this community are weakly interconnected._