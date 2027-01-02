import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, Text, View } from "react-native";

import {
  Avatar,
  Card,
  FeedbackBanner,
  PrimaryButton,
  Screen,
  ScreenHeader,
  SecondaryButton,
  TextInputField,
  TimezonePickerModal,
} from "@/components/ui";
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
import { spacing, typography } from "@/theme";

export default function ProfileEditScreen() {
  const { profile, session, refreshProfile } = useAuth();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  const [displayName, setDisplayName] = useState(profile?.displayName ?? "");
  const [username, setUsername] = useState(profile?.username ?? "");
  const [timezone, setTimezone] = useState(profile?.timezone ?? "UTC");
  const [showTimezonePicker, setShowTimezonePicker] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setUsername(profile.username);
    setTimezone(profile.timezone);
  }, [profile]);

  const normalizedName = displayName.trim();
  const normalizedUsername = username.trim().replace(/^@+/, "").toLowerCase();
  const nameValid = validateDisplayName(normalizedName);
  const usernameValid = validateUsername(normalizedUsername);
  const hasChanges = Boolean(
    profile &&
      (normalizedName !== profile.displayName ||
        normalizedUsername !== profile.username.toLowerCase() ||
        timezone.trim() !== profile.timezone),
  );
  const canSave = Boolean(
    profile && session?.user && hasChanges && nameValid && usernameValid && timezone.trim() && !loading,
  );

  const handlePickAvatar = async () => {
    if (!session?.user || avatarBusy) return;
    setMessage("");
    setIsError(false);

    if (Platform.OS !== "web") {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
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
    try {
      const result = await uploadAvatar(session.user.id, {
        uri: asset.uri,
        mimeType: asset.mimeType,
        fileName: asset.fileName,
        base64: asset.base64,
      });
      if (result.error) {
        setIsError(true);
        setMessage(result.error);
        return;
      }
      await refreshProfile();
      setMessage(isAr ? "تم تحديث الصورة الشخصية." : "Profile photo updated.");
    } catch {
      setIsError(true);
      setMessage(isAr ? "تعذر تحديث الصورة. حاول مرة أخرى." : "Could not update the photo. Please try again.");
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!session?.user || avatarBusy || !profile?.avatarUrl) return;
    setAvatarBusy(true);
    setMessage("");
    setIsError(false);
    try {
      const result = await removeAvatar(session.user.id);
      if (result.error) {
        setIsError(true);
        setMessage(result.error);
        return;
      }
      await refreshProfile();
      setMessage(isAr ? "تمت إزالة الصورة الشخصية." : "Profile photo removed.");
    } catch {
      setIsError(true);
      setMessage(isAr ? "تعذر إزالة الصورة. حاول مرة أخرى." : "Could not remove the photo. Please try again.");
    } finally {
      setAvatarBusy(false);
    }
  };

  const save = async () => {
    if (!canSave || !session?.user) return;
    setMessage("");
    setIsError(false);
    setLoading(true);
    try {
      const result = await updateProfile(session.user.id, {
        displayName: normalizedName,
        username: normalizedUsername,
        timezone: timezone.trim(),
      });
      if (result.error || !result.data) {
        setIsError(true);
        setMessage(result.error ?? (isAr ? "تعذر حفظ التغييرات." : "Could not save your changes."));
        return;
      }

      await refreshProfile();
      setDisplayName(result.data.displayName);
      setUsername(result.data.username);
      setTimezone(result.data.timezone);
      setMessage(isAr ? "تم تحديث ملفك الشخصي بنجاح." : "Profile updated successfully.");
    } catch {
      setIsError(true);
      setMessage(
        isAr
          ? "تعذر حفظ التغييرات. تحقق من اتصالك وحاول مرة أخرى."
          : "Could not save your changes. Check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen keyboardAvoiding>
      <View style={{ gap: spacing.xxl }}>
        <ScreenHeader
          showBack
          eyebrow={isAr ? "بياناتك" : "Your details"}
          title={isAr ? "تعديل الملف الشخصي" : "Edit profile"}
        />

        <Card style={{ alignItems: "center", gap: spacing.lg }}>
          <Avatar
            initials={shortInitials(
              profile?.id ?? session?.user.id ?? "",
              displayName || profile?.displayName,
            )}
            tone="primary"
            size={84}
            imageUrl={profile?.avatarUrl}
          />
          <View style={{ width: "100%", flexDirection: "row", gap: spacing.md }}>
            <View style={{ flex: 1 }}>
              <SecondaryButton
                title={
                  avatarBusy
                    ? isAr ? "جارٍ التحديث…" : "Updating…"
                    : isAr ? "تغيير الصورة" : "Change photo"
                }
                loading={avatarBusy}
                disabled={loading}
                onPress={() => void handlePickAvatar()}
              />
            </View>
            {profile?.avatarUrl ? (
              <View style={{ flex: 1 }}>
                <SecondaryButton
                  title={isAr ? "إزالة" : "Remove"}
                  tone="danger"
                  disabled={avatarBusy || loading}
                  onPress={() => void handleRemoveAvatar()}
                />
              </View>
            ) : null}
          </View>
          <Text
            style={[
              typography.caption,
              { textAlign: "center", color: colors.textSecondary },
            ]}
          >
            {isAr
              ? "يدعم صور JPG وPNG وWebP بحجم أقصى 2 ميجابايت."
              : "Supports JPG, PNG, or WebP up to 2 MB."}
          </Text>
        </Card>

        <View style={{ gap: spacing.lg }}>
          <TextInputField
            label={isAr ? "البريد الإلكتروني" : "Email"}
            value={session?.user.email ?? ""}
            editable={false}
          />
          <TextInputField
            label={isAr ? "الاسم الظاهر" : "Display name"}
            value={displayName}
            onChangeText={(value) => {
              setDisplayName(value);
              setMessage("");
            }}
            placeholder={isAr ? "اسمك كما يظهر لأصدقائك" : "Your display name"}
            autoCapitalize="words"
            returnKeyType="next"
            error={displayName.length > 0 && !nameValid
              ? isAr ? "استخدم اسمًا من 2 إلى 80 حرفًا." : "Use 2–80 characters for your name."
              : undefined}
          />
          <TextInputField
            label={isAr ? "اسم المستخدم" : "Username"}
            value={username}
            onChangeText={(value) => {
              setUsername(value);
              setMessage("");
            }}
            placeholder="yourname"
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            returnKeyType="done"
            helperText={
              isAr
                ? "يظهر للأصدقاء بصيغة @username. من 3 إلى 24 حرفًا، ويبدأ بحرف إنجليزي. يجب أن يكون فريدًا."
                : "Shown to friends as @username. 3–24 characters, starts with a letter, and must be unique."
            }
            error={username.length > 0 && !usernameValid
              ? isAr ? "استخدم 3–24 حرفًا إنجليزيًا أو رقمًا أو _، وابدأ بحرف." : "Use 3–24 letters, numbers, or underscores; start with a letter."
              : undefined}
          />
          <View style={{ gap: spacing.sm }}>
            <Text
              style={[
                typography.label,
                { color: colors.textPrimary, textAlign, writingDirection },
              ]}
            >
              {isAr ? "المنطقة الزمنية" : "Timezone"}
            </Text>
            <SecondaryButton
              title={timezone}
              icon="globe-outline"
              onPress={() => setShowTimezonePicker(true)}
            />
          </View>
        </View>

        {profile?.createdAt ? (
          <Text
            style={[
              typography.caption,
              { color: colors.textSecondary, textAlign, writingDirection },
            ]}
          >
            {isAr
              ? `تاريخ إنشاء الحساب: ${new Date(profile.createdAt).toLocaleDateString()}`
              : `Account created ${new Date(profile.createdAt).toLocaleDateString()}`}
          </Text>
        ) : null}

        {message ? (
          <FeedbackBanner message={message} tone={isError ? "error" : "success"} />
        ) : null}

        <View style={{ gap: spacing.md }}>
          <PrimaryButton
            title={
              loading
                ? isAr ? "جارٍ الحفظ…" : "Saving…"
                : isAr ? "حفظ التغييرات" : "Save changes"
            }
            loading={loading}
            disabled={!canSave}
            onPress={() => void save()}
          />
          <SecondaryButton
            title={isAr ? "إلغاء" : "Cancel"}
            disabled={loading}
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
    </Screen>
  );
}
