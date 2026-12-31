import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  Pressable,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";

import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { fontFamily, sizing, spacing, typography } from "@/theme";
import type { IconName } from "./icon-button";

export interface TextInputFieldProps extends TextInputProps {
  label?: string;
  helperText?: string;
  error?: string;
  leadingIcon?: IconName;
  trailingAccessory?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
}

/**
 * Unified text input field.
 * White surface (#FFFFFF) in light mode, #19231E in dark mode, neutral border,
 * fixed height (52) and radius (14) for single-line inputs.
 */
export function TextInputField({
  label,
  helperText,
  error,
  leadingIcon,
  trailingAccessory,
  containerStyle,
  editable = true,
  multiline = false,
  onFocus,
  onBlur,
  style,
  ...props
}: TextInputFieldProps) {
  const colors = useColors();
  const { isRTL } = useLocalization();
  const [focused, setFocused] = useState(false);

  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  const borderColor = error
    ? colors.error
    : focused
      ? colors.primaryText
      : colors.border;

  const backgroundColor = editable ? colors.surface : colors.surfaceSecondary;

  return (
    <View style={[{ gap: spacing.sm }, containerStyle]}>
      {label ? (
        <Text
          style={[
            typography.label,
            { color: colors.textPrimary, textAlign, writingDirection },
          ]}
        >
          {label}
        </Text>
      ) : null}

      <View
        style={{
          minHeight: sizing.inputHeight,
          height: multiline ? undefined : sizing.inputHeight,
          borderRadius: sizing.controlRadius,
          borderWidth: focused || error ? 1.5 : 1,
          borderColor,
          backgroundColor,
          flexDirection: "row",
          alignItems: multiline ? "flex-start" : "center",
          paddingHorizontal: sizing.controlPaddingX,
          paddingVertical: multiline ? spacing.md : 0,
          gap: spacing.sm + 2,
        }}
      >
        {leadingIcon ? (
          <Ionicons
            name={leadingIcon}
            size={sizing.iconSizeMd}
            color={error ? colors.error : focused ? colors.primaryText : colors.textSecondary}
          />
        ) : null}

        <TextInput
          {...props}
          editable={editable}
          multiline={multiline}
          placeholderTextColor={colors.textSecondary}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[
            {
              flex: 1,
              fontFamily,
              fontSize: 15,
              lineHeight: 22,
              minHeight: multiline ? 72 : sizing.inputHeight - 2,
              color: editable ? colors.textPrimary : colors.textSecondary,
              textAlign,
              writingDirection,
              textAlignVertical: multiline ? "top" : "center",
            },
            style,
          ]}
        />

        {trailingAccessory ?? null}
      </View>

      {error ? (
        <Text
          style={[
            typography.caption,
            { color: colors.error, textAlign, writingDirection },
          ]}
        >
          {error}
        </Text>
      ) : helperText ? (
        <Text
          style={[
            typography.caption,
            { color: colors.textSecondary, textAlign, writingDirection },
          ]}
        >
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

export interface PasswordInputProps extends Omit<TextInputFieldProps, "secureTextEntry" | "trailingAccessory"> {
  initialVisible?: boolean;
}

/**
 * Unified password input with an accessible built-in visibility toggle.
 */
export function PasswordInput({ initialVisible = false, ...props }: PasswordInputProps) {
  const colors = useColors();
  const { language } = useLocalization();
  const [visible, setVisible] = useState(initialVisible);
  const isAr = language === "ar";

  return (
    <TextInputField
      {...props}
      secureTextEntry={!visible}
      autoCapitalize={props.autoCapitalize ?? "none"}
      autoCorrect={props.autoCorrect ?? false}
      trailingAccessory={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            visible
              ? isAr
                ? "إخفاء كلمة المرور"
                : "Hide password"
              : isAr
                ? "إظهار كلمة المرور"
                : "Show password"
          }
          onPress={() => setVisible((prev) => !prev)}
          hitSlop={6}
          style={({ pressed }) => ({
            width: 36,
            height: 36,
            alignItems: "center",
            justifyContent: "center",
            opacity: pressed ? 0.65 : 1,
          })}
        >
          <Ionicons
            name={visible ? "eye-off-outline" : "eye-outline"}
            size={sizing.iconSizeMd}
            color={colors.textSecondary}
          />
        </Pressable>
      }
    />
  );
}

export interface SearchInputProps extends Omit<TextInputFieldProps, "leadingIcon" | "trailingAccessory"> {
  onClear?: () => void;
}

/**
 * Unified search input with leading search icon and optional clear trigger.
 */
export function SearchInput({ value, onChangeText, onClear, ...props }: SearchInputProps) {
  const colors = useColors();
  const { language } = useLocalization();
  const hasValue = Boolean(value && value.length > 0);

  return (
    <TextInputField
      {...props}
      value={value}
      onChangeText={onChangeText}
      leadingIcon="search-outline"
      returnKeyType={props.returnKeyType ?? "search"}
      autoCorrect={props.autoCorrect ?? false}
      autoCapitalize={props.autoCapitalize ?? "none"}
      trailingAccessory={
        hasValue ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={language === "ar" ? "مسح البحث" : "Clear search"}
            hitSlop={6}
            onPress={() => {
              if (onClear) {
                onClear();
              } else {
                onChangeText?.("");
              }
            }}
            style={({ pressed }) => ({
              width: 32,
              height: 32,
              alignItems: "center",
              justifyContent: "center",
              opacity: pressed ? 0.65 : 1,
            })}
          >
            <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
          </Pressable>
        ) : null
      }
    />
  );
}
