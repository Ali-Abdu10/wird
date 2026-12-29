import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Link } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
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

export function ScreenHeader({
  eyebrow,
  title,
  subtitle,
  action,
  onAction,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: IconName;
  onAction?: () => void;
}) {
  return (
    <View className="mb-6 flex-row items-start justify-between gap-4">
      <View className="flex-1 gap-1.5">
        {eyebrow ? (
          <Text className="text-xs font-bold uppercase tracking-[2px] text-primary">
            {eyebrow}
          </Text>
        ) : null}
        <Text className="text-3xl font-bold leading-tight text-foreground">
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-sm leading-6 text-muted">{subtitle}</Text>
        ) : null}
      </View>
      {action && onAction ? (
        <IconButton icon={action} onPress={onAction} accessibilityLabel={action} />
      ) : null}
    </View>
  );
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  filled = false,
  disabled = false,
  badgeCount = 0,
}: {
  icon: IconName;
  onPress?: () => void;
  accessibilityLabel: string;
  filled?: boolean;
  disabled?: boolean;
  badgeCount?: number;
}) {
  const colors = useColors();
  const showBadge = badgeCount > 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        showBadge ? `${accessibilityLabel} (${badgeCount})` : accessibilityLabel
      }
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          width: 46,
          height: 46,
          borderRadius: 23,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: filled ? colors.primary : colors.surface,
          borderWidth: filled ? 0 : 1,
          borderColor: colors.border,
          opacity: disabled ? 0.45 : pressed ? 0.72 : 1,
        },
      ]}
    >
      <Ionicons
        name={icon}
        size={21}
        color={filled ? colors.background : colors.foreground}
      />
      {showBadge ? (
        <View
          style={{
            position: "absolute",
            top: -2,
            right: -2,
            minWidth: 18,
            height: 18,
            borderRadius: 9,
            paddingHorizontal: 4,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.accent,
            borderWidth: 1.5,
            borderColor: colors.background,
          }}
        >
          <Text style={{ color: "#131A18", fontSize: 10, fontWeight: "700" }}>
            {badgeCount > 99 ? "99+" : badgeCount}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function PrimaryButton({
  title,
  onPress,
  icon,
  compact = false,
  disabled = false,
  loading = false,
}: {
  title: string;
  onPress?: () => void;
  icon?: IconName;
  compact?: boolean;
  disabled?: boolean;
  loading?: boolean;
}) {
  const colors = useColors();
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: compact ? 44 : 52,
          borderRadius: compact ? 14 : 18,
          paddingHorizontal: compact ? 16 : 20,
          flexDirection: "row",
          gap: 8,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.primary,
          opacity: isDisabled ? 0.5 : pressed ? 0.82 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.background} />
      ) : icon ? (
        <Ionicons name={icon} size={18} color={colors.background} />
      ) : null}
      <Text className="text-[15px] font-bold text-background">{title}</Text>
    </Pressable>
  );
}

export function SecondaryButton({
  title,
  onPress,
  compact = false,
  disabled = false,
  loading = false,
}: {
  title: string;
  onPress?: () => void;
  compact?: boolean;
  disabled?: boolean;
  loading?: boolean;
}) {
  const colors = useColors();
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: compact ? 44 : 52,
          borderRadius: compact ? 14 : 18,
          paddingHorizontal: compact ? 16 : 20,
          flexDirection: "row",
          gap: 8,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          opacity: isDisabled ? 0.5 : pressed ? 0.78 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.foreground} />
      ) : null}
      <Text className="text-[15px] font-bold text-foreground">{title}</Text>
    </Pressable>
  );
}

export function Card({
  children,
  style,
  className = "",
  variant = "default",
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  className?: string;
  variant?: CardVariant;
}) {
  const colors = useColors();
  const elevationStyle: ViewStyle =
    variant === "elevated" || variant === "hero"
      ? Platform.select({
          ios: {
            shadowColor: "#131A18",
            shadowOffset: { width: 0, height: variant === "hero" ? 8 : 4 },
            shadowOpacity: variant === "hero" ? 0.08 : 0.05,
            shadowRadius: variant === "hero" ? 20 : 12,
          },
          android: {
            elevation: variant === "hero" ? 4 : 2,
          },
          default: {},
        }) ?? {}
      : {};

  const variantStyle: ViewStyle =
    variant === "hero"
      ? {
          borderColor: `${colors.primary}38`,
          borderWidth: 1.25,
          backgroundColor: colors.surface,
        }
      : {
          borderColor: colors.border,
          borderWidth: 1,
          backgroundColor: colors.surface,
        };

  return (
    <View
      style={[variantStyle, elevationStyle, style]}
      className={`rounded-3xl p-5 ${className}`}
    >
      {children}
    </View>
  );
}

