export type SupportedLanguage = "en" | "ar";

export const defaultLanguage: SupportedLanguage = "en";

export const directionByLanguage: Record<SupportedLanguage, "ltr" | "rtl"> = {
  en: "ltr",
  ar: "rtl",
};

const enMessages = {
  appName: "WIRD",
  tagline: "Your daily wird, with friends who help you stay consistent.",

  // Common actions & states
  "common.back": "Back",
  "common.close": "Close",
  "common.cancel": "Cancel",
  "common.retry": "Retry",
  "common.save": "Save",
  "common.saving": "Saving…",
  "common.loading": "Loading…",
  "common.you": "You",
  "common.or": "or",
  "common.changeLanguage": "Change language",
  "common.language": "Language",
  "common.appearance": "Appearance",
  "common.themeSystem": "System",
  "common.themeLight": "Light",
  "common.themeDark": "Dark",
  "common.rtlRestartNotice": "Restart the app to apply the full layout direction change.",

  // Auth guard
  "auth.restoringSession": "Restoring your session…",

  // Tabs
  "tabs.home": "WIRD",
  "tabs.friends": "Friends",
  "tabs.groups": "Groups",
  "tabs.activity": "Activity",
  "tabs.profile": "Profile",

  // Welcome
  "welcome.brand": "WIRD | وِرد",
  "welcome.headline": "A calmer way to stay consistent.",
  "welcome.subtitle": "Your daily wird, with friends who help you stay consistent.",
  "welcome.createAccount": "Create an account",
  "welcome.login": "Log in",
  "welcome.howItWorks": "See how WIRD works",

  // Auth validation
  "validation.displayName": "Use a display name between 2 and 80 characters.",
  "validation.username": "Use 3–24 letters, numbers, or underscores; start with a letter.",
  "validation.email": "Enter a valid email address.",
  "validation.password": "Use at least 8 characters with a letter and a number.",
  "validation.passwordMatch": "Passwords do not match.",
  "validation.loginRequired": "Enter a valid email and password.",
  "validation.communityPromise": "Please accept the community promise to continue.",

  // Quran Reader
  "quran.eyebrow": "Offline Quran",
  "quran.title": "Quran reader",
  "quran.textNotice": "Tanzil Uthmani text · Available offline · Displayed exactly as supplied",
  "quran.choosePosition": "Browse Quran",
  "quran.tabSurahs": "Surahs",
  "quran.tabJuz": "Juz",
  "quran.tabPages": "Pages",
  "quran.tabSearch": "Search",
  "quran.searchSurahPlaceholder": "Search by surah name or number",
  "quran.searchAyahPlaceholder": "Search ayahs (no diacritics needed)",
  "quran.searchHint": "Type at least 2 characters to search across all 6,236 ayahs offline.",
  "quran.noSurahFound": "No surah found.",
  "quran.noAyahFound": "No matching ayahs found.",
  "quran.prevSurah": "Previous surah",
  "quran.nextSurah": "Next surah",
  "quran.decreaseFont": "Decrease font size",
  "quran.increaseFont": "Increase font size",
  "quran.saveBookmark": "Save reading bookmark",
  "quran.bookmarkSavedSynced": "Bookmark saved and synced to your account.",
  "quran.bookmarkSavedLocal": "Bookmark saved on this device. It will sync when online.",
  "quran.bookmarkError": "Could not save the bookmark on this device.",
  "quran.positionError": "Could not save your reading position on this device.",
  "quran.jumpToBookmark": "Resume bookmark",
  "quran.juzLabel": "Juz {juz}",
  "quran.pageLabel": "Page {page}",
  "quran.surahMeta": "Surah {number} · {ayahs} Ayahs",
  "quran.footerMeta": "{surah} / 114 · Ayah {ayah} / {total} · p. {page} · Juz {juz}",
  "quran.completeWird": "I completed my wird",
  "quran.completingWird": "Recording…",
  "quran.completedToday": "Completed today",
  "quran.wirdRecorded": "Recorded today's wird for \"{group}\".",
  "quran.activePlanBanner": "Group wird · {group}",
  "quran.ayahCount": "{count} Ayahs",
  "quran.searchResultsCount": "{count} matches (showing first {shown})",

  // Notifications
  "notifications.eyebrow": "Stay close",
  "notifications.title": "Notifications",
  "notifications.recent": "Recent",
  "notifications.unreadCount": "{count} unread",
  "notifications.markAllRead": "Mark all read",
  "notifications.allMarkedRead": "All notifications marked as read.",
  "notifications.emptyTitle": "All caught up",
  "notifications.emptyBody":
    "Helpful reminders, invitations, and encouragement from your private circles will appear here.",
  "notifications.policyBanner":
    "Notifications in WIRD are limited to helpful reminders, invitations, and encouragement from your private circles.",
  "notifications.reminderSettings": "Daily reminder settings",
  "notifications.friendRequestTitle": "New friend request",
  "notifications.friendRequestBody": "{name} sent you a friend request.",
  "notifications.friendAcceptedTitle": "Friend request accepted",
  "notifications.friendAcceptedBody": "{name} accepted your friend request.",
  "notifications.groupInviteTitle": "Group invitation",
  "notifications.groupInviteBody": "{name} invited you to join \"{group}\".",
  "notifications.streakMilestoneTitle": "{days}-day streak!",
  "notifications.streakMilestoneBody": "You kept your daily wird steady for {days} days in \"{group}\".",
  "notifications.wirdReminderTitle": "Time for your daily wird",
  "notifications.wirdReminderBody": "A calm moment to read today's wird in \"{group}\".",

  // Reminders & push settings
  "reminders.eyebrow": "Gentle rhythm",
  "reminders.title": "Daily reminders",
  "reminders.enableTitle": "Daily wird reminder",
  "reminders.enableBody": "Receive one calm reminder each day at your chosen time.",
  "reminders.timeLabel": "Reminder time",
  "reminders.presetsLabel": "Quick times",
  "reminders.presetFajr": "Morning",
  "reminders.presetMidday": "Midday",
  "reminders.presetEvening": "Evening",
  "reminders.presetNight": "Night",
  "reminders.encouragementTitle": "Milestone celebrations",
  "reminders.encouragementBody": "Notify me softly at 7, 30, and 100-day streaks.",
  "reminders.permissionGranted": "Notification permission is enabled on this device.",
  "reminders.permissionDenied": "Notifications are blocked. Enable them in device settings for local alerts.",
  "reminders.permissionUndetermined": "Permission will be requested when you enable reminders.",
  "reminders.permissionWeb":
    "Local device reminders run on Android & iOS. Your schedule is still saved to your account.",
  "reminders.enablePermission": "Enable notifications",
  "reminders.saved": "Reminder preferences saved.",
  "reminders.localOnlySaved": "Saved locally. Connect to sync with your account.",
  "reminders.saveButton": "Save preferences",
  "reminders.localTitle": "A calm moment for your wird",
  "reminders.localBody": "Open WIRD whenever you are ready to read today's portion.",

  // Activity
  "activity.eyebrow": "Your rhythm",
  "activity.title": "Activity",
  "activity.subtitle": "Verified activity across you and your private reading groups.",
  "activity.recent": "Recent events",
  "activity.emptyTitle": "No activity yet",
  "activity.emptyBody": "Complete a daily wird in one of your groups to start building your timeline.",
  "activity.wirdCompleted": "Completed today's wird.",
  "activity.wirdCompletedIn": "Completed today's wird in \"{group}\".",
  "activity.streakMilestone": "Reached a {days}-day streak!",
  "activity.streakMilestoneIn": "Reached a {days}-day streak in \"{group}\"!",
  "activity.completedBadge": "Completed",
  "activity.milestoneBadge": "{days}d streak",
} as const;

