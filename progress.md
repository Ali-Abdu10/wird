# WIRD — سجل التقدم

## الحالة الحالية

- المراحل 1 إلى 7: مكتملة محليًا (الواجهات، المخططات، سياسات RLS، الخدمات، ومحرك السلاسل) على فرع `main`.
- المرحلة 8 (الاختبارات الأمنية الشاملة والتحقق الحي والإصدار): مؤجلة عمدًا لحين توفير مشروع Supabase تطويري وأجهزة Android/iOS فعلية.
- آخر تحديث: 2026-12-23.

## سجل المراحل

| المرحلة | الحالة | الملاحظات |
| --- | --- | --- |
| 1 — Project Foundation | مكتملة | تأسيس البنية وعميل Supabase والهوية الأولية؛ التفاصيل في `phase-1-report.md`. |
| 2 — UI/UX and Design System | مكتملة | نظام تصميم وشاشات وتفاعلات محلية؛ التفاصيل في `phase-2-report.md`. |
| 3 — Authentication and User Profiles | مكتملة محليًا | Auth/Profile/RLS + هجرة تصحيحية `20261223070000_phase3_security_remediation.sql` + `AuthGuard` + إصلاح السباقات والروابط العميقة؛ التفاصيل في `phase-3-audit-report.md`. |
| 4 — Friends and Groups | مكتملة محليًا (واجهة + خدمات + RLS) | ربط `friends.tsx` و`friends/add.tsx` و`groups.tsx` و`group/[id].tsx` بخدمة `services/supabase/social.ts`. |
| 5 — Quran Reader and Shared Wird | مكتملة محليًا (حفظ العلامة + خطة الورد) | ربط حفظ العلامة في `quran/index.tsx` بـ `upsertReadingBookmark` وعرض خطة الورد النشطة في `group/[id].tsx`. النص القرآني الكامل دون اتصال مؤجل للأصل المعتمد. |
| 6 — Streak Engine | مكتملة محليًا (واجهة + RPC + اختبارات) | ربط زر إتمام الورد في `group/[id].tsx` بدالة الخادم `record_wird_completion` ومحرك السلاسل `features/streaks/engine.ts`. |
| 7 — Notifications and Activity | مكتملة محليًا (واجهة + خدمات + RLS) | ربط `notifications.tsx` و`activity.tsx` بخدمة `services/supabase/notifications.ts`. |
| 8 — Testing, Security, and Release | لم تبدأ (مؤجلة للتحقق النهائي) | تشمل تطبيق الهجرات على Supabase حقيقي واختبارات RLS والمصادقة والبريد وAndroid/iOS وحزمة القرآن المعتمدة دون اتصال. |

## قاعدة التحقق

لا يُذكر أن ميزة خارجية تعمل فعليًا على Supabase أو الأجهزة قبل تنفيذ الاختبار الحي وتسجيل نتيجته.