export function SectionHeader({
  title,
  action,
  href,
}: {
  title: string;
  action?: string;
  href?: string;
}) {
  return (
    <View className="mb-3 flex-row items-center justify-between">
      <Text className="text-lg font-bold text-foreground">{title}</Text>
      {action && href ? (
        <Link href={href as never} className="text-sm font-bold text-primary">
          {action}
        </Link>
      ) : null}
    </View>
  );
}

export function Avatar({
  initials,
  color,
  size = 48,
  online = false,
  imageUrl,
}: {
  initials: string;
  color: string;
  size?: number;
  online?: boolean;
  imageUrl?: string | null;
}) {
  const colors = useColors();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(imageUrl && failedUrl !== imageUrl);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      {showImage ? (
        <Image
          source={{ uri: imageUrl! }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          contentFit="cover"
          transition={150}
          onError={() => setFailedUrl(imageUrl ?? null)}
        />
      ) : (
        <Text style={{ fontSize: size * 0.28 }} className="font-bold text-white">
          {initials}
        </Text>
      )}
      {online ? (
        <View
          style={{
            position: "absolute",
            right: 0,
            bottom: 1,
            width: size * 0.25,
            height: size * 0.25,
            borderRadius: size,
            backgroundColor: colors.success,
            borderWidth: 2,
            borderColor: colors.surface,
          }}
        />
      ) : null}
    </View>
  );
}

export function ProgressBar({
  value,
  color,
  height = 8,
}: {
  value: number;
  color?: string;
  height?: number;
}) {
  const colors = useColors();
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <View
      style={{ height, backgroundColor: colors.surfaceMuted }}
      className="overflow-hidden rounded-full"
    >
      <View
        style={{
          width: `${clamped}%`,
          backgroundColor: color ?? colors.primary,
        }}
        className="h-full rounded-full"
      />
    </View>
  );
}

export function Pill({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "success" | "accent" | "primary";
}) {
  const colors = useColors();
  const background =
    tone === "success"
      ? `${colors.success}1F`
      : tone === "accent"
        ? `${colors.accent}24`
        : tone === "primary"
          ? `${colors.primary}1A`
          : colors.surfaceMuted;
  const foreground =
    tone === "success"
      ? colors.success
      : tone === "accent"
        ? colors.accent
        : tone === "primary"
          ? colors.primary
          : colors.muted;
  return (
    <View
      style={{ backgroundColor: background }}
      className="self-start rounded-full px-3 py-1"
    >
      <Text style={{ color: foreground }} className="text-xs font-bold">
        {label}
      </Text>
    </View>
  );
}

export function SearchField({
  value,
  onChangeText,
  placeholder,
}: Pick<TextInputProps, "value" | "onChangeText" | "placeholder">) {
  const colors = useColors();
  return (
    <View className="mb-5 flex-row items-center gap-3 rounded-2xl border border-border bg-surface px-4">
      <Ionicons name="search" size={19} color={colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        className="min-h-[50px] flex-1 text-base text-foreground"
      />
    </View>
  );
}

export function EmptyState({
  icon = "leaf-outline",
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon?: IconName;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const colors = useColors();
  return (
    <View className="items-center gap-3 rounded-3xl border border-dashed border-border bg-surface px-6 py-10">
      <View
        style={{ backgroundColor: `${colors.primary}14` }}
        className="h-14 w-14 items-center justify-center rounded-2xl"
      >
        <Ionicons name={icon} size={28} color={colors.primary} />
      </View>
      <Text className="text-lg font-bold text-foreground">{title}</Text>
      <Text className="max-w-xs text-center text-sm leading-6 text-muted">
        {description}
      </Text>
      {actionLabel && onAction ? (
        <View className="mt-1">
          <PrimaryButton title={actionLabel} onPress={onAction} compact />
        </View>
      ) : null}
    </View>
  );
}

export function InputField({
  label,
  rightAccessory,
  ...props
}: TextInputProps & { label: string; rightAccessory?: React.ReactNode }) {
  const colors = useColors();
  return (
    <View className="gap-2">
      <Text className="text-sm font-bold text-foreground">{label}</Text>
      <View className="min-h-[52px] flex-row items-center rounded-2xl border border-border bg-surface px-4">
        <TextInput
          {...props}
          placeholderTextColor={colors.muted}
          className="min-h-[52px] flex-1 text-base text-foreground"
        />
        {rightAccessory}
      </View>
    </View>
  );
}

export function Skeleton({
  height = 16,
  width = "100%",
  borderRadius = 12,
  style,
}: {
  height?: number;
  width?: ViewStyle["width"];
  borderRadius?: number;
  style?: ViewStyle;
}) {
  const colors = useColors();
  const [opacity] = useState(() => new Animated.Value(0.55));
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 850,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 850,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => {
      mountedRef.current = false;
      animation.stop();
    };
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          height,
          width,
          borderRadius,
          backgroundColor: colors.surfaceMuted,
          opacity,
        },
        style,
      ]}
    />
  );
}