export type MessageKey = keyof typeof enMessages;

const arMessages: Record<MessageKey, string> = {
  appName: "وِرد",
  tagline: "وردك اليومي، ورفقة تعينك على الثبات.",

  // Common actions & states
  "common.back": "رجوع",
  "common.close": "إغلاق",
  "common.cancel": "إلغاء",
  "common.retry": "إعادة المحاولة",
  "common.save": "حفظ",
  "common.saving": "جارٍ الحفظ…",
  "common.loading": "جارٍ التحميل…",
  "common.you": "أنت",
  "common.or": "أو",
  "common.changeLanguage": "تغيير اللغة",
  "common.language": "اللغة",
  "common.appearance": "المظهر",
  "common.themeSystem": "النظام",
  "common.themeLight": "فاتح",
  "common.themeDark": "داكن",
  "common.rtlRestartNotice": "أعد تشغيل التطبيق لتطبيق اتجاه الواجهة بالكامل على الجهاز.",

  // Auth guard
  "auth.restoringSession": "جارٍ استعادة جلستك…",

  // Tabs
  "tabs.home": "وِرد",
  "tabs.friends": "الأصدقاء",
  "tabs.groups": "المجموعات",
  "tabs.activity": "النشاط",
  "tabs.profile": "حسابي",

  // Welcome
  "welcome.brand": "وِرد | WIRD",
  "welcome.headline": "رفيقك للثبات.",
  "welcome.subtitle": "وردك اليومي، ورفقة تعينك على الثبات.",
  "welcome.createAccount": "إنشاء حساب",
  "welcome.login": "تسجيل الدخول",
  "welcome.howItWorks": "تعرّف على كيف يعمل وِرد",

  // Auth validation
  "validation.displayName": "استخدم اسماً ظاهراً بين حرفين و80 حرفاً.",
  "validation.username": "استخدم 3–24 حرفاً إنجليزياً أو رقماً أو شرطة سفلية، وابدأ بحرف.",
  "validation.email": "أدخل بريداً إلكترونياً صحيحاً.",
  "validation.password": "استخدم 8 أحرف على الأقل تتضمن حرفاً ورقماً.",
  "validation.passwordMatch": "كلمتا المرور غير متطابقتين.",
  "validation.loginRequired": "أدخل بريداً إلكترونياً صحيحاً وكلمة المرور.",
  "validation.communityPromise": "يرجى الموافقة على ميثاق المجتمع للمتابعة.",

  // Quran Reader
  "quran.eyebrow": "المصحف بدون إنترنت",
  "quran.title": "قارئ القرآن",
  "quran.textNotice": "النص العثماني (تنزيل) · متاح بدون إنترنت · معروض كما ورد تماماً",
  "quran.choosePosition": "تصفّح المصحف",
  "quran.tabSurahs": "السور",
  "quran.tabJuz": "الأجزاء",
  "quran.tabPages": "الصفحات",
  "quran.tabSearch": "بحث",
  "quran.searchSurahPlaceholder": "ابحث باسم السورة أو رقمها",
  "quran.searchAyahPlaceholder": "ابحث في الآيات (دون حاجة للتشكيل)",
  "quran.searchHint": "اكتب حرفين على الأقل للبحث في جميع آيات المصحف (6,236 آية) دون إنترنت.",
  "quran.noSurahFound": "لم يتم العثور على السورة.",
  "quran.noAyahFound": "لم يتم العثور على آيات مطابقة.",
  "quran.prevSurah": "السورة السابقة",
  "quran.nextSurah": "السورة التالية",
  "quran.decreaseFont": "تصغير الخط",
  "quran.increaseFont": "تكبير الخط",
  "quran.saveBookmark": "حفظ العلامة المرجعية",
  "quran.bookmarkSavedSynced": "تم حفظ العلامة المرجعية ومزامنتها مع حسابك.",
  "quran.bookmarkSavedLocal": "تم حفظ العلامة المرجعية على جهازك وستتم مزامنتها عند الاتصال.",
  "quran.bookmarkError": "تعذّر حفظ العلامة المرجعية على هذا الجهاز.",
  "quran.positionError": "تعذّر حفظ موضع القراءة على هذا الجهاز.",
  "quran.jumpToBookmark": "الانتقال للعلامة",
  "quran.juzLabel": "الجزء {juz}",
  "quran.pageLabel": "صفحة {page}",
  "quran.surahMeta": "سورة رقم {number} · {ayahs} آية",
  "quran.footerMeta": "سورة {surah} / 114 · آية {ayah} / {total} · ص {page} · ج {juz}",
  "quran.completeWird": "أتممت وِردي اليوم",
  "quran.completingWird": "جارٍ التسجيل…",
  "quran.completedToday": "مكتمل اليوم",
  "quran.wirdRecorded": "تم تسجيل وِردك اليوم في «{group}».",
  "quran.activePlanBanner": "وِرد المجموعة · {group}",
  "quran.ayahCount": "{count} آية",
  "quran.searchResultsCount": "{count} نتيجة (عرض أول {shown})",

  // Notifications
  "notifications.eyebrow": "ابقَ قريباً",
  "notifications.title": "الإشعارات",
  "notifications.recent": "الأحدث",
  "notifications.unreadCount": "{count} غير مقروء",
  "notifications.markAllRead": "تحديد الكل كمقروء",
  "notifications.allMarkedRead": "تم تحديد جميع الإشعارات كمقروءة.",
  "notifications.emptyTitle": "كل شيء محدّث",
  "notifications.emptyBody":
    "ستظهر هنا التذكيرات اللطيفة، الدعوات، والتشجيع من دوائرك الخاصة.",
  "notifications.policyBanner":
    "تقتصر إشعارات وِرد على التذكيرات المفيدة، الدعوات، والتشجيع من دوائرك الخاصة فقط.",
  "notifications.reminderSettings": "إعدادات التذكير اليومي",
  "notifications.friendRequestTitle": "طلب صداقة جديد",
  "notifications.friendRequestBody": "أرسل إليك {name} طلب صداقة.",
  "notifications.friendAcceptedTitle": "تم قبول طلب الصداقة",
  "notifications.friendAcceptedBody": "قبل {name} طلب الصداقة.",
  "notifications.groupInviteTitle": "دعوة إلى مجموعة",
  "notifications.groupInviteBody": "دعاك {name} للانضمام إلى مجموعة «{group}».",
  "notifications.streakMilestoneTitle": "سلسلة {days} يوم!",
  "notifications.streakMilestoneBody": "حافظت على وِردك اليومي {days} يومًا متواصلًا في «{group}».",
  "notifications.wirdReminderTitle": "وقت وِردك اليومي",
  "notifications.wirdReminderBody": "لحظة هادئة لقراءة وِرد اليوم في «{group}».",

  // Reminders & push settings
  "reminders.eyebrow": "وتيرة لطيفة",
  "reminders.title": "التذكير اليومي",
  "reminders.enableTitle": "تذكير الوِرد اليومي",
  "reminders.enableBody": "استقبل تذكيرًا واحدًا هادئًا يوميًا في الوقت الذي تختاره.",
  "reminders.timeLabel": "وقت التذكير",
  "reminders.presetsLabel": "أوقات مقترحة",
  "reminders.presetFajr": "الصباح",
  "reminders.presetMidday": "الظهيرة",
  "reminders.presetEvening": "المساء",
  "reminders.presetNight": "الليل",
  "reminders.encouragementTitle": "تهنئة الإنجازات",
  "reminders.encouragementBody": "إشعار لطيف عند بلوغ سلسلة 7 و30 و100 يوم.",
  "reminders.permissionGranted": "إذن الإشعارات مفعّل على هذا الجهاز.",
  "reminders.permissionDenied": "الإشعارات محظورة. فعّلها من إعدادات الجهاز للتنبيهات المحلية.",
  "reminders.permissionUndetermined": "سيُطلب الإذن عند تفعيل التذكير اليومي.",
  "reminders.permissionWeb":
    "تعمل التنبيهات المحلية على Android وiOS. تبقى إعداداتك محفوظة على حسابك.",
  "reminders.enablePermission": "تفعيل الإشعارات",
  "reminders.saved": "تم حفظ إعدادات التذكير.",
  "reminders.localOnlySaved": "حُفظت محليًا، وستتم مزامنتها عند الاتصال.",
  "reminders.saveButton": "حفظ الإعدادات",
  "reminders.localTitle": "لحظة هادئة لوِردك",
  "reminders.localBody": "افتح وِرد متى كنت جاهزًا لقراءة وِرد اليوم.",

  // Activity
  "activity.eyebrow": "وتيرتك",
  "activity.title": "النشاط",
  "activity.subtitle": "سجل موثّق لك ولمجموعاتك الخاصة.",
  "activity.recent": "أحدث الإنجازات",
  "activity.emptyTitle": "لا يوجد نشاط بعد",
  "activity.emptyBody": "أتمّ وِردك اليومي في إحدى مجموعاتك ليبدأ سجلك بالظهور هنا.",
  "activity.wirdCompleted": "أتمّ وِرد اليوم.",
  "activity.wirdCompletedIn": "أتمّ وِرد اليوم في «{group}».",
  "activity.streakMilestone": "بلغ سلسلة {days} يوم!",
  "activity.streakMilestoneIn": "بلغ سلسلة {days} يوم في «{group}»!",
  "activity.completedBadge": "أتمّ وِرده",
  "activity.milestoneBadge": "سلسلة {days}ي",
};

export const messages: Record<SupportedLanguage, Record<MessageKey, string>> = {
  en: enMessages,
  ar: arMessages,
};

export function translate(
  language: SupportedLanguage,
  key: MessageKey,
  params?: Record<string, string | number>,
): string {
  let text = messages[language][key] ?? messages.en[key] ?? key;
  if (!params) return text;
  for (const [paramKey, value] of Object.entries(params)) {
    text = text.replaceAll(`{${paramKey}}`, String(value));
  }
  return text;
}

export function isRTL(language: SupportedLanguage) {
  return directionByLanguage[language] === "rtl";
}
