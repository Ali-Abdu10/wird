import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { radii, spacing, typography } from "@/theme";
import { PrimaryButton, SecondaryButton } from "./button";
import { IconButton } from "./icon-button";

export type AppModalPresentation = "sheet" | "dialog";

export interface AppModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  presentation?: AppModalPresentation;
  children: React.ReactNode;
  maxHeight?: ViewStyle["maxHeight"];
  style?: StyleProp<ViewStyle>;
}

/**
 * Unified modal / bottom-sheet container enforcing theme overlay, surface tokens,
 * safe-area bottom spacing, RTL direction, and a consistent 44x44 close control.
 */
export function AppModal({
  visible,
  onClose,
  title,
  subtitle,
  presentation = "sheet",
  children,
  maxHeight = "85%",
  style,
}: AppModalProps) {
  const colors = useColors();
  const { direction, isRTL, language } = useLocalization();
  const insets = useSafeAreaInsets();
  const isSheet = presentation === "sheet";
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  const bottomPadding = isSheet
    ? Math.max(insets.bottom, Platform.OS === "web" ? spacing.xxl : spacing.xl) + spacing.sm
    : spacing.xxl;

  return (
    <Modal
      visible={visible}
      transparent
      animationType={isSheet ? "slide" : "fade"}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1, direction }}
      >
        <View
          style={{
            flex: 1,
            justifyContent: isSheet ? "flex-end" : "center",
            alignItems: isSheet ? "stretch" : "center",
            backgroundColor: colors.overlay,
            padding: isSheet ? 0 : spacing.xxl,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={language === "ar" ? "إغلاق" : "Close"}
            onPress={onClose}
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
            }}
          />

          <View
            accessibilityViewIsModal
            style={[
              {
                width: isSheet ? "100%" : "100%",
                maxWidth: isSheet ? undefined : 420,
                maxHeight,
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: isSheet ? 0 : 1,
                borderTopWidth: 1,
                borderTopLeftRadius: radii.modal,
                borderTopRightRadius: radii.modal,
                borderBottomLeftRadius: isSheet ? 0 : radii.modal,
                borderBottomRightRadius: isSheet ? 0 : radii.modal,
                paddingHorizontal: spacing.xxl,
                paddingTop: spacing.xxl,
                paddingBottom: bottomPadding,
                gap: spacing.lg,
              },
              style,
            ]}
          >
            {title || subtitle ? (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  gap: spacing.md,
                }}
              >
                <View style={{ flex: 1, gap: spacing.xs }}>
                  {title ? (
                    <Text
                      style={[
                        typography.sectionTitle,
                        { color: colors.textPrimary, textAlign, writingDirection },
                      ]}
                    >
                      {title}
                    </Text>
                  ) : null}
                  {subtitle ? (
                    <Text
                      style={[
                        typography.caption,
                        { color: colors.textSecondary, textAlign, writingDirection },
                      ]}
                    >
                      {subtitle}
                    </Text>
                  ) : null}
                </View>
                <IconButton
                  icon="close"
                  accessibilityLabel={language === "ar" ? "إغلاق" : "Close"}
                  onPress={onClose}
                />
              </View>
            ) : null}

            {children}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
  confirmDisabled?: boolean;
  destructive?: boolean;
  children?: React.ReactNode;
}

/**
 * Unified confirmation dialog built on AppModal with aligned 52px action buttons.
 */
export function ConfirmDialog({
  visible,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  loading = false,
  confirmDisabled = false,
  destructive = false,
  children,
}: ConfirmDialogProps) {
  const colors = useColors();
  const { isRTL, language } = useLocalization();
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  return (
    <AppModal
      visible={visible}
      onClose={onCancel}
      presentation="dialog"
      title={title}
    >
      <Text
        style={[
          typography.body,
          { color: colors.textSecondary, textAlign, writingDirection },
        ]}
      >
        {description}
      </Text>

      {children ?? null}

      <View style={{ flexDirection: "row", gap: spacing.md, marginTop: spacing.xs }}>
        <View style={{ flex: 1 }}>
          <SecondaryButton
            title={cancelLabel ?? (language === "ar" ? "إلغاء" : "Cancel")}
            disabled={loading}
            onPress={onCancel}
          />
        </View>
        <View style={{ flex: 1 }}>
          <PrimaryButton
            title={confirmLabel}
            tone={destructive ? "danger" : "default"}
            loading={loading}
            disabled={confirmDisabled}
            onPress={onConfirm}
          />
        </View>
      </View>
    </AppModal>
  );
}
