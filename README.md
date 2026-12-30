# WIRD | وِرد

> وردك اليومي، ورفقة تعينك على الثبات.  
> Your daily Quran wird, with quiet companionship that helps you stay consistent.

WIRD is a private, calm daily Quran reading companion built with **Expo Router**, **React Native**, **TypeScript**, **NativeWind**, and **Supabase**. Accounts, friendships, groups, and completions stay private — with no public leaderboards, chats, or proof photos.

## Highlights

- **Offline Quran Reader**: Bundled Tanzil Uthmani v1.1 dataset (114 surahs, 6,236 ayahs) with `Amiri Quran` typography and bookmark sync.
- **Private Groups & Friend-Only Invitations**: No self-joining or forced additions; group creation, invitations, blocking, and versioned wird plans run through hardened `SECURITY DEFINER` RPCs.
- **Server-Authoritative Streaks**: Daily completions (`record_wird_completion`) compute dates strictly on the server in each group's IANA timezone.
- **Bilingual & Theme-Ready**: English and Arabic (RTL) with light, dark, and system themes.
- **Notifications & Reminders**: In-app notifications, Realtime updates, local reminders, and optional scheduled Edge Function (`supabase/functions/send-wird-reminders/`).

## Tech Stack

- **Mobile / Web**: Expo SDK 58, React Native `0.88.1`, Expo Router, React 19, TypeScript, NativeWind
- **Backend**: Supabase (PostgreSQL, Auth, RLS, Storage, Realtime, Edge Functions)
- **Testing & Quality**: Vitest, ESLint (`eslint-config-expo`), TypeScript strict check, pgTAP (`supabase/tests/rls_policies.test.sql`), GitHub Actions CI

## Getting Started

### Prerequisites

- Node.js **22.x**
- pnpm **9.x** (`packageManager: pnpm@9.12.0`)

### Install

```bash
pnpm install --frozen-lockfile
```

### Configure environment

Copy `.env.example` to `.env` and fill in your **public** Supabase client settings only:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

> Never put a Supabase `service_role` key in Expo variables or commit `.env` files.

### Run locally

```bash
pnpm dev        # Expo web dev server (port 8081)
pnpm android    # Open on Android
pnpm ios        # Open on iOS
```

## Verification Commands

```bash
CI=1 pnpm check         # TypeScript typecheck
CI=1 pnpm lint          # Expo ESLint checks
CI=1 pnpm test          # Vitest unit tests
pnpm validate:quran     # Verify bundled Quran dataset SHA-256 & counts
CI=1 npx expo config --json
CI=1 pnpm export:web    # Static web export
```

For Supabase migrations, redirect URLs (`wird://auth/callback`), development seed data (`supabase/seed.sql`), and pgTAP RLS tests (`supabase test db`), see [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Project Status

See [progress.md](progress.md) for phase-by-phase status:

- **P0 & P1**: Merged to `main` (security remediations, invitations, real server-backed flows, avatar upload, account deletion).
- **P2**: Quran reader sync, notifications, reminders, and i18n/RTL polish.
- **P3**: Legacy template cleanup (`server/`, `drizzle/`, `trpc`, `expo-audio`, `expo-video`), deep-link config fix, CI workflow, expanded unit & pgTAP tests, and updated docs.
- **P4 (Phase 8)**: Pending live verification against an authorized Supabase project and physical Android/iOS builds.

## Repository Structure

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [architecture.md](architecture.md).
