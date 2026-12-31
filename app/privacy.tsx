import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { Card, IconButton } from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";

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
    titleAr: "قراءة القرآن دون إنترنت",
    titleEn: "Offline Quran reading",
    bodyAr:
      "نص القرآن الكريم مدمج بالكامل داخل التطبيق ويعمل دون اتصال بالإنترنت، ولا يتم تتبّع سلوك قراءتك أو بيع أي بيانات.",
    bodyEn:
      "The full Quran text is bundled offline inside the app. We never track reading ads or sell your personal data.",
  },
];

export default function PrivacyScreen() {
  const colors = useColors();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";

  return (
    <AppScreen>
      <View className="gap-6">
        <View className="flex-row items-center gap-3">
          <IconButton
            icon={isRTL ? "arrow-forward" : "arrow-back"}
            accessibilityLabel={isAr ? "رجوع" : "Back"}
            onPress={() => router.back()}
          />
          <View className="flex-1 gap-0.5">
            <Text className="text-[11px] font-bold uppercase tracking-[2.5px] text-accent">
              {isAr ? "الأمان والثقة" : "Trust & safety"}
            </Text>
            <Text className="text-[26px] font-bold leading-[34px] tracking-[-0.4px] text-foreground">
              {isAr ? "الخصوصية" : "Privacy"}
            </Text>
          </View>
        </View>

        <View className="gap-3">
          {SECTIONS.map((section) => (
            <Card key={section.titleEn} className="gap-2.5 p-5">
              <View className="flex-row items-center gap-3">
                <View
                  style={{ backgroundColor: `${colors.primary}14` }}
                  className="h-10 w-10 items-center justify-center rounded-xl"
                >
                  <Ionicons name={section.icon} size={20} color={colors.primary} />
                </View>
                <Text className="flex-1 text-base font-bold text-foreground">
                  {isAr ? section.titleAr : section.titleEn}
                </Text>
              </View>
              <Text className="text-sm leading-6 text-muted">
                {isAr ? section.bodyAr : section.bodyEn}
              </Text>
            </Card>
          ))}
        </View>
      </View>
    </AppScreen>
  );
}
