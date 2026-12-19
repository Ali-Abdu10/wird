import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import { Pressable, Text, TextInput, View, type TextInputProps, type ViewStyle } from "react-native";

import { useColors } from "@/hooks/use-colors";

type IconName = keyof typeof Ionicons.glyphMap;

export function ScreenHeader({ eyebrow, title, subtitle, action, onAction }: { eyebrow?: string; title: string; subtitle?: string; action?: IconName; onAction?: () => void }) {
  return (
    <View className="mb-6 flex-row items-start justify-between gap-4">
      <View className="flex-1 gap-1">
        {eyebrow ? <Text className="text-xs font-bold uppercase tracking-[2px] text-primary">{eyebrow}</Text> : null}
        <Text className="text-3xl font-bold leading-tight text-foreground">{title}</Text>
        {subtitle ? <Text className="text-sm leading-5 text-muted">{subtitle}</Text> : null}
      </View>
      {action && onAction ? <IconButton icon={action} onPress={onAction} accessibilityLabel={action} /> : null}
    </View>
  );
}

export function IconButton({ icon, onPress, accessibilityLabel, filled = false }: { icon: IconName; onPress?: () => void; accessibilityLabel: string; filled?: boolean }) {
  const colors = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={({ pressed }) => [{ width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", backgroundColor: filled ? colors.primary : colors.surface, borderWidth: filled ? 0 : 1, borderColor: colors.border, opacity: pressed ? 0.72 : 1 }]}>
      <Ionicons name={icon} size={21} color={filled ? colors.background : colors.foreground} />
    </Pressable>
  );
}

export function PrimaryButton({ title, onPress, icon, compact = false }: { title: string; onPress?: () => void; icon?: IconName; compact?: boolean }) {
  const colors = useColors();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [{ minHeight: compact ? 42 : 52, borderRadius: compact ? 14 : 18, paddingHorizontal: compact ? 14 : 18, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", backgroundColor: colors.primary, opacity: pressed ? 0.78 : 1 }]}>
      {icon ? <Ionicons name={icon} size={18} color={colors.background} /> : null}
      <Text className="font-bold text-background">{title}</Text>
    </Pressable>
  );
}

export function SecondaryButton({ title, onPress, compact = false }: { title: string; onPress?: () => void; compact?: boolean }) {
  const colors = useColors();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [{ minHeight: compact ? 42 : 52, borderRadius: compact ? 14 : 18, paddingHorizontal: compact ? 14 : 18, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, opacity: pressed ? 0.78 : 1 }]}>
      <Text className="font-bold text-foreground">{title}</Text>
    </Pressable>
  );
}

export function Card({ children, style, className = "" }: { children: React.ReactNode; style?: ViewStyle; className?: string }) {
  return <View style={style} className={`rounded-3xl border border-border bg-surface p-5 ${className}`}>{children}</View>;
}

export function SectionHeader({ title, action, href }: { title: string; action?: string; href?: string }) {
  return (
    <View className="mb-3 flex-row items-center justify-between">
      <Text className="text-lg font-bold text-foreground">{title}</Text>
      {action && href ? <Link href={href as never} className="text-sm font-bold text-primary">{action}</Link> : null}
    </View>
  );
}

export function Avatar({ initials, color, size = 48, online = false }: { initials: string; color: string; size?: number; online?: boolean }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ fontSize: size * 0.28 }} className="font-bold text-white">{initials}</Text>
      {online ? <View style={{ position: "absolute", right: 0, bottom: 1, width: size * 0.25, height: size * 0.25, borderRadius: size, backgroundColor: "#4CAF72", borderWidth: 2, borderColor: "#fff" }} /> : null}
    </View>
  );
}

export function ProgressBar({ value, color }: { value: number; color?: string }) {
  const colors = useColors();
  return <View className="h-2 overflow-hidden rounded-full bg-border"><View style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color ?? colors.primary }} className="h-full rounded-full" /></View>;
}

export function Pill({ label, tone = "neutral" }: { label: string; tone?: "neutral" | "success" | "accent" }) {
  const colors = useColors();
  const background = tone === "success" ? `${colors.success}22` : tone === "accent" ? `${colors.warning}22` : colors.background;
  const foreground = tone === "success" ? colors.success : tone === "accent" ? colors.warning : colors.muted;
  return <View style={{ backgroundColor: background }} className="self-start rounded-full px-3 py-1"><Text style={{ color: foreground }} className="text-xs font-bold">{label}</Text></View>;
}

export function SearchField({ value, onChangeText, placeholder }: Pick<TextInputProps, "value" | "onChangeText" | "placeholder">) {
  const colors = useColors();
  return <View className="mb-5 flex-row items-center gap-3 rounded-2xl border border-border bg-surface px-4"><Ionicons name="search" size={19} color={colors.muted} /><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} className="min-h-[50px] flex-1 text-base text-foreground" /></View>;
}

export function EmptyState({ icon = "leaf-outline", title, description }: { icon?: IconName; title: string; description: string }) {
  const colors = useColors();
  return <View className="items-center gap-3 rounded-3xl border border-dashed border-border bg-surface px-6 py-10"><Ionicons name={icon} size={34} color={colors.primary} /><Text className="text-lg font-bold text-foreground">{title}</Text><Text className="max-w-xs text-center text-sm leading-5 text-muted">{description}</Text></View>;
}

export function InputField({ label, ...props }: TextInputProps & { label: string }) {
  const colors = useColors();
  return <View className="gap-2"><Text className="text-sm font-bold text-foreground">{label}</Text><TextInput {...props} placeholderTextColor={colors.muted} className="min-h-[52px] rounded-2xl border border-border bg-surface px-4 text-base text-foreground" /></View>;
}
