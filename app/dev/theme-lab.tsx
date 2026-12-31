import { useState } from "react";
import { Image, Text, View } from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import {
  AppModal,
  Avatar,
  Badge,
  Card,
  ConfirmDialog,
  Divider,
  EmptyState,
  FeedbackBanner,
  IconButton,
  ListItem,
  PasswordInput,
  PreferenceControls,
  PrimaryButton,
  ProgressBar,
  Screen,
  ScreenHeader,
  SearchInput,
  SecondaryButton,
  SectionHeader,
  Skeleton,
  TextInputField,
  useToast,
} from "@/components/ui";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { useThemeContext } from "@/lib/theme-provider";
import { radii, sizing, spacing, typography, type ThemeColorName } from "@/theme";

const logoMark = require("@/assets/images/wird-logo-mark.png");

const DISPLAY_TOKENS: ThemeColorName[] = [
  "primary",
  "primaryText",
  "primarySoft",
  "onPrimary",
  "background",
  "surface",
  "surfaceSecondary",
  "textPrimary",
  "textSecondary",
  "border",
  "sage",
  "brass",
  "success",
  "warning",
  "error",
  "info",
];

export default function ThemeLabScreen() {
  const colors = useColors();
  const { colorScheme } = useThemeContext();
  const { language, isRTL } = useLocalization();
  const { showToast } = useToast();
  const isAr = language === "ar";

  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [search, setSearch] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <AuthGuard>
      <Screen>
        <View style={{ gap: spacing.xxl }}>
          <ScreenHeader
            showBack
            eyebrow={`WIRD Design System · ${colorScheme.toUpperCase()} · ${isRTL ? "RTL" : "LTR"}`}
            title={isAr ? "مختبر نظام التصميم" : "Design System Lab"}
            subtitle={
              isAr
                ? "استعراض حي لكل المكونات الموحّدة والألوان والمقاسات."
                : "Live audit of unified components, tokens, sizing, Light/Dark, and RTL/LTR."
            }
          />

          <Card style={{ gap: spacing.md }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
              <Image
                source={logoMark}
                style={{ width: 52, height: 52 }}
                resizeMode="contain"
                accessibilityLabel="WIRD logo mark"
              />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>
                  {isAr ? "الهوية المعتمدة" : "Approved Identity"}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  Button/Input: {sizing.buttonHeight} · Icon: {sizing.iconButtonSize} · Radius: {sizing.cardRadius}/{sizing.controlRadius} · Pad: {sizing.screenPaddingX}/{sizing.cardPadding}
                </Text>
              </View>
            </View>
            <Divider />
            <PreferenceControls />
          </Card>

          <Card style={{ gap: spacing.md }}>
            <SectionHeader title={isAr ? "الأزرار" : "Buttons"} style={{ marginBottom: 0 }} />
            <PrimaryButton
              title={isAr ? "زر أساسي (52 / 14)" : "Primary Button (52 / 14)"}
              icon="sparkles-outline"
              onPress={() =>
                showToast({
                  tone: "success",
                  message: isAr
                    ? "تم اختبار التنبيه المؤقت بنجاح."
                    : "Toast notification triggered successfully.",
                })
              }
            />
            <SecondaryButton
              title={isAr ? "زر ثانوي (52 / 14)" : "Secondary Button (52 / 14)"}
              onPress={() => setSheetOpen(true)}
            />
            <View style={{ flexDirection: "row", gap: spacing.md }}>
              <View style={{ flex: 1 }}>
                <PrimaryButton title={isAr ? "جارٍ التحميل" : "Loading"} loading />
              </View>
              <View style={{ flex: 1 }}>
                <PrimaryButton title={isAr ? "معطّل" : "Disabled"} disabled />
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: spacing.md }}>
              <IconButton icon="notifications-outline" accessibilityLabel="Notifications" onPress={() => {}} />
              <IconButton icon="bookmark" variant="filled" accessibilityLabel="Bookmark" onPress={() => {}} />
              <IconButton icon="ellipsis-horizontal" variant="ghost" accessibilityLabel="More" onPress={() => {}} />
            </View>
          </Card>

          <Card style={{ gap: spacing.lg }}>
            <SectionHeader title={isAr ? "حقول الإدخال" : "Inputs"} style={{ marginBottom: 0 }} />
            <TextInputField
              label={isAr ? "حقل نصي" : "Text input"}
              value={name}
              onChangeText={setName}
              placeholder={isAr ? "اكتب هنا…" : "Type here…"}
              helperText={isAr ? "الارتفاع الموحد 52 ونصف القطر 14." : "Fixed height 52, radius 14."}
            />
            <PasswordInput
              label={isAr ? "كلمة المرور" : "Password input"}
              value={password}
              onChangeText={setPassword}
              placeholder={isAr ? "كلمة المرور" : "Enter password"}
            />
            <SearchInput
              value={search}
              onChangeText={setSearch}
              placeholder={isAr ? "بحث…" : "Search…"}
            />
          </Card>

          <Card style={{ gap: spacing.lg }}>
            <SectionHeader title={isAr ? "الشارات والصور والتقدم" : "Badges, Avatars & Progress"} style={{ marginBottom: 0 }} />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
              <Badge label="Neutral" tone="neutral" />
              <Badge label="Primary" tone="primary" />
              <Badge label="Success" tone="success" dot />
              <Badge label="Warning" tone="warning" dot />
              <Badge label="Error" tone="error" />
              <Badge label="Info" tone="info" />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
              <Avatar initials="AA" tone="primary" online />
              <Avatar initials="WR" tone="sage" />
              <Avatar initials="BR" tone="brass" />
            </View>
            <View style={{ gap: spacing.md }}>
              <ProgressBar value={68} tone="primary" />
              <ProgressBar value={88} tone="success" />
              <ProgressBar value={42} tone="brass" />
            </View>
          </Card>

          <Card padded={false}>
            <View style={{ paddingHorizontal: sizing.cardPadding, paddingTop: sizing.cardPadding }}>
              <SectionHeader title={isAr ? "عناصر القائمة والنوافذ" : "List Items & Modals"} />
            </View>
            <ListItem
              leadingIcon="layers-outline"
              title={isAr ? "فتح نافذة سفلية" : "Open bottom sheet"}
              subtitle={isAr ? "تستخدم AppModal الموحدة" : "Powered by AppModal"}
              showChevron
              onPress={() => setSheetOpen(true)}
            />
            <ListItem
              divider
              leadingIcon="alert-circle-outline"
              title={isAr ? "فتح حوار تأكيد" : "Open confirm dialog"}
              subtitle={isAr ? "تستخدم ConfirmDialog الموحدة" : "Powered by ConfirmDialog"}
              showChevron
              onPress={() => setDialogOpen(true)}
            />
          </Card>

          <View style={{ gap: spacing.md }}>
            <FeedbackBanner tone="success" message={isAr ? "حالة نجاح متناسقة." : "Accessible success banner."} />
            <FeedbackBanner tone="warning" message={isAr ? "تنبيه باستخدام نص برونزي عالي التباين." : "Warning banner using accessible bronze foreground."} />
            <FeedbackBanner tone="error" message={isAr ? "حالة خطأ واضحة." : "Accessible error banner."} />
            <FeedbackBanner tone="info" message={isAr ? "رسالة معلومات هادئة." : "Calm informational banner."} />
          </View>

          <Card style={{ gap: spacing.md }}>
            <SectionHeader title={isAr ? "التحميل" : "Loading Skeleton"} style={{ marginBottom: 0 }} />
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
              <Skeleton height={44} width={44} borderRadius={22} />
              <View style={{ flex: 1, gap: spacing.sm }}>
                <Skeleton height={14} width="60%" />
                <Skeleton height={12} width="85%" />
              </View>
            </View>
          </Card>

          <EmptyState
            icon="leaf-outline"
            title={isAr ? "حالة فارغة موحدة" : "Unified Empty State"}
            description={
              isAr
                ? "مثال للحالة الفارغة بزر أساسي قياسي."
                : "Example empty state paired with the standard 52px primary button."
            }
            actionLabel={isAr ? "إظهار تنبيه" : "Show toast"}
            onAction={() =>
              showToast({
                tone: "info",
                message: isAr ? "مرحباً من نظام تصميم وِرد." : "Hello from WIRD Design System.",
              })
            }
          />

          <Card style={{ gap: spacing.sm }}>
            <SectionHeader
              title={isAr ? "رموز الألوان الحية" : "Live Palette Tokens"}
              meta={colorScheme}
              style={{ marginBottom: spacing.xs }}
            />
            {DISPLAY_TOKENS.map((token, idx) => (
              <View key={token}>
                {idx > 0 ? <Divider /> : null}
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingVertical: spacing.sm + 2,
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: radii.sm,
                        backgroundColor: colors[token],
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                    />
                    <Text style={[typography.label, { color: colors.textPrimary }]}>
                      {token}
                    </Text>
                  </View>
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>
                    {colors[token]}
                  </Text>
                </View>
              </View>
            ))}
          </Card>
        </View>

        <AppModal
          visible={sheetOpen}
          onClose={() => setSheetOpen(false)}
          presentation="sheet"
          title={isAr ? "نافذة سفلية موحدة" : "Unified bottom sheet"}
          subtitle={isAr ? "تدعم RTL والوضع الداكن والآمن للشاشة." : "Supports RTL, dark mode, and safe areas."}
        >
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {isAr
              ? "محتوى تجريبي داخل AppModal."
              : "Sample content rendered inside AppModal."}
          </Text>
          <PrimaryButton title={isAr ? "تم" : "Done"} onPress={() => setSheetOpen(false)} />
        </AppModal>

        <ConfirmDialog
          visible={dialogOpen}
          title={isAr ? "تأكيد الإجراء" : "Confirm action"}
          description={
            isAr
              ? "هذا مثال على ConfirmDialog الموحدة بأزرار ارتفاعها 52."
              : "Example ConfirmDialog with aligned 52px action buttons."
          }
          confirmLabel={isAr ? "تأكيد" : "Confirm"}
          onCancel={() => setDialogOpen(false)}
          onConfirm={() => {
            setDialogOpen(false);
            showToast({
              tone: "success",
              message: isAr ? "تم التأكيد." : "Confirmed.",
            });
          }}
        />
      </Screen>
    </AuthGuard>
  );
}
