# WIRD 2.0 — Design System & Redesign Plan

## Creative direction
Hybrid editorial luxury + modern social. Quran reading stays calm, spacious, and typography-led; friends, groups, and shared progress feel warm, expressive, and alive.

## Visual principles
- Warm ivory and paper surfaces, deep forest primary, restrained brass accent, sage supporting tone.
- A deliberate hierarchy: editorial display headings, readable body copy, generous whitespace.
- Rounded geometry with restraint; avoid stacking identical cards as the default layout.
- Light and dark themes are designed as separate palettes.
- RTL and LTR are first-class layouts; no direction-specific hard-coded spacing.
- Quran text receives a dedicated reading scale and line-height, separate from application typography.
- Motion is subtle and purposeful; respect reduced-motion and platform conventions.

## Implementation phases
1. Foundation: semantic color tokens, typography, spacing, radius, motion, and theme compatibility.
2. Shared components: buttons, fields, cards, avatars, badges, progress, empty states, skeletons, sheets, and navigation.
3. Auth: welcome, login, registration, verification, password reset, and onboarding.
4. Core app: home, friends, groups, activity, profile, settings, and notifications.
5. Quran reader: reading canvas, verse typography, controls, navigation, and accessibility.
6. Cleanup: remove obsolete design implementations only after all consumers have migrated.
7. Verification: typecheck, lint, tests, web/mobile layouts, RTL/LTR, and both themes.

## Non-negotiable preservation boundary
This is a presentation-layer redesign. Do not change Supabase schemas, authentication semantics, RPC contracts, Quran source data, streak rules, friend/group behavior, notifications, timezone calculations, or persistence. Keep existing route names and component props during migration where practical.

## Cleanup policy
Do not delete a legacy component while any route imports it. Migrate consumers first, search for remaining imports and direct style tokens, then remove dead code. Keep this document and the token layer as the source of truth.
