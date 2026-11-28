# Graph Report - kari-voip  (2026-11-28)

## Corpus Check
- 256 files · ~87,881 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 34 file(s) not represented in the graph (top: (none) 21, .woff2 5, .css 3)

## Summary
- 1702 nodes · 4191 edges · 106 communities (60 shown, 46 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 89 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `61cbd930`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- React Frontend & UI Components
- Appointments & Audit Models
- User
- SystemHealthCommandTest
- RoleEnum
- Illuminate\Database\Eloquent\Relations\BelongsTo
- AppointmentController
- Billing & Invoice Controller
- Docker Compose & Infrastructure
- Company & DNC Management
- IvrFlowController
- Illuminate\Database\Eloquent\Relations\HasMany
- InitialSystemSeeder.php
- Illuminate\Http\Request
- Customer 360 Contact Controller
- Developer API & Webhook System
- Real-Time Reverb Call Events
- Illuminate\Http\Request
- ReportController.php
- Commercial Database Migrations
- frontend/package.json
- Call.php
- AI Receptionist & SMS Adapters
- Backend Build & Tooling
- TypeScript Compiler Config
- TelephonyAdapterInterface
- GenericSipAdapter
- Enterprise2026UpgradesTest.php
- CampaignController Module
- Controller
- SetupController.php
- IVRFlowEngine.php
- tsconfig.node.json Module
- CallController.php
- AppServiceProvider Module
- CampaignOutcomeEnum Module
- AsteriskAdapter
- 0001_01_01_000001_create_cache_table Module
- .__construct() Module
- {closure#2}() Module
- Staff
- tsconfig.json Module
- CallMissed Module
- .__construct() Module
- CampaignCallJob.php
- .processInteraction
- 0001_01_01_000000_create_users_table Module
- CampaignStatusEnum Module
- Enterprise2026UpgradesTest.php
- SmsManager
- Appointment
- 2026_11_18_000100_create_telephony_tables Module
- RoleAndPermissionSeeder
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
- IssabelAdapter
- CallHoursValidator Module
- pestphp/pest-plugin Module
- AuthTest Module
- WebhookDispatcherService
- CampaignTypeEnum
- NoteTypeEnum Module
- 0001_01_01_000002_create_jobs_table Module
- CallStatusEnum
- .oxlintrc.json Module
- bootstrap/app.php
- CallEnded Module
- backend/README.md
- CallRecorded
- InvoiceItem
- autoload Module
- 2026_11_19_000300_create_phase6_webhooks_tables Module
- TestCase
- WebhookSignatureTest Module
- AppointmentPolicy
- Unit/ExampleTest Module
- autoload-dev Module
- extra Module
- InvoicePolicy
- UserFactory.php
- WebhookSystemTest.php
- Laravel Application
- Laravel Application
- ReportsAnalyticsTest.php
- FlowBuilderApiTest.php
- UserTest.php
- React + TypeScript + Vite

## God Nodes (most connected - your core abstractions)
1. `User` - 92 edges
2. `Call` - 56 edges
3. `TestCase` - 52 edges
4. `Campaign` - 48 edges
5. `Button` - 48 edges
6. `toPersianDigits()` - 45 edges
7. `Contact` - 44 edges
8. `react` - 42 edges
9. `Invoice` - 41 edges
10. `Badge()` - 36 edges

## Surprising Connections (you probably didn't know these)
- `{closure#1}()` --calls--> `RoleAndPermissionSeeder`  [INFERRED]
  backend/app/Http/Controllers/Api/V1/SetupController.php → backend/database/seeders/RoleAndPermissionSeeder.php
- `{closure#1}()` --references--> `DispatchWebhookJob`  [EXTRACTED]
  backend/tests/Feature/Enterprise2026UpgradesTest.php → backend/app/Jobs/DispatchWebhookJob.php
- `{closure#2}()` --calls--> `OpenAICompatibleAdapter`  [INFERRED]
  backend/app/Providers/AppServiceProvider.php → backend/app/Services/AI/Adapters/OpenAICompatibleAdapter.php
- `{closure#1}()` --references--> `Payment`  [EXTRACTED]
  backend/app/Services/Billing/PaymentService.php → backend/app/Models/Payment.php
- `DeveloperController` --references--> `WebhookDispatcherService`  [EXTRACTED]
  backend/app/Http/Controllers/Api/V1/DeveloperController.php → backend/app/Services/WebhookDispatcherService.php

## Import Cycles
- None detected.

## Communities (106 total, 46 thin omitted)

### Community 0 - "React Frontend & UI Components"
Cohesion: 0.06
Nodes (138): AIReceptionistPage, App(), AppointmentsPage, BranchesPage, CallsHistoryPage, CampaignDetailPage, CampaignsPage, ContactProfilePage (+130 more)

### Community 1 - "Appointments & Audit Models"
Cohesion: 0.07
Nodes (15): AppointmentReminder, AuditLog, CallEvent, CampaignWorkflow, CompanyProfile, Holiday, InvoiceTemplate, IvrFlow (+7 more)

### Community 2 - "User"
Cohesion: 0.07
Nodes (9): {closure#2}(), User, BranchPolicy, CallPolicy, CampaignPolicy, ContactPolicy, UserPolicy, {closure#1}() (+1 more)

### Community 4 - "RoleEnum"
Cohesion: 0.06
Nodes (16): VoiceReachBackupCommand, VoiceReachHealthCommand, VoiceReachInstallCommand, RoleEnum, ACCOUNTANT, BRANCH_MANAGER, CALL_AGENT, DEVELOPER (+8 more)

### Community 5 - "Illuminate\Database\Eloquent\Relations\BelongsTo"
Cohesion: 0.05
Nodes (7): AccountingLog, CampaignCallLog, Cheque, ContactFile, ContactMerge, CreditNote, IvrSession

### Community 7 - "Billing & Invoice Controller"
Cohesion: 0.11
Nodes (6): InvoiceController, Invoice, {closure#1}(), InvoiceService, {closure#1}(), PaymentService

### Community 8 - "Docker Compose & Infrastructure"
Cohesion: 0.06
Nodes (39): build, depends_on, environment, volumes, context, dockerfile, MYSQL_DATABASE, MYSQL_PASSWORD (+31 more)

### Community 11 - "Illuminate\Database\Eloquent\Relations\HasMany"
Cohesion: 0.09
Nodes (4): Branch, CallQueue, {closure#1}(), Webhook

### Community 12 - "InitialSystemSeeder.php"
Cohesion: 0.08
Nodes (14): ContactSourceEnum, CALL, CAMPAIGN, ONLINE, REFERRAL, WALK_IN, ContactStatusEnum, ACTIVE (+6 more)

### Community 17 - "Illuminate\Http\Request"
Cohesion: 0.11
Nodes (3): AuthController, BranchController, UserController

### Community 18 - "ReportController.php"
Cohesion: 0.14
Nodes (3): ReportController, AuditActivity, RequestContextMiddleware

### Community 19 - "Commercial Database Migrations"
Cohesion: 0.17
Nodes (18): {closure#1}(), {closure#10}(), {closure#11}(), {closure#12}(), {closure#13}(), {closure#14}(), {closure#15}(), {closure#16}() (+10 more)

### Community 20 - "frontend/package.json"
Cohesion: 0.06
Nodes (46): dependencies, axios@^1.21.1, clsx@^2.1.1, framer-motion@^14.14.0, lucide-react@^1.73.0, react@^19.3.1, react-dom@^19.3.1, react-is@^19.3.1 (+38 more)

### Community 21 - "Call.php"
Cohesion: 0.10
Nodes (8): CallDirectionEnum, INBOUND, OUTBOUND, CallTypeEnum, CAMPAIGN, IVR, MANUAL, {closure#1}()

### Community 22 - "AI Receptionist & SMS Adapters"
Cohesion: 0.14
Nodes (4): MessageTemplate, GhasedakAdapter, KavenegarAdapter, SmsAdapterInterface

### Community 23 - "Backend Build & Tooling"
Cohesion: 0.09
Nodes (20): devDependencies, concurrently@^10.0.3, laravel-vite-plugin@^3.1, tailwindcss@^4.0.0, @tailwindcss/vite@^4.0.0, vite@^8.0.0, tailwindcss, @tailwindcss/vite (+12 more)

### Community 24 - "TypeScript Compiler Config"
Cohesion: 0.10
Nodes (20): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+12 more)

### Community 26 - "GenericSipAdapter"
Cohesion: 0.11
Nodes (3): Integration, GenericSipAdapter, TelephonyManager

### Community 29 - "Controller"
Cohesion: 0.11
Nodes (4): CompanyController, DncController, VoipConfigController, Controller

### Community 32 - "tsconfig.node.json Module"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 34 - "AppServiceProvider Module"
Cohesion: 0.08
Nodes (10): AppServiceProvider, {closure#10}(), {closure#11}(), {closure#12}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}() (+2 more)

### Community 35 - "CampaignOutcomeEnum Module"
Cohesion: 0.13
Nodes (11): CampaignOutcomeEnum, ANSWERED, BUSY, COMPLETED, DTMF_SELECTED, FAILED, HUMAN_TRANSFER_REQUESTED, INVALID_NUMBER (+3 more)

### Community 37 - "0001_01_01_000001_create_cache_table Module"
Cohesion: 0.15
Nodes (4): {closure#1}(), {closure#2}(), {closure#1}(), {closure#1}()

### Community 39 - "{closure#2}() Module"
Cohesion: 0.21
Nodes (3): {closure#2}(), OpenAICompatibleAdapter, IntentDetector

### Community 40 - "Staff"
Cohesion: 0.17
Nodes (4): Service, Staff, {closure#2}(), AvailabilityEngine

### Community 41 - "tsconfig.json Module"
Cohesion: 0.14
Nodes (13): compilerOptions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+5 more)

### Community 42 - "CallMissed Module"
Cohesion: 0.14
Nodes (5): CallAnswered, CallMissed, DtmfReceived, VoipWebhookController, Call

### Community 44 - "CampaignCallJob.php"
Cohesion: 0.15
Nodes (5): CampaignCallJob, DispatchWebhookJob, {closure#1}(), {closure#2}(), DNCEnforcementTest

### Community 46 - "0001_01_01_000000_create_users_table Module"
Cohesion: 0.17
Nodes (9): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+1 more)

### Community 47 - "CampaignStatusEnum Module"
Cohesion: 0.18
Nodes (7): CampaignStatusEnum, CANCELLED, COMPLETED, DRAFT, PAUSED, RUNNING, SCHEDULED

### Community 49 - "SmsManager"
Cohesion: 0.16
Nodes (5): MessagingController, ReminderScheduler, MessageTemplateEngine, SmsManager, SMSAdapterTest

### Community 50 - "Appointment"
Cohesion: 0.17
Nodes (3): {closure#2}(), Appointment, {closure#1}()

### Community 51 - "2026_11_18_000100_create_telephony_tables Module"
Cohesion: 0.20
Nodes (7): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}()

### Community 52 - "RoleAndPermissionSeeder"
Cohesion: 0.12
Nodes (5): {closure#1}(), RoleAndPermissionSeeder, CompanyTest, DeveloperApiTokenTest, VoIPAdapterTest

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
Cohesion: 0.15
Nodes (3): MessageLog, {closure#1}(), Payment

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
Cohesion: 0.53
Nodes (3): CallHoursValidator, CampaignEngine, CallHoursRestrictionTest

### Community 65 - "pestphp/pest-plugin Module"
Cohesion: 0.29
Nodes (7): pestphp/pest-plugin, php-http/discovery, config, allow-plugins, optimize-autoloader, preferred-install, sort-packages

### Community 68 - "CampaignTypeEnum"
Cohesion: 0.33
Nodes (4): CampaignTypeEnum, AUDIO, IVR, TTS

### Community 69 - "NoteTypeEnum Module"
Cohesion: 0.18
Nodes (5): NoteTypeEnum, FOLLOW_UP, NOTE, TASK, ContactNote

### Community 70 - "0001_01_01_000002_create_jobs_table Module"
Cohesion: 0.33
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 71 - "CallStatusEnum"
Cohesion: 0.20
Nodes (8): CallStatusEnum, ACTIVE, ENDED, FAILED, MISSED, ON_HOLD, RINGING, TRANSFERRED

### Community 72 - ".oxlintrc.json Module"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 73 - "bootstrap/app.php"
Cohesion: 0.28
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 75 - "backend/README.md"
Cohesion: 0.25
Nodes (7): About Laravel, Agentic Development, Code of Conduct, Contributing, Learning Laravel, License, Security Vulnerabilities

### Community 78 - "autoload Module"
Cohesion: 0.40
Nodes (5): autoload, psr-4, App\\, Database\\Factories\\, Database\\Seeders\\

### Community 82 - "TestCase"
Cohesion: 0.06
Nodes (12): AIReceptionistFlowTest, AppointmentAvailabilityTest, BranchTest, CallWorkspaceTest, ContactImportTest, ContactTest, ExampleTest, InvoiceCalculationTest (+4 more)

### Community 89 - "autoload-dev Module"
Cohesion: 0.67
Nodes (3): autoload-dev, psr-4, Tests\\

### Community 90 - "extra Module"
Cohesion: 0.67
Nodes (3): extra, laravel, dont-discover

### Community 111 - "Laravel Application"
Cohesion: 0.50
Nodes (3): Agent Setup, Laravel Application, Prerequisites

### Community 115 - "Laravel Application"
Cohesion: 0.50
Nodes (3): Agent Setup, Laravel Application, Prerequisites

### Community 116 - "ReportsAnalyticsTest.php"
Cohesion: 0.22
Nodes (3): DatabaseSeeder, InitialSystemSeeder, ReportsAnalyticsTest

### Community 123 - "React + TypeScript + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + TypeScript + Vite

## Knowledge Gaps
- **60 isolated node(s):** `ACTIVE`, `INACTIVE`, `SUSPENDED`, `CALL`, `CAMPAIGN` (+55 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 577 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **46 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `User` connect `User` to `Appointments & Audit Models`, `RoleEnum`, `Illuminate\Database\Eloquent\Relations\HasMany`, `InitialSystemSeeder.php`, `Illuminate\Http\Request`, `ReportController.php`, `Controller`, `CampaignCallJob.php`, `SmsManager`, `RoleAndPermissionSeeder`, `AuthTest Module`, `TestCase`, `AppointmentPolicy`, `InvoicePolicy`, `UserFactory.php`, `WebhookSystemTest.php`, `ReportsAnalyticsTest.php`, `FlowBuilderApiTest.php`, `UserTest.php`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **What connects `ACTIVE`, `INACTIVE`, `SUSPENDED` to the rest of the system?**
  _60 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `React Frontend & UI Components` be split into smaller, more focused modules?**
  _Cohesion score 0.05664160401002506 - nodes in this community are weakly interconnected._
- **Why does `Call` connect `CallMissed Module` to `CallController.php`, `Appointments & Audit Models`, `User`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `CallEnded Module`, `CallRecorded`, `Illuminate\Http\Request`, `InitialSystemSeeder.php`, `Real-Time Reverb Call Events`, `Illuminate\Http\Request`, `ReportController.php`, `TestCase`, `Call.php`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **Should `Appointments & Audit Models` be split into smaller, more focused modules?**
  _Cohesion score 0.07164404223227752 - nodes in this community are weakly interconnected._
- **Why does `Campaign` connect `CampaignController Module` to `CallHoursValidator Module`, `Appointments & Audit Models`, `User`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `.__construct() Module`, `.__construct() Module`, `CampaignCallJob.php`, `Illuminate\Database\Eloquent\Relations\HasMany`, `InitialSystemSeeder.php`, `CampaignStatusEnum Module`, `Real-Time Reverb Call Events`, `ReportController.php`, `Call.php`, `.handle() Module`, `Controller`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Should `User` be split into smaller, more focused modules?**
  _Cohesion score 0.06802721088435375 - nodes in this community are weakly interconnected._