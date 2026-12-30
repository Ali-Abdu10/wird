# WIRD — سجل التقدم

## الحالة الحالية

- **P0 (الإصلاحات الأمنية والحرجة)**: مكتملة ومدمجة في `main` (PR #1 — هجرة `20261229140000_p0_security_and_invitations.sql`، إغلاق ثغرة الانضمام الذاتي، دعوات المجموعات، `createGroup` الذرّي، وإصلاح `validate-quran.mjs`).
- **P1 (إزالة البيانات الوهمية وإكمال التدفقات الأساسية)**: مكتملة ومدمجة في `main` (PR #2 — هجرة `20261229150000_p1_summaries_streaks_storage_account.sql`، ربط الشاشة الرئيسية وتفاصيل المجموعة والملف الشخصي ورفع الصورة وحذف الحساب بالخادم).
- **P2 (قارئ القرآن والإشعارات والتعريب)**: قيد المراجعة في PR #3 (`feat/p2-quran-notifications-i18n` — هجرة `20261229160000_p2_bookmarks_notifications_push.sql`، مزامنة الإشارات المرجعية، خط `Amiri Quran`، الإشعارات والتذكيرات المحلية، وتوسيع التعريب/RTL).
- **P3 (تنظيف القالب القديم، CI، الاختبارات، والتوثيق)**: منفّذة على فرع `feat/p3-cleanup-ci-and-docs` المبني فوق P2 — حذف بقايا قالب Manus (`server/` و`drizzle/` و`shared/` و`trpc` و`express` و`mysql2` و`expo-audio` و`expo-video`)، إزالة `autoVerify` عن `wird://`، تقييد `theme-lab` بـ `__DEV__`، إضافة GitHub Actions CI، اختبارات خدمات Supabase وDST/timezone وpgTAP، وتحديث التوثيق و`seed.sql`.
- **المرحلة 8 / P4 (التحقق الحي على Supabase والأجهزة والإصدار)**: لم تبدأ بعد؛ تنتظر مشروع Supabase تطويري مفعّل وأجهزة Android/iOS فعلية.
- آخر تحديث: 2026-12-30.

## سجل المراحل

| المرحلة | الحالة | الملاحظات |
| --- | --- | --- |
| 1 — Project Foundation | مكتملة | تأسيس Expo Router وعميل Supabase والهوية الأولية (`phase-1-report.md`). |
| 2 — UI/UX and Design System | مكتملة | نظام التصميم والشاشات والثيم الفاتح/الداكن (`phase-2-report.md`). |
| 3 — Authentication and User Profiles | مكتملة محليًا | المصادقة وRLS وهجرة التصحيح (`phase-3-audit-report.md`). |
| P0 — Security & Critical Fixes | مدمجة (`main`) | PR #1 — إغلاق الانضمام الذاتي للمجموعات، `group_invitations`، `block_user`/`unblock_user`، وإصلاح `validate-quran.mjs`. |
| P1 — Real Data & Core Flows | مدمجة (`main`) | PR #2 — ربط الرئيسية والمجموعة والملف الشخصي بالخادم وRPCs الملخصات والسلاسل وحذف الحساب. |
| P2 — Quran, Notifications & i18n | PR #3 مفتوح | مزامنة العلامات المرجعية، خط المصحف، الإشعارات الحية، التذكيرات، والتعريب. |
| P3 — Cleanup, CI & Docs | قيد المراجعة | تنظيف كامل لبقايا القالب القديم، إصلاح Deep Links، GitHub Actions CI، اختبارات وحدة وpgTAP، `README.md` و`seed.sql`. |
| P4 / 8 — Live Verification & Release | لم تبدأ | تطبيق الهجرات حيًا، اختبار RLS وSMTP وDeep Links وأجهزة Android/iOS ومتطلبات المتاجر. |

## قاعدة التحقق

لا يُذكر أن ميزة خارجية تعمل فعليًا على Supabase أو الأجهزة قبل تنفيذ الاختبار الحي وتسجيل نتيجته.
