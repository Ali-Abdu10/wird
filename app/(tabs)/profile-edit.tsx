import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import {
  InputField,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui/wird-ui";
import { validateDisplayName, validateUsername } from "@/features/auth/validation";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";
import { updateProfile } from "@/services/supabase/auth";

export default function ProfileEditScreen() {
  const { profile, session, refreshProfile } = useAuth();
  const { language } = useLocalization();
  const isAr = language === "ar";

  const [displayName, setDisplayName] = useState(profile?.displayName ?? "");
  const [username, setUsername] = useState(profile?.username ?? "");
  const [timezone, setTimezone] = useState(profile?.timezone ?? "UTC");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  const save = async () => {
    setMessage("");
    setIsError(false);
    if (
      !session?.user ||
      !validateDisplayName(displayName) ||
      !validateUsername(username) ||
      !timezone.trim()
    ) {
      setIsError(true);
      setMessage(
        isAr
          ? "تحقّق من الاسم الظاهر، اسم المستخدم، والمنطقة الزمنية."
          : "Check your display name, username, and timezone.",
      );
      return;
    }
    setLoading(true);
    const result = await updateProfile(session.user.id, {
      displayName,
      username,
      timezone,
    });
    setLoading(false);
    if (result.error) {
      setIsError(true);
      setMessage(result.error);
      return;
    }
    await refreshProfile();
    setMessage(
      isAr ? "تم تحديث ملفك الشخصي بنجاح." : "Profile updated successfully.",
    );
  };

  return (
    <AppScreen>
      <View className="gap-6 pt-4">
        <View className="gap-1.5">
          <Text className="text-xs font-bold uppercase tracking-[2px] text-primary">
            {isAr ? "بياناتك" : "Your details"}
          </Text>
          <Text className="text-3xl font-bold text-foreground">
            {isAr ? "تعديل الملف الشخصي" : "Edit profile"}
          </Text>
          <Text className="text-sm leading-6 text-muted">
            {isAr
              ? "يمكنك تعديل بيانات ملفك فقط، بينما يُدار البريد الإلكتروني بأمان."
              : "Only your profile fields can be changed. Your email is managed by Supabase Auth."}
          </Text>
        </View>

        <View className="gap-4">
          <InputField
            label={isAr ? "البريد الإلكتروني" : "Email"}
            value={session?.user.email ?? ""}
            editable={false}
          />
          <InputField
            label={isAr ? "الاسم الظاهر" : "Display name"}
            value={displayName}
            onChangeText={setDisplayName}
            placeholder={isAr ? "اسمك كما يظهر لأصدقائك" : "Your display name"}
          />
          <InputField
            label={isAr ? "اسم المستخدم" : "Username"}
            value={username}
            onChangeText={setUsername}
            placeholder="yourname"
            autoCapitalize="none"
          />
          <InputField
            label={isAr ? "المنطقة الزمنية" : "Timezone"}
            value={timezone}
            onChangeText={setTimezone}
            placeholder="Asia/Riyadh"
          />
        </View>

        {profile?.createdAt ? (
          <Text className="text-xs text-muted">
            {isAr
              ? `تاريخ إنشاء الحساب: ${new Date(profile.createdAt).toLocaleDateString()}`
              : `Account created ${new Date(profile.createdAt).toLocaleDateString()}`}
          </Text>
        ) : null}

        {message ? (
          <Text
            className={`rounded-2xl p-3.5 text-sm font-bold leading-5 ${
              isError ? "bg-error/10 text-error" : "bg-success/10 text-success"
            }`}
          >
            {message}
          </Text>
        ) : null}

        <View className="gap-3">
          <PrimaryButton
            title={
              loading
                ? isAr
                  ? "جارٍ الحفظ…"
                  : "Saving…"
                : isAr
                  ? "حفظ التغييرات"
                  : "Save changes"
            }
            loading={loading}
            onPress={() => void save()}
          />
          <SecondaryButton
            title={isAr ? "إلغاء" : "Cancel"}
            onPress={() => router.back()}
          />
        </View>
      </View>
    </AppScreen>
  );
}
