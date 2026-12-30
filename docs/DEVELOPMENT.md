# WIRD Development

## Prerequisites

- **Node.js 22.x** and **pnpm 9.x** (`packageManager` is pinned to `pnpm@9.12.0`).
- **Expo SDK 58** (React Native `0.88.1`, Expo Router `~58`).
- Optional local tools for native/backend testing: Android SDK/ADB, Xcode, Supabase CLI (with Docker for local PostgreSQL + pgTAP), and EAS CLI.

## Install and verify

```bash
pnpm install --frozen-lockfile
CI=1 pnpm check
CI=1 pnpm lint
CI=1 pnpm test
pnpm validate:quran
```

Run the Expo dev server:

```bash
pnpm dev        # Alias for pnpm dev:metro (web on port 8081)
pnpm android    # Expo dev server for Android
pnpm ios        # Expo dev server for iOS
```

## Environment variables

Copy `.env.example` to `.env` for local development and provide **public client keys only**:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Optional build-time override before store release:

```env
EXPO_PUBLIC_APP_BUNDLE_ID=app.wird.dev
```

Never place a Supabase `service_role` key, database password, or signing secret in Expo variables or the mobile bundle.

## Supabase setup and migrations

Apply all migrations in `supabase/migrations/` in chronological order on an **authorized development project** (or locally with `supabase start && supabase db reset`):

1. `20261219203500_profiles_and_auth.sql`
2. `20261223070000_phase3_security_remediation.sql`
3. `20261223160000_phase4_friends_and_groups.sql`
4. `20261223170000_phases5_to_7_wird_streaks_notifications.sql`
5. `20261224100000_phase4a_friend_lifecycle.sql`
6. `20261224110000_phase4a_friendship_grants.sql`
7. `20261224120000_phase4a_friend_search_and_concurrency.sql`
8. `20261224130000_phase4a_group_membership_probe_hardening.sql`
9. `20261229140000_p0_security_and_invitations.sql`
10. `20261229150000_p1_summaries_streaks_storage_account.sql`
11. `20261229160000_p2_bookmarks_notifications_push.sql`

### Redirect URLs (Auth Deep Links)

Enable an email provider in Supabase Auth and register these redirect URLs in the project's allowlist:

```text
wird://auth/callback
wird://auth/callback?type=recovery
```

These match `APP_SCHEME = "wird"` in `config/deep-links.ts` and `scheme: "wird"` in `app.config.ts`. On Android, `autoVerify` is intentionally omitted on the custom `wird://` scheme (reserve `autoVerify: true` for future `https://` App Links / Universal Links).

### Database RLS tests and dev seed

- Development-only seed fixtures live in `supabase/seed.sql` (never run against production).
- pgTAP RLS/security regression tests live in `supabase/tests/rls_policies.test.sql`:

```bash
supabase test db
```

Without authorized Supabase credentials and a configured email provider, live Auth, email delivery, RLS enforcement, push notifications, and native deep-link verification remain pending Phase 8.

## Native builds (EAS)

`eas.json` defines `development`, `preview` (Android APK), and `production` profiles. Replace the default `EXPO_PUBLIC_APP_BUNDLE_ID` (`app.wird.dev`) with your registered reverse-DNS identifier before submitting to App Store or Google Play.

## Useful commands

```bash
CI=1 pnpm check
CI=1 pnpm lint
CI=1 pnpm test
pnpm validate:quran
CI=1 npx expo config --json
CI=1 pnpm export:web
```
