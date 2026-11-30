# Graph Report - kari-voip  (2026-11-28)

## Corpus Check
- 268 files · ~91,548 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 35 file(s) not represented in the graph (top: (none) 21, .woff2 5, .css 3)

## Summary
- 1792 nodes · 4387 edges · 124 communities (72 shown, 52 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 100 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b952100d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- types/index.ts
- Appointments & Audit Models
- User
- toPersianDigits
- VoiceReachHealthCommand.php
- Illuminate\Database\Eloquent\Relations\BelongsTo
- Illuminate\Http\JsonResponse
- Billing & Invoice Controller
- Docker Compose & Infrastructure
- Integration
- Contact
- Illuminate\Database\Eloquent\SoftDeletes
- Call
- ContactController.php
- Developer API & Webhook System
- Real-Time Reverb Call Events
- Illuminate\Http\Request
- Symfony\Component\HttpFoundation\Response
- Commercial Database Migrations
- frontend/package.json
- Call.php
- AI Receptionist & SMS Adapters
- Backend Build & Tooling
- TypeScript Compiler Config
- ReportsPage.tsx
- GenericSipAdapter
- react
- CampaignController Module
- Branch
- App.tsx
- tsconfig.node.json Module
- InitialSystemSeeder.php
- AppServiceProvider Module
- CampaignOutcomeEnum Module
- AsteriskAdapter
- 0001_01_01_000001_create_cache_table Module
- .store
- {closure#2}() Module
- Appointment
- tsconfig.json Module
- VoipWebhookController.php
- Controller
- CampaignCallJob.php
- IVRFlowEngine.php
- 0001_01_01_000000_create_users_table Module
- CampaignStatusEnum Module
- Commercial2026ReadinessTest.php
- SmsManager
- TelephonyAdapterInterface
- 2026_11_18_000100_create_telephony_tables Module
- bootstrap/app.php
- composer.json Module
- scripts Module
- 2026_11_15_070100_create_contacts_tables Module
- 2026_11_19_000100_create_campaigns_tables Module
- .handle
- Payment
- require Module
- require-dev Module
- 2026_11_15_065804_create_permission_tables Module
- VoiceReach REST API v1 Reference Module
- IssabelAdapter
- CallHoursRestrictionTest.php
- pestphp/pest-plugin Module
- AuthTest Module
- dependencies
- CampaignTypeEnum
- NoteTypeEnum Module
- Integration
- CallStatusEnum
- .oxlintrc.json Module
- SmsManager
- backend/README.md
- 2026_11_28_000400_add_enterprise_composite_indexes.php
- Enterprise2026UpgradesTest.php
- autoload Module
- 2026_11_19_000300_create_phase6_webhooks_tables Module
- TestCase
- ReceptionistWorkspacePage.tsx
- server.mjs
- DNCChecker
- ReportController.php
- Unit/ExampleTest Module
- autoload-dev Module
- extra Module
- Contact.php
- Illuminate\Support\Facades\Cache
- UserFactory.php
- InteractiveFlowCanvas.tsx
- Call
- VoiceReachInstallCommand.php
- UserController
- UserStatusEnum
- scripts
- CallRecorded
- WebhookSystemTest.php
- Laravel Application
- CallStarted
- LicenseVerifierService
- SystemHealthCommandTest
- Laravel Application
- RoleEnum
- vite.config.ts
- WebhookSignatureTest
- AppServiceProvider
- Illuminate\Database\Seeder
- scripts
- React + TypeScript + Vite

## God Nodes (most connected - your core abstractions)
1. `User` - 92 edges
2. `TestCase` - 54 edges
3. `toPersianDigits()` - 49 edges
4. `Button` - 48 edges
5. `react` - 47 edges
6. `Campaign` - 47 edges
7. `Contact` - 44 edges
8. `Call` - 42 edges
9. `Invoice` - 40 edges
10. `Appointment` - 36 edges

## Surprising Connections (you probably didn't know these)
- `{closure#2}()` --calls--> `OpenAICompatibleAdapter`  [INFERRED]
  backend/app/Providers/AppServiceProvider.php → backend/app/Services/AI/Adapters/OpenAICompatibleAdapter.php
- `{closure#1}()` --references--> `DispatchWebhookJob`  [EXTRACTED]
  backend/tests/Feature/Enterprise2026UpgradesTest.php → backend/app/Jobs/DispatchWebhookJob.php
- `CampaignController` --references--> `DNCChecker`  [EXTRACTED]
  backend/app/Http/Controllers/Api/V1/CampaignController.php → backend/app/Services/Campaign/DNCChecker.php
- `DncController` --references--> `DNCChecker`  [EXTRACTED]
  backend/app/Http/Controllers/Api/V1/DncController.php → backend/app/Services/Campaign/DNCChecker.php
- `CampaignEngine` --references--> `DNCChecker`  [EXTRACTED]
  backend/app/Services/Campaign/CampaignEngine.php → backend/app/Services/Campaign/DNCChecker.php

## Import Cycles
- None detected.

## Communities (124 total, 52 thin omitted)

### Community 0 - "types/index.ts"
Cohesion: 0.08
Nodes (45): DeleteButton(), DeleteButtonProps, InteractiveFlowCanvas(), ButtonProps, CardProps, InputProps, DncModalProps, VoipWizardModalProps (+37 more)

### Community 1 - "Appointments & Audit Models"
Cohesion: 0.08
Nodes (14): AppointmentReminder, AuditLog, CallDisposition, CallEvent, CompanyProfile, Holiday, InvoiceTemplate, LoginAttempt (+6 more)

### Community 2 - "User"
Cohesion: 0.06
Nodes (9): User, AppointmentPolicy, BranchPolicy, CallPolicy, CampaignPolicy, InvoicePolicy, UserPolicy, {closure#1}() (+1 more)

### Community 3 - "toPersianDigits"
Cohesion: 0.21
Nodes (35): InvoiceReceiptPrinter(), InvoiceReceiptPrinterProps, FileUpload(), Badge(), Button, Card(), EmptyState(), EmptyStateProps (+27 more)

### Community 5 - "Illuminate\Database\Eloquent\Relations\BelongsTo"
Cohesion: 0.06
Nodes (7): AccountingLog, CampaignCallLog, ContactFile, ContactMerge, CreditNote, InvoiceItem, MessageLog

### Community 6 - "Illuminate\Http\JsonResponse"
Cohesion: 0.13
Nodes (3): AppointmentController, IvrFlowController, ReportController

### Community 7 - "Billing & Invoice Controller"
Cohesion: 0.12
Nodes (5): InvoiceController, Invoice, {closure#1}(), InvoiceService, PaymentService

### Community 8 - "Docker Compose & Infrastructure"
Cohesion: 0.06
Nodes (39): build, depends_on, environment, volumes, context, dockerfile, MYSQL_DATABASE, MYSQL_PASSWORD (+31 more)

### Community 10 - "Integration"
Cohesion: 0.11
Nodes (4): CampaignWorkflow, Integration, IvrFlow, IvrSession

### Community 12 - "Illuminate\Database\Eloquent\SoftDeletes"
Cohesion: 0.07
Nodes (13): ContactSourceEnum, CALL, CAMPAIGN, ONLINE, REFERRAL, WALK_IN, ContactStatusEnum, ACTIVE (+5 more)

### Community 15 - "Developer API & Webhook System"
Cohesion: 0.11
Nodes (4): DeveloperController, Webhook, SafeWebhookUrl, WebhookDispatcherService

### Community 16 - "Real-Time Reverb Call Events"
Cohesion: 0.18
Nodes (4): CallTransferred, CampaignCallCompleted, CampaignCallStarted, DtmfReceived

### Community 18 - "Symfony\Component\HttpFoundation\Response"
Cohesion: 0.23
Nodes (3): AuditActivity, RequestContextMiddleware, SecurityHeadersMiddleware

### Community 19 - "Commercial Database Migrations"
Cohesion: 0.17
Nodes (18): {closure#1}(), {closure#10}(), {closure#11}(), {closure#12}(), {closure#13}(), {closure#14}(), {closure#15}(), {closure#16}() (+10 more)

### Community 20 - "frontend/package.json"
Cohesion: 0.15
Nodes (17): devDependencies, oxlint@^1.90.0, @types/node@^24.19.2, @types/react@^19.3.0, @types/react-dom@^19.3.0, typescript@~7.0.2, @vitejs/plugin-react@^6.1.2, name (+9 more)

### Community 21 - "Call.php"
Cohesion: 0.10
Nodes (8): CallDirectionEnum, INBOUND, OUTBOUND, CallTypeEnum, CAMPAIGN, IVR, MANUAL, {closure#1}()

### Community 22 - "AI Receptionist & SMS Adapters"
Cohesion: 0.15
Nodes (3): GhasedakAdapter, KavenegarAdapter, SmsAdapterInterface

### Community 23 - "Backend Build & Tooling"
Cohesion: 0.15
Nodes (16): devDependencies, concurrently@^10.0.3, laravel-vite-plugin@^3.1, tailwindcss@^4.0.0, @tailwindcss/vite@^4.0.0, vite@^8.0.0, tailwindcss, @tailwindcss/vite (+8 more)

### Community 24 - "TypeScript Compiler Config"
Cohesion: 0.10
Nodes (20): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+12 more)

### Community 25 - "ReportsPage.tsx"
Cohesion: 0.10
Nodes (29): ContextMenu(), ContextMenuItem, ContextMenuProps, BadgeProps, ModalProps, IdentityKind, IranianIdentityInput(), IranianIdentityInputProps (+21 more)

### Community 27 - "react"
Cohesion: 0.16
Nodes (23): ActionItem, CommandPalette(), FileUploadProps, DockItem, MenuDock(), MenuDockProps, AppLayout(), Header() (+15 more)

### Community 30 - "App.tsx"
Cohesion: 0.16
Nodes (21): AIReceptionistPage, App(), AppointmentsPage, BranchesPage, CallsHistoryPage, CampaignDetailPage, CampaignsPage, ContactProfilePage (+13 more)

### Community 32 - "tsconfig.node.json Module"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 33 - "InitialSystemSeeder.php"
Cohesion: 0.10
Nodes (4): CallQueue, CampaignContact, DoNotCall, InitialSystemSeeder

### Community 34 - "AppServiceProvider Module"
Cohesion: 0.10
Nodes (8): {closure#10}(), {closure#12}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}(), {closure#9}()

### Community 35 - "CampaignOutcomeEnum Module"
Cohesion: 0.13
Nodes (11): CampaignOutcomeEnum, ANSWERED, BUSY, COMPLETED, DTMF_SELECTED, FAILED, HUMAN_TRANSFER_REQUESTED, INVALID_NUMBER (+3 more)

### Community 37 - "0001_01_01_000001_create_cache_table Module"
Cohesion: 0.11
Nodes (7): {closure#1}(), {closure#2}(), {closure#1}(), {closure#2}(), {closure#3}(), {closure#1}(), {closure#1}()

### Community 39 - "{closure#2}() Module"
Cohesion: 0.21
Nodes (3): {closure#2}(), OpenAICompatibleAdapter, IntentDetector

### Community 40 - "Appointment"
Cohesion: 0.07
Nodes (7): {closure#2}(), Appointment, {closure#1}(), Service, Staff, {closure#2}(), AvailabilityEngine

### Community 41 - "tsconfig.json Module"
Cohesion: 0.14
Nodes (13): compilerOptions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+5 more)

### Community 42 - "VoipWebhookController.php"
Cohesion: 0.16
Nodes (3): CallEnded, CallMissed, VoipWebhookController

### Community 43 - "Controller"
Cohesion: 0.14
Nodes (4): CompanyController, RoleController, SetupController, Controller

### Community 44 - "CampaignCallJob.php"
Cohesion: 0.14
Nodes (5): CampaignCallJob, DispatchWebhookJob, {closure#1}(), {closure#2}(), DNCEnforcementTest

### Community 45 - "IVRFlowEngine.php"
Cohesion: 0.18
Nodes (3): AIAdapterInterface, IVRFlowEngine, VoiceGuardrailService

### Community 46 - "0001_01_01_000000_create_users_table Module"
Cohesion: 0.17
Nodes (9): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+1 more)

### Community 47 - "CampaignStatusEnum Module"
Cohesion: 0.15
Nodes (7): CampaignStatusEnum, CANCELLED, COMPLETED, DRAFT, PAUSED, RUNNING, SCHEDULED

### Community 49 - "SmsManager"
Cohesion: 0.16
Nodes (3): MessagingController, MessageTemplate, MessageTemplateEngine

### Community 51 - "2026_11_18_000100_create_telephony_tables Module"
Cohesion: 0.20
Nodes (7): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}()

### Community 52 - "bootstrap/app.php"
Cohesion: 0.24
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

### Community 58 - "Payment"
Cohesion: 0.14
Nodes (4): Cheque, {closure#1}(), Payment, {closure#1}()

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

### Community 64 - "CallHoursRestrictionTest.php"
Cohesion: 0.26
Nodes (3): CallHoursValidator, CampaignEngine, CallHoursRestrictionTest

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

### Community 71 - "CallStatusEnum"
Cohesion: 0.20
Nodes (8): CallStatusEnum, ACTIVE, ENDED, FAILED, MISSED, ON_HOLD, RINGING, TRANSFERRED

### Community 72 - ".oxlintrc.json Module"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 75 - "backend/README.md"
Cohesion: 0.25
Nodes (7): About Laravel, Agentic Development, Code of Conduct, Contributing, Learning Laravel, License, Security Vulnerabilities

### Community 76 - "2026_11_28_000400_add_enterprise_composite_indexes.php"
Cohesion: 0.18
Nodes (8): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}()

### Community 78 - "autoload Module"
Cohesion: 0.40
Nodes (5): autoload, psr-4, App\\, Database\\Factories\\, Database\\Seeders\\

### Community 82 - "TestCase"
Cohesion: 0.05
Nodes (20): {closure#1}(), RoleAndPermissionSeeder, AppointmentAvailabilityTest, BranchTest, CallWorkspaceTest, CompanyTest, ContactImportTest, ContactTest (+12 more)

### Community 83 - "ReceptionistWorkspacePage.tsx"
Cohesion: 0.33
Nodes (6): WebRtcSoftphoneBar(), WebRtcSoftphoneBarProps, useCallSocket(), UseCallSocketOptions, Call, CallDisposition

### Community 84 - "server.mjs"
Cohesion: 0.32
Nodes (6): API_URL, BARGE_IN_RMS_THRESHOLD, computeRms(), PORT, sendAudioFrame(), server

### Community 89 - "autoload-dev Module"
Cohesion: 0.67
Nodes (3): autoload-dev, psr-4, Tests\\

### Community 90 - "extra Module"
Cohesion: 0.67
Nodes (3): extra, laravel, dont-discover

### Community 103 - "InteractiveFlowCanvas.tsx"
Cohesion: 0.33
Nodes (5): @xyflow/react@^13.0.3, FlowGraphEdge, FlowGraphNode, InteractiveFlowCanvasProps, @xyflow/react

### Community 107 - "UserStatusEnum"
Cohesion: 0.33
Nodes (4): UserStatusEnum, ACTIVE, INACTIVE, SUSPENDED

### Community 108 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 111 - "Laravel Application"
Cohesion: 0.50
Nodes (3): Agent Setup, Laravel Application, Prerequisites

### Community 115 - "Laravel Application"
Cohesion: 0.50
Nodes (3): Agent Setup, Laravel Application, Prerequisites

### Community 116 - "RoleEnum"
Cohesion: 0.18
Nodes (9): RoleEnum, ACCOUNTANT, BRANCH_MANAGER, CALL_AGENT, DEVELOPER, MARKETING, OWNER, RECEPTIONIST (+1 more)

### Community 117 - "vite.config.ts"
Cohesion: 0.25
Nodes (5): @tailwindcss/vite@^4.3.5, vite@^8.3.6, laravel-vite-plugin, @tailwindcss/vite, vite

### Community 121 - "scripts"
Cohesion: 0.67
Nodes (3): scripts, build, dev

### Community 123 - "React + TypeScript + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + TypeScript + Vite

## Knowledge Gaps
- **60 isolated node(s):** `ACCOUNTANT`, `BRANCH_MANAGER`, `CALL_AGENT`, `DEVELOPER`, `MARKETING` (+55 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 619 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **52 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `User` connect `User` to `Appointments & Audit Models`, `InitialSystemSeeder.php`, `AuthTest Module`, `UserFactory.php`, `VoiceReachInstallCommand.php`, `UserController`, `Controller`, `Contact`, `Illuminate\Database\Eloquent\SoftDeletes`, `CampaignCallJob.php`, `Enterprise2026UpgradesTest.php`, `WebhookSystemTest.php`, `Illuminate\Http\Request`, `TestCase`?**
  _High betweenness centrality (0.066) - this node is a cross-community bridge._
- **What connects `ACCOUNTANT`, `BRANCH_MANAGER`, `CALL_AGENT` to the rest of the system?**
  _60 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `types/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08469945355191257 - nodes in this community are weakly interconnected._
- **Why does `Campaign` connect `CampaignController Module` to `CallHoursRestrictionTest.php`, `InitialSystemSeeder.php`, `Appointments & Audit Models`, `User`, `CampaignCallJob.php`, `Illuminate\Database\Eloquent\SoftDeletes`, `CampaignStatusEnum Module`, `Real-Time Reverb Call Events`, `Illuminate\Http\Request`, `Symfony\Component\HttpFoundation\Response`, `DNCChecker`, `Call.php`, `.handle`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Should `Appointments & Audit Models` be split into smaller, more focused modules?**
  _Cohesion score 0.07568027210884354 - nodes in this community are weakly interconnected._
- **Why does `Contact` connect `Contact` to `Appointments & Audit Models`, `InitialSystemSeeder.php`, `Billing & Invoice Controller`, `Appointment`, `VoipWebhookController.php`, `Illuminate\Database\Eloquent\SoftDeletes`, `Enterprise2026UpgradesTest.php`, `ContactController.php`, `CampaignStatusEnum Module`, `SmsManager`, `TestCase`, `Call.php`, `WebhookSignatureTest`, `Payment`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Should `User` be split into smaller, more focused modules?**
  _Cohesion score 0.06262626262626263 - nodes in this community are weakly interconnected._