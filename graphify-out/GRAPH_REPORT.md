# Graph Report - kari-voip  (2026-11-28)

## Corpus Check
- 271 files · ~91,929 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 35 file(s) not represented in the graph (top: (none) 21, .woff2 5, .css 3)

## Summary
- 1807 nodes · 4417 edges · 117 communities (71 shown, 46 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 104 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `16a3081a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- types/index.ts
- Appointments & Audit Models
- User
- toPersianDigits
- VoiceReachHealthCommand.php
- Illuminate\Database\Eloquent\Relations\BelongsTo
- Appointment
- Billing & Invoice Controller
- Docker Compose & Infrastructure
- IvrFlowController
- Contact
- Illuminate\Database\Eloquent\SoftDeletes
- Call
- Developer API & Webhook System
- Call
- Illuminate\Http\Request
- Symfony\Component\HttpFoundation\Response
- Commercial Database Migrations
- frontend/package.json
- Payment
- AI Receptionist & SMS Adapters
- Backend Build & Tooling
- TypeScript Compiler Config
- ReportsPage.tsx
- GenericSipAdapter
- react
- CampaignController Module
- Illuminate\Http\JsonResponse
- App.tsx
- tsconfig.node.json Module
- CampaignContact
- AppServiceProvider Module
- CampaignOutcomeEnum Module
- AsteriskAdapter
- 0001_01_01_000001_create_cache_table Module
- .store
- IVRFlowEngine.php
- Staff
- tsconfig.json Module
- Button
- Controller
- CampaignCallJob.php
- Illuminate\Database\Eloquent\Relations\HasMany
- 0001_01_01_000000_create_users_table Module
- CampaignStatusEnum Module
- Commercial2026ReadinessTest.php
- InitialSystemSeeder.php
- TelephonyAdapterInterface
- 2026_11_18_000100_create_telephony_tables Module
- bootstrap/app.php
- composer.json Module
- scripts Module
- 2026_11_15_070100_create_contacts_tables Module
- 2026_11_19_000100_create_campaigns_tables Module
- .handle
- Branch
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
- RoleAndPermissionSeeder
- RecordingCryptoService
- .oxlintrc.json Module
- ContactMerge
- AppointmentReminder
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
- AIReceptionistFlowTest
- DeveloperApiTokenTest.php
- UserFactory.php
- InteractiveFlowCanvas.tsx
- InvoiceCalculationTest.php
- ReceiptPrinterStagesTest.php
- UserStatusEnum
- scripts
- WebhookSystemTest.php
- Laravel Application
- LicenseVerifierService
- Laravel Application
- RoleEnum
- vite.config.ts
- React + TypeScript + Vite

## God Nodes (most connected - your core abstractions)
1. `User` - 92 edges
2. `TestCase` - 54 edges
3. `toPersianDigits()` - 49 edges
4. `Button` - 48 edges
5. `Campaign` - 47 edges
6. `react` - 47 edges
7. `Contact` - 44 edges
8. `Call` - 42 edges
9. `Invoice` - 40 edges
10. `Appointment` - 36 edges

## Surprising Connections (you probably didn't know these)
- `{closure#2}()` --calls--> `OpenAICompatibleAdapter`  [INFERRED]
  backend/app/Providers/AppServiceProvider.php → backend/app/Services/AI/Adapters/OpenAICompatibleAdapter.php
- `InvoicesPage()` --calls--> `Badge()`  [EXTRACTED]
  frontend/src/features/billing/pages/InvoicesPage.tsx → frontend/src/components/ui/Badge.tsx
- `InvoicesPage()` --calls--> `Button`  [EXTRACTED]
  frontend/src/features/billing/pages/InvoicesPage.tsx → frontend/src/components/ui/Button.tsx
- `InvoicesPage()` --calls--> `EmptyState()`  [EXTRACTED]
  frontend/src/features/billing/pages/InvoicesPage.tsx → frontend/src/components/ui/EmptyState.tsx
- `InvoicesPage()` --calls--> `Input`  [EXTRACTED]
  frontend/src/features/billing/pages/InvoicesPage.tsx → frontend/src/components/ui/Input.tsx

## Import Cycles
- None detected.

## Communities (117 total, 46 thin omitted)

### Community 0 - "types/index.ts"
Cohesion: 0.07
Nodes (36): InteractiveFlowCanvas(), VoipWizardModal(), VoipWizardModalProps, SettingsPage(), AccountingLogEntry, AIInteractionSimulation, ApiToken, Appointment (+28 more)

### Community 1 - "Appointments & Audit Models"
Cohesion: 0.08
Nodes (13): AuditLog, CallEvent, CampaignWorkflow, CompanyProfile, DoNotCall, Holiday, InvoiceTemplate, IvrFlow (+5 more)

### Community 2 - "User"
Cohesion: 0.10
Nodes (6): User, AppointmentPolicy, InvoicePolicy, UserPolicy, {closure#1}(), {closure#2}()

### Community 3 - "toPersianDigits"
Cohesion: 0.22
Nodes (23): InvoiceReceiptPrinter(), InvoiceReceiptPrinterProps, ContextMenu(), Card(), CardProps, AppointmentsPage(), InvoicesPage(), ContactProfilePage() (+15 more)

### Community 4 - "VoiceReachHealthCommand.php"
Cohesion: 0.20
Nodes (4): VoiceReachBackupCommand, VoiceReachHealthCommand, VoiceReachInstallCommand, VoiceReachLicenseCommand

### Community 5 - "Illuminate\Database\Eloquent\Relations\BelongsTo"
Cohesion: 0.06
Nodes (8): AccountingLog, CampaignCallLog, Cheque, ContactFile, ContactNote, CreditNote, IvrSession, StaffBreak

### Community 6 - "Appointment"
Cohesion: 0.14
Nodes (3): AppointmentController, {closure#2}(), Appointment

### Community 7 - "Billing & Invoice Controller"
Cohesion: 0.06
Nodes (10): InvoiceController, MessagingController, {closure#1}(), Invoice, ReminderScheduler, {closure#1}(), InvoiceService, PaymentService (+2 more)

### Community 8 - "Docker Compose & Infrastructure"
Cohesion: 0.06
Nodes (39): build, depends_on, environment, volumes, context, dockerfile, MYSQL_DATABASE, MYSQL_PASSWORD (+31 more)

### Community 11 - "Contact"
Cohesion: 0.14
Nodes (3): Contact, ContactPolicy, CallWorkspaceTest

### Community 12 - "Illuminate\Database\Eloquent\SoftDeletes"
Cohesion: 0.08
Nodes (13): ContactSourceEnum, CALL, CAMPAIGN, ONLINE, REFERRAL, WALK_IN, ContactStatusEnum, ACTIVE (+5 more)

### Community 15 - "Developer API & Webhook System"
Cohesion: 0.12
Nodes (4): DeveloperController, Webhook, SafeWebhookUrl, WebhookDispatcherService

### Community 16 - "Call"
Cohesion: 0.06
Nodes (12): CallAnswered, CallEnded, CallMissed, CallRecorded, CallStarted, CallTransferred, CampaignCallCompleted, CampaignCallStarted (+4 more)

### Community 18 - "Symfony\Component\HttpFoundation\Response"
Cohesion: 0.18
Nodes (4): AuditActivity, EnsureValidLicenseMiddleware, RequestContextMiddleware, SecurityHeadersMiddleware

### Community 19 - "Commercial Database Migrations"
Cohesion: 0.17
Nodes (18): {closure#1}(), {closure#10}(), {closure#11}(), {closure#12}(), {closure#13}(), {closure#14}(), {closure#15}(), {closure#16}() (+10 more)

### Community 20 - "frontend/package.json"
Cohesion: 0.17
Nodes (15): devDependencies, oxlint@^1.90.0, @types/node@^24.19.2, @types/react@^19.3.0, @types/react-dom@^19.3.0, typescript@~7.0.2, name, private (+7 more)

### Community 21 - "Payment"
Cohesion: 0.12
Nodes (4): {closure#1}(), {closure#1}(), Payment, {closure#1}()

### Community 22 - "AI Receptionist & SMS Adapters"
Cohesion: 0.17
Nodes (3): GhasedakAdapter, KavenegarAdapter, SmsAdapterInterface

### Community 23 - "Backend Build & Tooling"
Cohesion: 0.13
Nodes (18): devDependencies, concurrently@^10.0.3, tailwindcss@^4.0.0, @tailwindcss/vite@^4.0.0, vite@^8.0.0, tailwindcss, @tailwindcss/vite, vite (+10 more)

### Community 24 - "TypeScript Compiler Config"
Cohesion: 0.10
Nodes (20): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+12 more)

### Community 25 - "ReportsPage.tsx"
Cohesion: 0.10
Nodes (26): ContextMenuItem, ContextMenuProps, BadgeProps, InputProps, ModalProps, IdentityKind, IranianIdentityInput(), IranianIdentityInputProps (+18 more)

### Community 27 - "react"
Cohesion: 0.15
Nodes (23): ActionItem, CommandPalette(), FileUploadProps, DockItem, MenuDock(), MenuDockProps, AppLayout(), Header() (+15 more)

### Community 28 - "CampaignController Module"
Cohesion: 0.15
Nodes (3): CampaignController, Campaign, CampaignPolicy

### Community 29 - "Illuminate\Http\JsonResponse"
Cohesion: 0.10
Nodes (5): BranchController, ContactController, ReportController, RoleController, UserController

### Community 30 - "App.tsx"
Cohesion: 0.16
Nodes (21): AIReceptionistPage, App(), AppointmentsPage, BranchesPage, CallsHistoryPage, CampaignDetailPage, CampaignsPage, ContactProfilePage (+13 more)

### Community 32 - "tsconfig.node.json Module"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 34 - "AppServiceProvider Module"
Cohesion: 0.08
Nodes (11): AppServiceProvider, {closure#10}(), {closure#12}(), {closure#13}(), {closure#14}(), {closure#4}(), {closure#5}(), {closure#6}() (+3 more)

### Community 35 - "CampaignOutcomeEnum Module"
Cohesion: 0.13
Nodes (11): CampaignOutcomeEnum, ANSWERED, BUSY, COMPLETED, DTMF_SELECTED, FAILED, HUMAN_TRANSFER_REQUESTED, INVALID_NUMBER (+3 more)

### Community 37 - "0001_01_01_000001_create_cache_table Module"
Cohesion: 0.11
Nodes (7): {closure#1}(), {closure#2}(), {closure#1}(), {closure#2}(), {closure#3}(), {closure#1}(), {closure#1}()

### Community 39 - "IVRFlowEngine.php"
Cohesion: 0.05
Nodes (22): CallDirectionEnum, INBOUND, OUTBOUND, CallStatusEnum, ACTIVE, ENDED, FAILED, MISSED (+14 more)

### Community 40 - "Staff"
Cohesion: 0.17
Nodes (3): Service, Staff, {closure#2}()

### Community 41 - "tsconfig.json Module"
Cohesion: 0.14
Nodes (13): compilerOptions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+5 more)

### Community 42 - "Button"
Cohesion: 0.26
Nodes (22): DeleteButton(), DeleteButtonProps, FileUpload(), Badge(), Button, ButtonProps, EmptyState(), EmptyStateProps (+14 more)

### Community 43 - "Controller"
Cohesion: 0.10
Nodes (5): CompanyController, SetupController, VoipConfigController, Controller, Integration

### Community 44 - "CampaignCallJob.php"
Cohesion: 0.16
Nodes (5): CampaignCallJob, DispatchWebhookJob, {closure#1}(), {closure#2}(), {closure#1}()

### Community 46 - "0001_01_01_000000_create_users_table Module"
Cohesion: 0.17
Nodes (9): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+1 more)

### Community 47 - "CampaignStatusEnum Module"
Cohesion: 0.15
Nodes (7): CampaignStatusEnum, CANCELLED, COMPLETED, DRAFT, PAUSED, RUNNING, SCHEDULED

### Community 49 - "InitialSystemSeeder.php"
Cohesion: 0.10
Nodes (5): CallDisposition, InvoiceItem, MessageLog, MessageTemplate, SmsProvider

### Community 51 - "2026_11_18_000100_create_telephony_tables Module"
Cohesion: 0.20
Nodes (7): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}()

### Community 52 - "bootstrap/app.php"
Cohesion: 0.22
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

### Community 58 - "Branch"
Cohesion: 0.10
Nodes (4): Branch, BranchPolicy, BranchTest, ContactTest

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

### Community 68 - "CampaignTypeEnum"
Cohesion: 0.33
Nodes (4): CampaignTypeEnum, AUDIO, IVR, TTS

### Community 69 - "NoteTypeEnum Module"
Cohesion: 0.33
Nodes (4): NoteTypeEnum, FOLLOW_UP, NOTE, TASK

### Community 70 - "RoleAndPermissionSeeder"
Cohesion: 0.12
Nodes (5): {closure#1}(), RoleAndPermissionSeeder, CallHoursRestrictionTest, DNCEnforcementTest, VoIPAdapterTest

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
Cohesion: 0.07
Nodes (13): AppointmentAvailabilityTest, CampaignRetryLogicTest, CompanyTest, ContactImportTest, ExampleTest, FlowBuilderApiTest, RecordingAccessTest, ReportsAnalyticsTest (+5 more)

### Community 83 - "ReceptionistWorkspacePage.tsx"
Cohesion: 0.33
Nodes (7): WebRtcSoftphoneBar(), WebRtcSoftphoneBarProps, ReceptionistWorkspacePage(), useCallSocket(), UseCallSocketOptions, Call, CallDisposition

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
Cohesion: 0.18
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
Cohesion: 0.09
Nodes (11): RoleEnum, ACCOUNTANT, BRANCH_MANAGER, CALL_AGENT, DEVELOPER, MARKETING, OWNER, RECEPTIONIST (+3 more)

### Community 117 - "vite.config.ts"
Cohesion: 0.18
Nodes (8): laravel-vite-plugin@^3.1, @tailwindcss/vite@^4.3.5, vite@^8.3.6, @vitejs/plugin-react@^6.1.2, laravel-vite-plugin, @tailwindcss/vite, vite, @vitejs/plugin-react

### Community 123 - "React + TypeScript + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + TypeScript + Vite

## Knowledge Gaps
- **60 isolated node(s):** `ACTIVE`, `INACTIVE`, `SUSPENDED`, `ACCOUNTANT`, `BRANCH_MANAGER` (+55 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 625 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **46 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `User` connect `User` to `Appointments & Audit Models`, `Contact`, `Call`, `Illuminate\Http\Request`, `CampaignController Module`, `Illuminate\Http\JsonResponse`, `Controller`, `Illuminate\Database\Eloquent\Relations\HasMany`, `InitialSystemSeeder.php`, `Branch`, `AuthTest Module`, `RoleAndPermissionSeeder`, `TestCase`, `AIReceptionistFlowTest`, `DeveloperApiTokenTest.php`, `UserFactory.php`, `InvoiceCalculationTest.php`, `ReceiptPrinterStagesTest.php`, `UserStatusEnum`, `WebhookSystemTest.php`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **What connects `ACTIVE`, `INACTIVE`, `SUSPENDED` to the rest of the system?**
  _60 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `types/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06707317073170732 - nodes in this community are weakly interconnected._
- **Why does `Call` connect `Call` to `Appointments & Audit Models`, `IVRFlowEngine.php`, `Call`, `InitialSystemSeeder.php`, `TestCase`, `Payment`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Should `Appointments & Audit Models` be split into smaller, more focused modules?**
  _Cohesion score 0.0786308973172988 - nodes in this community are weakly interconnected._
- **Why does `Campaign` connect `CampaignController Module` to `CallHoursRestrictionTest.php`, `CampaignContact`, `Appointments & Audit Models`, `Illuminate\Database\Eloquent\Relations\BelongsTo`, `RoleAndPermissionSeeder`, `CampaignCallJob.php`, `Illuminate\Database\Eloquent\Relations\HasMany`, `CampaignStatusEnum Module`, `Call`, `Illuminate\Http\Request`, `Symfony\Component\HttpFoundation\Response`, `InitialSystemSeeder.php`, `TestCase`, `Payment`, `.handle`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Should `User` be split into smaller, more focused modules?**
  _Cohesion score 0.09982174688057041 - nodes in this community are weakly interconnected._