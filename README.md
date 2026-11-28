# ArogyaVoice

Every Language. Better Healthcare.

ArogyaVoice is a complete demo healthcare management platform built with Next.js, TypeScript, Tailwind CSS, Prisma, PostgreSQL, React Hook Form, Zod, Lucide icons, and local mock adapters for translation, clinical summaries, OCR, and notifications.

## One-command Docker startup

```bash
docker compose up --build
```

Open http://localhost:3000.

Stop the stack:

```bash
docker compose down
```

Reset demo data:

```bash
docker compose down -v
docker compose up --build
```

## Local development

```bash
pnpm install
pnpm prisma validate
pnpm dev
```

For local PostgreSQL usage, copy `.env.example` to `.env` and point `DATABASE_URL` at your database. The app still opens without a local `.env` because the interactive demo uses browser-persistent seeded data.

## Demo limitations

- Voice recognition uses the browser Web Speech API when supported.
- Translation, clinical summaries, OCR extraction, and reminders use clearly labelled local mock adapters.
- Audio recordings are not persisted in demo mode.
- Clinical notes and prescription instructions require explicit doctor approval in the UI.

## Main modules

- Overview dashboard with derived metrics and charts.
- Patient directory and patient profile tabs.
- Appointment booking, rescheduling, cancellation, filters, and calendar/list views.
- Live queue with per-doctor daily token generation.
- Bidirectional multilingual consultation workspace.
- Consultation documentation with deterministic summary generation.
- Prescription upload, mock OCR extraction, verification workflow, and history.
- Medication schedules, reminder previews, adherence logs, and demo notifications.
- Medical records and simulated permission-controlled sharing.
- Role switching for clinic owner, doctor, receptionist, doctor's assistant, and patient.
