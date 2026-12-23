# WIRD — Phase 3 Security Audit & Remediation Report

**Repository:** `Ali-Abdu10/wird`
**Branch:** `main`
**Base Commit:** `588c591`
**Audit Date:** 2026-12-23

## Executive Summary

This report documents the resumed Phase 3 security audit and remediation for WIRD. Because the previous audit workspace was unavailable in this fresh environment, all fixes were inspected directly against the repository at commit `588c591` and implemented cleanly without discarding existing work or starting Phase 4.

All critical local security and authentication remediations have been implemented. Live verification against a real Supabase project and native iOS/Android builds remain unverified due to the absence of Supabase project credentials in this environment.

## Findings & Status

| # | Area | Finding | Severity | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| 1 | Database | Authenticated users could read every user's profile (`using (true)`) | High | FIXED BUT NOT FULLY VERIFIED | Fixed in corrective migration `20261223070000_phase3_security_remediation.sql` (`using ((select auth.uid()) = id)`). Needs execution against a real PostgreSQL/Supabase instance. |
| 2 | Database | Unnecessary `INSERT`, `DELETE`, `TRUNCATE` privileges on `public.profiles` | High | FIXED BUT NOT FULLY VERIFIED | Revoked all privileges from `public, anon, authenticated`; granted only `SELECT` and column-level `UPDATE (display_name, username, timezone)` to `authenticated`. |
| 3 | Database | Invalid timezone values accepted directly at DB level | Medium | FIXED BUT NOT FULLY VERIFIED | Added `public.is_valid_timezone(text)` checking `pg_timezone_names`, enforced via `BEFORE INSERT` and `BEFORE UPDATE` triggers and `handle_new_user()`. |
| 4 | Database | Malicious profile image URLs accepted in `avatar_url` | Medium | FIXED BUT NOT FULLY VERIFIED | Added `public.is_valid_avatar_url(text)` (HTTPS only, no credentials/control chars/spaces, max 2048 chars) and `profiles_avatar_url_safe` `CHECK` constraint. |
| 5 | Database | `SECURITY DEFINER` function `handle_new_user()` lacked `revoke execute` and explicit `pg_catalog`-first search path; `FORCE RLS` could block non-`BYPASSRLS` owner | Medium | FIXED BUT NOT FULLY VERIFIED | Updated all functions to `set search_path = pg_catalog, public` with qualified `pg_catalog.*` references, revoked execute from `public, anon, authenticated`, and set `no force row level security` so signup triggers work portably while `anon`/`authenticated` remain enforced by RLS. |
| 6 | Auth | Unauthenticated users could access Quran, Notifications, Add Friends, Group Details, and Color Lab routes | High | FIXED AND VERIFIED (code) | Added reusable `components/auth-guard.tsx` wrapping all 5 routes, handling loading state and preserving intended route. |
| 7 | Auth | Password recovery deep link redirected to `/(auth)/reset` without establishing a recovery session | High | FIXED AND VERIFIED (code) | Updated `app/auth/callback.tsx` to exchange PKCE `code` or `setSession` before navigating to `/(auth)/reset`, and added expired-link fallback in `app/(auth)/reset.tsx`. |
| 8 | Auth | Email verification callback lacked full PKCE/query/hash/error handling | Medium | FIXED AND VERIFIED (code) | Added `parseAuthCallbackParams` in `config/deep-links.ts` and error UI in `app/auth/callback.tsx`. |
| 9 | Auth | Race conditions between `getSession()`, `onAuthStateChange()`, and profile hydration in `AuthProvider` | High | FIXED AND VERIFIED (code) | Added monotonic `authVersionRef` and `authEventReceived` guard in `lib/auth-provider.tsx`; stale async responses are discarded. |
| 10 | Auth | Logout failure handling did not prevent stale authenticated UI state | Medium | FIXED AND VERIFIED (code) | `logout()` immediately clears local React auth state, increments `authVersionRef`, and surfaces any remote `signOut()` error without silently claiming success. |
| 11 | Deep Links | Legacy `app/oauth/callback.tsx` accepted arbitrary `sessionToken` from URLs | High | FIXED AND VERIFIED | Removed `app/oauth/callback.tsx` and its `Stack.Screen` entry from `app/_layout.tsx`. |
| 12 | Config | Template defaults (`app-template`, `space.manus.*`, `manus*` scheme) | Medium | FIXED AND VERIFIED | Updated `package.json` name to `wird`, `config/deep-links.ts` `APP_SCHEME` to `wird`, and `app.config.ts` to use `wird` scheme and documented `EXPO_PUBLIC_APP_BUNDLE_ID` placeholder (`app.wird.dev`). |

## Legacy Architecture Review

| Component | Usage | Decision | Reason |
| --- | --- | --- | --- |
| `app/oauth/callback.tsx` | Unused by Supabase auth; accepted arbitrary tokens | Removed | Obsolete and security-risky. |
| `lib/trpc.ts` / `server/` / `drizzle/` | Template scaffolding mounted in `app/_layout.tsx` | Retained (documented) | Out of scope for a broad architecture rewrite in Phase 3; schedule cleanup in a dedicated maintenance task. |
| `hooks/use-auth.ts` / `lib/_core/auth.ts` | Referenced by `lib/trpc.ts` | Retained (documented) | Active WIRD auth uses `lib/auth-provider.tsx`; old hook remains only for template tRPC compatibility. |

## Verification Status

- **TypeScript (`pnpm check`) & Vitest (`pnpm test`):** Executed locally (see final delivery report for exact counts).
- **PostgreSQL / Supabase RLS live tests:** NOT VERIFIED — no local PostgreSQL server or Supabase credentials available in this environment. Corrective migration `supabase/migrations/20261223070000_phase3_security_remediation.sql` should be applied and tested against an authorized development Supabase project before Phase 4 production rollout.
- **Native Android / iOS device tests:** NOT VERIFIED — not performed in this headless Linux environment.

## Final Phase 4 Readiness Decision

**NOT READY FOR PHASE 4** (pending live verification of the new corrective Supabase migration against a development Supabase project and real email/recovery link testing). All local code-level security and authentication remediations are complete.
