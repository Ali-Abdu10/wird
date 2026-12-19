# WIRD Architecture

The canonical architecture is documented in the root [architecture.md](../architecture.md). This file is the docs-facing entry point for the project structure, Expo Router navigation, Supabase boundary, environment policy, and Manus-managed mobile build strategy.

The project intentionally keeps its modules at the repository root because the fixed managed Mobile starter already owns `app/`, `components/`, `hooks/`, `lib/`, `server/`, and `drizzle/`. New WIRD code is isolated in `features/`, `services/`, `config/`, and `types/` without overlaying a second `src/` tree.
