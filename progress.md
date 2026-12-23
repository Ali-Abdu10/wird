# WIRD — سجل التقدم

## الحالة الحالية

- المراحل 1 إلى 7: نُفذت الطبقات الأساسية وملفات الهجرة وخدمات Supabase ومحرك السلاسل محليًا على فرع `main`.
- المرحلة 8 (الاختبارات الأمنية الشاملة والتحقق الحي والإصدار): مؤجلة عمدًا لحين توفير مشروع Supabase تطويري وأجهزة Android/iOS فعلية.
- آخر تحديث: 2026-12-23.

## سجل المراحل

| المرحلة | الحالة | الملاحظات |
| --- | --- | --- |
| 1 — Project Foundation | مكتملة | تأسيس البنية وعميل Supabase والهوية الأولية؛ التفاصيل في `phase-1-report.md`. |
| 2 — UI/UX and Design System | مكتملة | نظام تصميم وشاشات وتفاعلات محلية؛ التفاصيل في `phase-2-report.md`. |
| 3 — Authentication and User Profiles | مكتملة محليًا | Auth/Profile/RLS + هجرة تصحيحية `20261223070000_phase3_security_remediation.sql` + `AuthGuard` + إصلاح السباقات والروابط العميقة؛ التفاصيل في `phase-3-audit-report.md`. |
| 4 — Friends and Groups | مكتملة محليًا (بنية + خدمات + RLS) | هجرة `20261223160000_phase4_friends_and_groups.sql` وخدمة `services/supabase/social.ts` ودالة بحث آمنة `search_users_by_username`. |
| 5 — Quran Reader and Shared Wird | مكتملة محليًا (بنية + خدمات + RLS) | خطط ورد مؤرخة بالإصدار `group_wird_plans` وعلامات قراءة `reading_bookmarks` في `20261223170000_phases5_to_7_wird_streaks_notifications.sql` وخدمة `services/supabase/wird.ts`. |
| 6 — Streak Engine | مكتملة محليًا (RPC + محرك + اختبارات) | دالة خادم `record_wird_completion` بتوقيت المجموعة على الخادم + محرك حساب السلاسل `features/streaks/engine.ts` + اختبارات `tests/streaks.engine.test.ts`. |
| 7 — Notifications and Activity | مكتملة محليًا (بنية + خدمات + RLS) | جدولا `notifications` و`activity_events` في الهجرة الموحدة وخدمة `services/supabase/notifications.ts`. |
| 8 — Testing, Security, and Release | لم تبدأ (مؤجلة للتحقق النهائي) | تشمل تطبيق الهجرات على Supabase حقيقي واختبارات RLS والمصادقة والبريد وAndroid/iOS والقراءة دون اتصال. |

## قاعدة التحقق

لا يُذكر أن ميزة خارجية تعمل فعليًا على Supabase أو الأجهزة قبل تنفيذ الاختبار الحي وتسجيل نتيجته.
