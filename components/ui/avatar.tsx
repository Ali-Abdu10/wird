import { Image } from "expo-image";
import { useState } from "react";
import { Text, View, type StyleProp, type ViewStyle } from "react-native";

import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { fontFamily } from "@/theme";

export type AvatarTone = "primary" | "sage" | "brass";

export interface AvatarProps {
  initials: string;
  size?: number;
  tone?: AvatarTone;
  online?: boolean;
  imageUrl?: string | null;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Unified circular avatar supporting remote images with accessible initials fallback.
 */
export function Avatar({
  initials,
  size = 44,
  tone = "primary",
  online = false,
  imageUrl,
  accessibilityLabel,
  style,
}: AvatarProps) {
  const colors = useColors();
  const { isRTL } = useLocalization();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(imageUrl && failedUrl !== imageUrl);

  const surface =
    tone === "sage"
      ? { bg: colors.sage, fg: colors.textPrimary }
      : tone === "brass"
        ? { bg: colors.warningSoft, fg: colors.warning }
        : { bg: colors.primary, fg: colors.onPrimary };

  const indicatorSize = Math.max(10, Math.round(size * 0.25));

  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          position: "relative",
        },
        style,
      ]}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: surface.bg,
          borderWidth: tone === "sage" || tone === "brass" ? 1 : 0,
          borderColor: colors.border,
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
          <Text
            style={{
              fontFamily,
              fontSize: Math.max(11, Math.round(size * 0.34)),
              fontWeight: "700",
              color: surface.fg,
            }}
          >
            {initials}
          </Text>
        )}
      </View>

      {online ? (
        <View
          style={{
            position: "absolute",
            bottom: 0,
            ...(isRTL ? { left: 0 } : { right: 0 }),
            width: indicatorSize,
            height: indicatorSize,
            borderRadius: indicatorSize / 2,
            backgroundColor: colors.success,
            borderWidth: 2,
            borderColor: colors.surface,
          }}
        />
      ) : null}
    </View>
  );
}
