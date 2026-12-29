# Supabase Edge Functions

Edge Functions are reserved for server-side validation and scheduled work. Never place service-role credentials in the mobile bundle.

## `send-wird-reminders`

Sends gentle daily wird reminders to users whose configured reminder window (`notification_preferences.reminder_hour:reminder_minute` in their profile timezone) matches the current 15-minute window and who still have an active group wird incomplete for today. It inserts a deduplicated `wird_reminder` row into `public.notifications` and dispatches Expo Push notifications to any registered `public.push_tokens`.

### Secrets required

- `SUPABASE_URL` (provided automatically by Supabase)
- `SUPABASE_SERVICE_ROLE_KEY` (provided automatically by Supabase)
- `CRON_SECRET` (generate a random secret and store it with `supabase secrets set CRON_SECRET=...`)

### Deploy & Schedule

```bash
supabase functions deploy send-wird-reminders --no-verify-jwt
```

Then enable `pg_cron` and `pg_net` in the Supabase Dashboard and schedule the function every 15 minutes (see the commented SQL example at the end of `supabase/migrations/20261229160000_p2_bookmarks_notifications_push.sql`).
