import { Ionicons } from "@expo/vector-icons";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors, useThemeTokens } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { radii, sizing, spacing, typography } from "@/theme";
import { SecondaryButton } from "./button";
import type { IconName } from "./icon-button";

export type FeedbackTone = "success" | "error" | "warning" | "info";

const TONE_ICONS: Record<FeedbackTone, IconName> = {
  success: "checkmark-circle-outline",
  error: "alert-circle-outline",
  warning: "warning-outline",
  info: "information-circle-outline",
};

function useFeedbackPalette(tone: FeedbackTone) {
  const colors = useColors();
  return {
    success: { bg: colors.successSoft, fg: colors.success, border: colors.success },
    error: { bg: colors.errorSoft, fg: colors.error, border: colors.error },
    warning: { bg: colors.warningSoft, fg: colors.warning, border: colors.brass },
    info: { bg: colors.infoSoft, fg: colors.info, border: colors.info },
  }[tone];
}

export interface FeedbackBannerProps {
  message: string;
  tone?: FeedbackTone;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Unified inline feedback/callout banner replacing ad-hoc error/success boxes across screens.
 */
export function FeedbackBanner({
  message,
  tone = "info",
  actionLabel,
  onAction,
  onDismiss,
  style,
}: FeedbackBannerProps) {
  const { isRTL, language } = useLocalization();
  const palette = useFeedbackPalette(tone);
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  return (
    <View
      accessibilityRole={tone === "error" ? "alert" : "text"}
      style={[
        {
          borderRadius: sizing.controlRadius,
          backgroundColor: palette.bg,
          borderWidth: 1,
          borderColor: `${palette.border}40`,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md + 2,
          gap: spacing.md,
        },
        style,
      ]}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing.sm + 2 }}>
        <Ionicons
          name={TONE_ICONS[tone]}
          size={sizing.iconSizeMd}
          color={palette.fg}
          style={{ marginTop: 1 }}
        />
        <Text
          style={[
            typography.label,
            { flex: 1, color: palette.fg, textAlign, writingDirection, lineHeight: 21 },
          ]}
        >
          {message}
        </Text>
        {onDismiss ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={language === "ar" ? "إغلاق" : "Dismiss"}
            hitSlop={8}
            onPress={onDismiss}
          >
            <Ionicons name="close" size={18} color={palette.fg} />
          </Pressable>
        ) : null}
      </View>

      {actionLabel && onAction ? (
        <SecondaryButton title={actionLabel} onPress={onAction} />
      ) : null}
    </View>
  );
}

export interface ToastOptions {
  message: string;
  tone?: FeedbackTone;
  durationMs?: number;
}

type ToastState = ToastOptions & { id: number };

type ToastContextValue = {
  showToast: (options: ToastOptions) => void;
  hideToast: () => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

/**
 * Root-level toast host displaying concise transient feedback in both LTR and RTL.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const counterRef = useRef(0);

  const hideToast = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    ({ message, tone = "info", durationMs = 3200 }: ToastOptions) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      counterRef.current += 1;
      setToast({ id: counterRef.current, message, tone, durationMs });
      timerRef.current = setTimeout(() => {
        setToast(null);
        timerRef.current = null;
      }, durationMs);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const value = useMemo(() => ({ showToast, hideToast }), [hideToast, showToast]);

  return (
    <ToastContext.Provider value={value}>
      <View style={{ flex: 1 }}>
        {children}
        {toast ? <ToastOverlay toast={toast} onDismiss={hideToast} /> : null}
      </View>
    </ToastContext.Provider>
  );
}

function ToastOverlay({ toast, onDismiss }: { toast: ToastState; onDismiss: () => void }) {
  const insets = useSafeAreaInsets();
  const { elevation } = useThemeTokens();
  const colors = useColors();
  const { direction, isRTL, language } = useLocalization();
  const palette = useFeedbackPalette(toast.tone ?? "info");

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        top: Math.max(insets.top, Platform.OS === "web" ? 16 : 12) + spacing.sm,
        left: sizing.screenPaddingX,
        right: sizing.screenPaddingX,
        alignItems: "center",
        direction,
      }}
    >
      <View
        accessibilityRole="alert"
        style={[
          {
            width: "100%",
            maxWidth: 460,
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.sm + 2,
            borderRadius: radii.control,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: palette.border,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
          },
          elevation("floating"),
        ]}
      >
        <Ionicons name={TONE_ICONS[toast.tone ?? "info"]} size={sizing.iconSizeMd} color={palette.fg} />
        <Text
          style={[
            typography.bodyStrong,
            {
              flex: 1,
              color: colors.textPrimary,
              textAlign: isRTL ? "right" : "left",
              writingDirection: isRTL ? "rtl" : "ltr",
            },
          ]}
        >
          {toast.message}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={language === "ar" ? "إغلاق" : "Dismiss"}
          hitSlop={8}
          onPress={onDismiss}
        >
          <Ionicons name="close" size={18} color={colors.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
