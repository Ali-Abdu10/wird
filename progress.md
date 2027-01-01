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
| 5 — Quran Reader and Shared Wird | قارئ القرآن دون اتصال مربوط محليًا؛ خطة الورد مستمرة | أُضيف نص Tanzil Uthmani v1.1 الأصلي ونسخة JSON مشتقة مع الحفاظ على نص كل آية، والقراءة بصفحات المصحف (604 صفحة) مع فهرس السور والآيات والصفحات، وحفظ آخر صفحة والعلامة المرجعية على الجهاز؛ أُزيل وضع القراءة آية آية. التحقق القابل لإعادة التشغيل عبر `pnpm validate:quran`. لا يزال التحقق المستقل/المرئي النهائي ضمن المرحلة 8. |
| 6 — Streak Engine | مكتملة محليًا (واجهة + RPC + اختبارات) | ربط زر إتمام الورد في `group/[id].tsx` بدالة الخادم `record_wird_completion` ومحرك السلاسل `features/streaks/engine.ts`. |
| 7 — Notifications and Activity | مكتملة محليًا (واجهة + خدمات + RLS) | ربط `notifications.tsx` و`activity.tsx` بخدمة `services/supabase/notifications.ts`. |
| 8 — Testing, Security, and Release | لم تبدأ (مؤجلة للتحقق النهائي) | تشمل تطبيق الهجرات على Supabase حقيقي واختبارات RLS والمصادقة والبريد وAndroid/iOS وحزمة القرآن المعتمدة دون اتصال. |

## قاعدة التحقق

لا يُذكر أن ميزة خارجية تعمل فعليًا على Supabase أو الأجهزة قبل تنفيذ الاختبار الحي وتسجيل نتيجته.
