import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { Card, Screen, ScreenHeader } from "@/components/ui";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { radii, spacing, typography } from "@/theme";

const SECTIONS = [
  {
    icon: "shield-checkmark-outline" as const,
    titleAr: "دائرتك خاصة دائمًا",
    titleEn: "Private by design",
    bodyAr:
      "لا توجد ملفات عامة أو متصفح عام للمستخدمين. لا يرى إنجازاتك ونشاطك إلا أنت والأعضاء المقبولون في نفس مجموعاتك الخاصة.",
    bodyEn:
      "There are no public profiles or global feeds. Only you and accepted members of your shared private groups can see your completions and group activity.",
  },
  {
    icon: "people-outline" as const,
    titleAr: "الانضمام بالموافقة فقط",
    titleEn: "Consent-based invitations",
    bodyAr:
      "لا يمكن لأي مستخدم الانضمام لمجموعة خاصة دون دعوة من مالكها، ولا يمكن إضافة أي شخص قسرًا. الدعوات تقتصر على الأصدقاء المقبولين.",
    bodyEn:
      "No one can join a private group without an invitation from its owner, and no one can be added without accepting. Invitations are restricted to accepted friends.",
  },
  {
    icon: "cloud-done-outline" as const,
    titleAr: "تخزين آمن وحساب قابل للحذف",
    titleEn: "Secure storage & account deletion",
    bodyAr:
      "تُحفظ جلسة الدخول بأمان على جهازك عبر تخزين مشفّر، وتُطبّق سياسات عزل البيانات (RLS) على الخادم. يمكنك حذف حسابك وبياناتك نهائيًا في أي وقت من صفحة حسابي.",
    bodyEn:
      "Your session is stored securely using encrypted on-device storage, and strict row-level security (RLS) protects every record. You may permanently delete your account and data anytime from Profile.",
  },
  {
    icon: "book-outline" as const,
    titleAr: "القراءة دون إنترنت",
    titleEn: "Offline Quran reading",
    bodyAr:
      "في نسخة الويب تُحمَّل صفحات المصحف عند فتحها، وقد تعمل دون إنترنت الصفحات التي سبق تحميلها فقط. لا يتم تتبّع سلوك قراءتك أو بيع أي بيانات.",
    bodyEn:
      "On the web, Mushaf pages download when you open them, and only pages already downloaded may work offline. We never track your reading or sell your personal data.",
  },
];

export default function PrivacyScreen() {
  const colors = useColors();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  return (
    <Screen>
      <View style={{ gap: spacing.xxl }}>
        <ScreenHeader
          showBack
          eyebrow={isAr ? "الأمان والثقة" : "Trust & safety"}
          title={isAr ? "الخصوصية" : "Privacy"}
        />

        <View style={{ gap: spacing.md }}>
          {SECTIONS.map((section) => (
            <Card key={section.titleEn} style={{ gap: spacing.sm + 2 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: radii.sm + 2,
                    backgroundColor: colors.surfaceSecondary,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons name={section.icon} size={20} color={colors.primaryText} />
                </View>
                <Text
                  style={[
                    typography.cardTitle,
                    { flex: 1, color: colors.textPrimary, textAlign, writingDirection },
                  ]}
                >
                  {isAr ? section.titleAr : section.titleEn}
                </Text>
              </View>
              <Text
                style={[
                  typography.body,
                  { color: colors.textSecondary, textAlign, writingDirection },
                ]}
              >
                {isAr ? section.bodyAr : section.bodyEn}
              </Text>
            </Card>
          ))}
        </View>
      </View>
    </Screen>
  );
}
