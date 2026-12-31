import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Link } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from "react-native";

import { useColors } from "@/hooks/use-colors";

type IconName = keyof typeof Ionicons.glyphMap;
type CardVariant = "default" | "elevated" | "hero";

const pressFeedback = (pressed: boolean) => ({
  opacity: pressed ? 0.88 : 1,
  transform: [{ scale: pressed ? 0.985 : 1 }],
});

export function ScreenHeader({
  eyebrow, title, subtitle, action, onAction,
}: {
  eyebrow?: string; title: string; subtitle?: string; action?: IconName; onAction?: () => void;
}) {
  const colors = useColors();
  return (
    <View className="mb-7 flex-row items-start justify-between gap-4">
      <View className="flex-1 gap-2">
        {eyebrow ? <Text style={{ color: colors.accent }} className="text-[11px] font-bold uppercase tracking-[2.8px]">{eyebrow}</Text> : null}
        <Text className="text-[34px] font-bold leading-[42px] tracking-[-0.9px] text-foreground">{title}</Text>
        {subtitle ? <Text className="max-w-[520px] text-[15px] leading-6 text-muted">{subtitle}</Text> : null}
      </View>
      {action && onAction ? <IconButton icon={action} onPress={onAction} accessibilityLabel={action} /> : null}
    </View>
  );
}

export function IconButton({
  icon, onPress, accessibilityLabel, filled = false, disabled = false,
}: {
  icon: IconName; onPress?: () => void; accessibilityLabel: string; filled?: boolean; disabled?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [pressFeedback(pressed), {
        width: 48, height: 48, borderRadius: 18, alignItems: "center", justifyContent: "center",
        backgroundColor: filled ? colors.primary : colors.surface,
        borderWidth: filled ? 0 : 1, borderColor: colors.border, opacity: disabled ? 0.45 : undefined,
      }]}>
      <Ionicons name={icon} size={21} color={filled ? colors.background : colors.foreground} />
    </Pressable>
  );
}

export function PrimaryButton({
  title, onPress, icon, compact = false, disabled = false, loading = false,
}: {
  title: string; onPress?: () => void; icon?: IconName; compact?: boolean; disabled?: boolean; loading?: boolean;
}) {
  const colors = useColors();
  const isDisabled = disabled || loading;
  return (
    <Pressable accessibilityRole="button" disabled={isDisabled} onPress={onPress}
      style={({ pressed }) => [pressFeedback(pressed), {
        minHeight: compact ? 46 : 56, borderRadius: compact ? 15 : 18,
        paddingHorizontal: compact ? 17 : 22, flexDirection: "row", gap: 9,
        alignItems: "center", justifyContent: "center", backgroundColor: colors.primary,
        opacity: isDisabled ? 0.48 : undefined,
      }]}>
      {loading ? <ActivityIndicator size="small" color={colors.background} /> : icon ? <Ionicons name={icon} size={18} color={colors.background} /> : null}
      <Text className="text-[15px] font-bold tracking-[0.1px] text-background">{title}</Text>
    </Pressable>
  );
}

export function SecondaryButton({
  title, onPress, compact = false, disabled = false, loading = false,
}: {
  title: string; onPress?: () => void; compact?: boolean; disabled?: boolean; loading?: boolean;
}) {
  const colors = useColors();
  const isDisabled = disabled || loading;
  return (
    <Pressable accessibilityRole="button" disabled={isDisabled} onPress={onPress}
      style={({ pressed }) => [pressFeedback(pressed), {
        minHeight: compact ? 46 : 56, borderRadius: compact ? 15 : 19,
        paddingHorizontal: compact ? 17 : 22, flexDirection: "row", gap: 8,
        alignItems: "center", justifyContent: "center", backgroundColor: colors.surface,
        borderWidth: 1, borderColor: colors.border, opacity: isDisabled ? 0.48 : undefined,
      }]}>
      {loading ? <ActivityIndicator size="small" color={colors.foreground} /> : null}
      <Text className="text-[15px] font-bold text-foreground">{title}</Text>
    </Pressable>
  );
}

export function Card({
  children, style, className = "", variant = "default",
}: {
  children: React.ReactNode; style?: ViewStyle; className?: string; variant?: CardVariant;
}) {
  const colors = useColors();
  const elevated = variant !== "default";
  const shadow: ViewStyle = elevated ? Platform.select({
    ios: { shadowColor: "#102B25", shadowOffset: { width: 0, height: variant === "hero" ? 10 : 5 }, shadowOpacity: 0.07, shadowRadius: variant === "hero" ? 24 : 14 },
    android: { elevation: variant === "hero" ? 4 : 2 },
    default: {},
  }) ?? {} : {};
  return (
    <View style={[
      { backgroundColor: colors.surface, borderColor: variant === "hero" ? colors.primary : colors.border,
        borderWidth: variant === "hero" ? 1.25 : 1, borderRadius: variant === "hero" ? 30 : 22 },
      shadow, style,
    ]} className={`p-5 ${className}`}>
      {children}
    </View>
  );
}

