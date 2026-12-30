import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useState } from "react";
import { Platform, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { TimezonePickerModal } from "@/components/ui/timezone-picker-modal";
import {
  Avatar,
  Card,
  IconButton,
  InputField,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui/wird-ui";
import { validateDisplayName, validateUsername } from "@/features/auth/validation";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { shortInitials } from "@/lib/format";
import { useLocalization } from "@/lib/localization-provider";
import {
  removeAvatar,
  updateProfile,
  uploadAvatar,
} from "@/services/supabase/auth";

export default function ProfileEditScreen() {
  const { profile, session, refreshProfile } = useAuth();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();

  const profileVersion = profile ? `${profile.id}:${profile.updatedAt}` : "";
  const [syncedVersion, setSyncedVersion] = useState(profileVersion);
  const [displayName, setDisplayName] = useState(profile?.displayName ?? "");
  const [username, setUsername] = useState(profile?.username ?? "");
  const [timezone, setTimezone] = useState(profile?.timezone ?? "UTC");
  const [showTimezonePicker, setShowTimezonePicker] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);

  // Sync form state whenever profile loads or updates remotely (React-recommended render-time sync).
  if (profile && profileVersion !== syncedVersion) {
    setSyncedVersion(profileVersion);
    setDisplayName(profile.displayName);
    setUsername(profile.username);
    setTimezone(profile.timezone);
  }

  const handlePickAvatar = async () => {
    if (!session?.user || avatarBusy) return;
    setMessage("");
    setIsError(false);

    if (Platform.OS !== "web") {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setIsError(true);
        setMessage(
          isAr
            ? "يرجى السماح بالوصول إلى الصور لاختيار صورة شخصية."
            : "Please allow photo library access to choose a profile picture.",
        );
        return;
      }
    }

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });

    if (picked.canceled || !picked.assets[0]) return;
    const asset = picked.assets[0];

    setAvatarBusy(true);
    const result = await uploadAvatar(session.user.id, {
      uri: asset.uri,
      mimeType: asset.mimeType,
      fileName: asset.fileName,
      base64: asset.base64,
    });
    setAvatarBusy(false);

    if (result.error) {
      setIsError(true);
      setMessage(result.error);
      return;
    }

    await refreshProfile();
    setMessage(
      isAr ? "تم تحديث الصورة الشخصية." : "Profile photo updated.",
    );
  };

  const handleRemoveAvatar = async () => {
    if (!session?.user || avatarBusy || !profile?.avatarUrl) return;
    setAvatarBusy(true);
    setMessage("");
    setIsError(false);
    const result = await removeAvatar(session.user.id);
    setAvatarBusy(false);
    if (result.error) {
      setIsError(true);
      setMessage(result.error);
      return;
    }
    await refreshProfile();
    setMessage(isAr ? "تمت إزالة الصورة الشخصية." : "Profile photo removed.");
  };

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
      <View className="gap-6">
        <View className="flex-row items-center gap-3">
          <IconButton
            icon={isRTL ? "arrow-forward" : "arrow-back"}
            accessibilityLabel={isAr ? "رجوع" : "Back"}
            onPress={() => router.back()}
          />
          <View className="flex-1 gap-0.5">
            <Text className="text-xs font-bold uppercase tracking-[2px] text-primary">
              {isAr ? "بياناتك" : "Your details"}
            </Text>
            <Text className="text-2xl font-bold text-foreground">
              {isAr ? "تعديل الملف الشخصي" : "Edit profile"}
            </Text>
          </View>
        </View>

        {/* Avatar Editor */}
        <Card className="items-center gap-4 p-5">
          <Avatar
            initials={shortInitials(
              profile?.id ?? session?.user.id ?? "",
              displayName || profile?.displayName,
            )}
            color={colors.primary}
            size={84}
            imageUrl={profile?.avatarUrl}
          />
          <View className="flex-row gap-2.5">
            <SecondaryButton
              title={
                avatarBusy
                  ? isAr
                    ? "جارٍ الرفع…"
                    : "Uploading…"
                  : isAr
                    ? "تغيير الصورة"
                    : "Change photo"
              }
              compact
              loading={avatarBusy}
              onPress={() => void handlePickAvatar()}
            />
            {profile?.avatarUrl ? (
              <SecondaryButton
                title={isAr ? "إزالة" : "Remove"}
                compact
                disabled={avatarBusy}
                onPress={() => void handleRemoveAvatar()}
              />
            ) : null}
          </View>
          <Text className="text-center text-xs text-muted">
            {isAr
              ? "يدعم صور JPG وPNG وWebP بحجم أقصى 2 ميجابايت."
              : "Supports JPG, PNG, or WebP up to 2 MB."}
          </Text>
        </Card>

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
          <View className="gap-2">
            <Text className="text-sm font-bold text-foreground">
              {isAr ? "المنطقة الزمنية" : "Timezone"}
            </Text>
            <SecondaryButton
              title={timezone}
              onPress={() => setShowTimezonePicker(true)}
            />
          </View>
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

      <TimezonePickerModal
        visible={showTimezonePicker}
        selectedTimezone={timezone}
        onSelect={setTimezone}
        onClose={() => setShowTimezonePicker(false)}
      />
    </AppScreen>
  );
}
