# VoiceReach Medical OS — Product Playbook

## 1. Product Definition
**VoiceReach Medical OS** is a Persian, RTL-first healthcare operations platform for Iranian medical practices — scaling cleanly via modular **Facility Profiles** from a solo doctor practice to aesthetic/dental clinics, multi-specialty polyclinics, and hospitals/surgery centers.

Primary product promise:
> «هیچ تماس یا پیامی از دست نمی‌رود؛ منشی هوشمند نوبت می‌گیرد، پیگیری می‌کند و درآمد مرکز درمانی را افزایش می‌دهد.»

## 2. Modular Facility Profiles (`facility_profile`)
- **Solo Doctor (`solo_doctor`)**: Patient record, 4-layer booking, reminders, light EMR, basic billing. Hides beds/OR/multi-branch clutter.
- **Clinic (`clinic` — Aesthetic / Dental / Dermatology)**: Adds packages/bundles, reception queue, devices/chairs (`clinical_resources`), deposits, waitlist, and AI receptionist.
- **Polyclinic (`polyclinic` — Multi-Specialty)**: Adds multi-branch, inter-doctor referrals, exam rooms, and department analytics.
- **Hospital / Surgery Center (`hospital`)**: Activates full `clinical_resources` (`bed`, `operating_room`), live bed/OR occupancy, and enterprise audit/API modules.

## 3. Iranian Communication Channels (MVP)
- **Primary**: Service-line Pattern SMS (`sendPattern`) + Scheduled Reminders with Quiet Hours & auto-cancel on cancellation.
- **Domestic Messengers**: Bale & Eitaa bot adapters (replacing Meta WhatsApp/Instagram in MVP due to sanctions/filtering).
- **Direct**: Web chat & self-service portal.

## 4. Core Safety & Financial Guardrails
- **AI Clinical Safety**: AI must NEVER diagnose, prescribe, give medication dosages, or manage emergencies; urgent keywords/complaints/pregnancy/minors trigger immediate human handoff.
- **Clinical Privacy**: Receptionists cannot view Light EMR clinical notes by default; every access to sensitive patient data is logged in `patient_access_logs`; phone numbers are masked without `contacts.phone.unmask`.
- **Financial Integrity**: Exact decimal/integer arithmetic (never raw float), explicit currency, server-side totals, Idempotency-Key enforcement, immutable `accounting_logs`, and locked finalized invoices.

## 5. Core KPIs
1. Missed Call Rate
2. Booking Conversion Rate
3. No-Show Rate
4. Slot & Clinical Resource Utilization (Doctors / Chairs / Beds / OR)
5. Patient Retention Rate
6. Revenue per Patient
7. Average Wait Time (Check-in to Visit Start)
8. Financial Collection Rate