export function SectionHeader({ title, action, href }: { title: string; action?: string; href?: string }) {
  const colors = useColors();
  return (
    <View className="mb-4 flex-row items-center justify-between">
      <Text className="text-[20px] font-bold tracking-[-0.35px] text-foreground">{title}</Text>
      {action && href ? <Link href={href as never} style={{ color: colors.primary }} className="text-sm font-bold">{action}</Link> : null}
    </View>
  );
}

export function Avatar({
  initials, color, size = 48, online = false, imageUrl,
}: {
  initials: string; color: string; size?: number; online?: boolean; imageUrl?: string | null;
}) {
  const colors = useColors();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(imageUrl && failedUrl !== imageUrl);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      {showImage ? <Image source={{ uri: imageUrl! }} style={{ width: size, height: size, borderRadius: size / 2 }} contentFit="cover" transition={180} onError={() => setFailedUrl(imageUrl ?? null)} />
        : <Text style={{ fontSize: size * 0.28 }} className="font-bold text-white">{initials}</Text>}
      {online ? <View style={{ position: "absolute", right: 0, bottom: 1, width: size * 0.24, height: size * 0.24, borderRadius: size, backgroundColor: colors.success, borderWidth: 2, borderColor: colors.surface }} /> : null}
    </View>
  );
}

export function ProgressBar({ value, color, height = 7 }: { value: number; color?: string; height?: number }) {
  const colors = useColors();
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <View style={{ height, backgroundColor: colors.surfaceMuted }} className="overflow-hidden rounded-full">
      <View style={{ width: `${clamped}%`, backgroundColor: color ?? colors.primary }} className="h-full rounded-full" />
    </View>
  );
}

export function Pill({ label, tone = "neutral" }: { label: string; tone?: "neutral" | "success" | "accent" | "primary" }) {
  const colors = useColors();
  const foreground = tone === "success" ? colors.success : tone === "accent" ? colors.accent : tone === "primary" ? colors.primary : colors.muted;
  const background = tone === "success" ? `${colors.success}1C` : tone === "accent" ? `${colors.accent}22` : tone === "primary" ? `${colors.primary}16` : colors.surfaceMuted;
  return <View style={{ backgroundColor: background }} className="self-start rounded-full px-3 py-1.5"><Text style={{ color: foreground }} className="text-xs font-bold">{label}</Text></View>;
}

export function SearchField({ value, onChangeText, placeholder }: Pick<TextInputProps, "value" | "onChangeText" | "placeholder">) {
  const colors = useColors();
  return (
    <View className="mb-5 flex-row items-center gap-3 rounded-[18px] border border-border bg-surface px-4">
      <Ionicons name="search" size={19} color={colors.muted} />
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted}
        selectionColor={colors.primary}
        className="min-h-[54px] flex-1 text-base text-foreground" />
    </View>
  );
}

export function EmptyState({
  icon = "leaf-outline", title, description, actionLabel, onAction,
}: {
  icon?: IconName; title: string; description: string; actionLabel?: string; onAction?: () => void;
}) {
  const colors = useColors();
  return (
    <View className="items-center gap-3 rounded-[28px] border border-dashed border-border bg-surface px-6 py-11">
      <View style={{ backgroundColor: `${colors.primary}16` }} className="h-16 w-16 items-center justify-center rounded-[22px]">
        <Ionicons name={icon} size={29} color={colors.primary} />
      </View>
      <Text className="text-lg font-bold text-foreground">{title}</Text>
      <Text className="max-w-xs text-center text-sm leading-6 text-muted">{description}</Text>
      {actionLabel && onAction ? <View className="mt-2"><PrimaryButton title={actionLabel} onPress={onAction} compact /></View> : null}
    </View>
  );
}

export function InputField({ label, rightAccessory, ...props }: TextInputProps & { label: string; rightAccessory?: React.ReactNode }) {
  const colors = useColors();
  return (
    <View className="gap-2">
      <Text className="text-sm font-semibold text-foreground">{label}</Text>
      <View className="min-h-[56px] flex-row items-center rounded-[18px] border border-border bg-surface px-4">
        <TextInput {...props} placeholderTextColor={colors.muted} className="min-h-[54px] flex-1 text-base text-foreground" />
        {rightAccessory}
      </View>
    </View>
  );
}

export function Skeleton({ height = 16, width = "100%", borderRadius = 12, style }: {
  height?: number; width?: ViewStyle["width"]; borderRadius?: number; style?: ViewStyle;
}) {
  const colors = useColors();
  return <View style={[{ height, width, borderRadius, backgroundColor: colors.surfaceMuted }, style]} />;
}
