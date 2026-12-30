# WIRD Architecture

The canonical Arabic architecture document lives in the root [architecture.md](../architecture.md). This file summarizes the current repository structure, navigation, and Supabase-only backend boundary.

## Repository layout

```text
app/                 Expo Router routes ((auth), auth/callback, (tabs), quran, group, friends, notifications)
components/          Reusable UI components and AuthGuard
config/              Deep links, fonts, environment validation, and localization dictionaries
constants/           Theme tokens exported to components
features/            Isolated domain modules (auth validation, Quran metadata/bookmarks, streak engine)
hooks/               Shared UI hooks (color scheme, theme colors)
lib/                 Providers (Auth, Theme, Localization), formatting, and shared utilities
services/
  supabase/          Nullable Supabase client, chunked SecureStore adapter, RPC wrappers, safe error mapper
  notifications/     Local reminder scheduling via expo-notifications
supabase/
  migrations/        Chronological PostgreSQL schema, RLS, triggers, and SECURITY DEFINER RPCs
  functions/         Optional Edge Functions (scheduled reminders)
  tests/             pgTAP RLS & security regression tests
  seed.sql           Development-only fixtures (never run in production)
tests/               Vitest unit test suite
```

Legacy starter backend scaffolding (`server/`, `drizzle/`, `shared/`, tRPC, Express, MySQL) and unused audio/video plugins have been removed in P3; WIRD relies 100% on Supabase for Auth, PostgreSQL, RLS, Storage, Realtime, and Edge Functions.

## Authentication & data boundary

- `lib/auth-provider.tsx` owns session restoration, auth state transitions, profile loading, and sign-out.
- Screens call typed service modules under `services/supabase/` rather than accessing the Supabase client directly.
- `services/supabase/client.ts` uses `expo-secure-store` (chunked with AsyncStorage fallback) on native platforms and returns `null` when `EXPO_PUBLIC_SUPABASE_URL` or `EXPO_PUBLIC_SUPABASE_ANON_KEY` is absent.
- All privileged mutations (group creation, invitations, blocking, versioned wird plans, completions, streak summaries, account deletion) run inside hardened `SECURITY DEFINER` RPCs with `search_path = pg_catalog, public`.
- Only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are exposed to the client. No `service_role` key is ever bundled.

## Deep links & dev routes

- `config/deep-links.ts` defines the canonical `wird://` scheme shared with `app.config.ts`.
- `app/dev/theme-lab.tsx` is guarded by `__DEV__` and redirects to `/` in production builds.
