# WIRD Architecture

The canonical architecture is documented in the root [architecture.md](../architecture.md). This file is the docs-facing entry point for the project structure, Expo Router navigation, Supabase boundary, environment policy, and Manus-managed mobile build strategy.

The project intentionally keeps its modules at the repository root because the fixed managed Mobile starter already owns `app/`, `components/`, `hooks/`, `lib/`, `server/`, and `drizzle/`. New WIRD code is isolated in `features/`, `services/`, `config/`, and `types/` without overlaying a second `src/` tree.

## Phase 3 authentication boundary

`lib/auth-provider.tsx` owns session restoration, auth state transitions, profile loading, and sign-out. Screens call the small service boundary in `services/supabase/auth.ts`; they do not access the Supabase client directly for business operations. The client is nullable when `EXPO_PUBLIC_SUPABASE_URL` or `EXPO_PUBLIC_SUPABASE_ANON_KEY` is absent, allowing the UI to show a configuration state instead of crashing.

The `profiles` table is created by `supabase/migrations/20261219203500_profiles_and_auth.sql`. It is linked one-to-one to `auth.users`, has case-insensitive username uniqueness, format/length constraints, an updated-at trigger, and an auth-user trigger that creates a profile from signup metadata. RLS allows authenticated profile reads and only allows a user to update their own row. The mobile app contains no service-role key and never stores passwords.

The auth routes are `(auth)/login`, `(auth)/register`, `(auth)/verify`, `(auth)/forgot`, `(auth)/reset`, and `auth/callback`. `app/index.tsx` routes from the central provider state, while `(tabs)/_layout.tsx` refuses access unless the state is `authenticated`. `config/deep-links.ts` keeps the app scheme and recovery callback URL in one place; the actual scheme is generated from `app.config.ts` and is not a production web URL.

Phase 3 intentionally does not implement Friends/Groups backend, Quran completion, streak calculations, notification delivery, payments, chat, or social feed backend.
