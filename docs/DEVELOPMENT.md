# WIRD Development

## Prerequisites

Use Node.js 22.x and pnpm 9.x for the current managed starter. Expo SDK 58 is pinned by the project. Android SDK/ADB, Xcode, the Supabase CLI, and EAS CLI are optional local tools; the current Manus Sandbox does not provide Android or iOS native build toolchains, so native release builds are performed through the Manus Dashboard/EAS workflow after configuration is complete.

## Install and run

```bash
pnpm install
pnpm check
pnpm lint
pnpm test
```

The managed Mobile runtime owns the two development listeners:

```text
API: pnpm dev:server on port 3000
Metro: pnpm dev:metro on port 8081
```

Do not put production credentials in the repository. Copy `.env.example` to a local environment file and provide only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` when a user-authorized Supabase project is available.

## Supabase workflow

Supabase CLI is not installed in the current Sandbox. The repository reserves `supabase/migrations/`, `supabase/functions/`, and `supabase/seed.sql` for later development. No production database was connected and no schema was created in Phase 1.

## Native builds

The `eas.json` file defines `development`, `preview`, and `production` profiles. The preview profile requests an Android APK. Run native builds from the project Dashboard after selecting the configured profile; do not claim a device or iOS build without an actual build result.

## Useful commands

```bash
CI=1 pnpm check
CI=1 pnpm lint
CI=1 pnpm test
CI=1 npx expo config --json
CI=1 npx expo export --platform web
```
