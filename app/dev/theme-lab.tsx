import { Redirect } from "expo-router";
import { useMemo, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import { ScreenContainer } from "@/components/screen-container";
import { ThemedView } from "@/components/themed-view";
import {
  Card,
  Pill,
  PrimaryButton,
  ProgressBar,
  SecondaryButton,
  Skeleton,
} from "@/components/ui/wird-ui";
import { SchemeColors, type ColorScheme } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import { useThemeContext } from "@/lib/theme-provider";

const logoMark = require("@/assets/images/wird-logo-mark.png");
const logoHorizontal = require("@/assets/images/wird-logo-horizontal.png");

type PaletteName = keyof typeof SchemeColors.light;

const paletteNames: PaletteName[] = Object.keys(SchemeColors.light) as PaletteName[];

function ColorSwatch({ name, value }: { name: PaletteName; value: string }) {
  return (
    <View className="flex-row items-center justify-between rounded-xl border border-border px-3 py-2">
      <View className="flex-row items-center gap-3">
        <View
          className="h-6 w-6 rounded-full border border-border"
          style={{ backgroundColor: value }}
        />
        <Text className="text-sm font-semibold text-foreground">{name}</Text>
      </View>
      <Text className="font-mono text-xs text-muted">{value}</Text>
    </View>
  );
}

export default function ThemeLabScreen() {
  if (!__DEV__) {
    return <Redirect href="/" />;
  }
  return <ThemeLabContent />;
}

function ThemeLabContent() {
  const [pressCount, setPressCount] = useState(0);
  const [lastAction, setLastAction] = useState<string>("None yet");
  const { colorScheme, setColorScheme } = useThemeContext();
  const colors = useColors();

  const swatches = useMemo(
    () =>
      paletteNames.map((name) => ({
        name,
        value: SchemeColors[colorScheme][name],
      })),
    [colorScheme],
  );

  const tileStyles = useMemo(() => {
    const build = (scheme: ColorScheme) => ({
      background: SchemeColors[scheme].background,
      border: SchemeColors[scheme].border,
      text: SchemeColors[scheme].foreground,
      subText: SchemeColors[scheme].muted,
      activeBackground: SchemeColors[scheme].primary,
      activeText: SchemeColors[scheme].background,
    });
    return {
      light: build("light"),
      dark: build("dark"),
    };
  }, []);

  return (
    <AuthGuard>
      <ScreenContainer className="p-5">
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          <View className="gap-5 pb-10">
            {/* Brand Header */}
            <Card variant="hero" className="items-center gap-4">
              <Image
                source={logoMark}
                className="h-16 w-16"
                resizeMode="contain"
                accessibilityLabel="WIRD Dawn Crescent Mark"
              />
              <View className="items-center gap-1">
                <Text className="text-xl font-bold text-foreground">
                  WIRD Design System Lab
                </Text>
                <Text className="text-xs text-muted">
                  Dawn Crescent Brand Tokens · {colorScheme} mode
                </Text>
              </View>
              <View className="w-full overflow-hidden rounded-2xl bg-[#FAF9F6] py-2">
                <Image
                  source={logoHorizontal}
                  className="h-12 w-full"
                  resizeMode="contain"
                  accessibilityLabel="WIRD Horizontal Logo"
                />
              </View>
            </Card>

            {/* Theme Switcher */}
            <View className="flex-row gap-2">
              {(["light", "dark"] as ColorScheme[]).map((scheme) => (
                <Pressable
                  key={scheme}
                  style={[
                    styles.schemeToggle,
                    {
                      backgroundColor:
                        colorScheme === scheme
                          ? tileStyles[scheme].activeBackground
                          : tileStyles[scheme].background,
                      borderColor:
                        colorScheme === scheme
                          ? tileStyles[scheme].activeBackground
                          : tileStyles[scheme].border,
                    },
                  ]}
                  onPress={() => {
                    setColorScheme(scheme);
                    setLastAction(`Applied ${scheme} globally`);
                  }}
                >
                  <Text
                    style={[
                      styles.schemeToggleTitle,
                      {
                        color:
                          colorScheme === scheme
                            ? tileStyles[scheme].activeText
                            : tileStyles[scheme].text,
                      },
                    ]}
                  >
                    {scheme === "light" ? "Light preview" : "Dark preview"}
                  </Text>
                  <Text
                    style={[
                      styles.schemeToggleSubtitle,
                      {
                        color:
                          colorScheme === scheme
                            ? tileStyles[scheme].activeText
                            : tileStyles[scheme].subText,
                      },
                    ]}
                  >
                    NativeWind + useColors
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Buttons & Pills */}
            <Card variant="elevated" className="gap-4">
              <Text className="text-lg font-bold text-foreground">
                Buttons & Pills
              </Text>
              <View className="flex-row flex-wrap gap-2">
                <Pill label="Neutral" tone="neutral" />
                <Pill label="Primary" tone="primary" />
                <Pill label="Accent" tone="accent" />
                <Pill label="Success" tone="success" />
              </View>
              <View className="gap-2.5">
                <PrimaryButton
                  title={`Primary Action (${pressCount})`}
                  icon="sparkles-outline"
                  onPress={() => {
                    setPressCount((c) => c + 1);
                    setLastAction("Pressed PrimaryButton");
                  }}
                />
                <View className="flex-row gap-2.5">
                  <View className="flex-1">
                    <PrimaryButton title="Loading" loading compact />
                  </View>
                  <View className="flex-1">
                    <PrimaryButton title="Disabled" disabled compact />
                  </View>
                </View>
                <SecondaryButton
                  title="Secondary Action"
                  onPress={() => {
                    setPressCount((c) => c + 1);
                    setLastAction("Pressed SecondaryButton");
                  }}
                />
              </View>
              <ProgressBar value={68} height={10} />
              <ProgressBar value={45} color={colors.accent} height={8} />
              <Text className="text-xs text-muted">
                Last action: {lastAction}
              </Text>
            </Card>

            {/* Skeleton Preview */}
            <Card className="gap-3">
              <Text className="text-lg font-bold text-foreground">
                Loading Skeletons
              </Text>
              <View className="flex-row items-center gap-3">
                <Skeleton height={44} width={44} borderRadius={22} />
                <View className="flex-1 gap-2">
                  <Skeleton height={14} width="60%" />
                  <Skeleton height={12} width="85%" />
                </View>
              </View>
            </Card>

            {/* Live Palette Swatches */}
            <ThemedView className="rounded-3xl border border-border p-5">
              <Text className="text-lg font-bold text-foreground">
                Palette tokens
              </Text>
              <Text className="mt-1 text-sm text-muted">
                Live values for {colorScheme} scheme
              </Text>
              <View className="mt-3 gap-2">
                {swatches.map((item) => (
                  <ColorSwatch key={item.name} name={item.name} value={item.value} />
                ))}
              </View>
            </ThemedView>
          </View>
        </ScrollView>
      </ScreenContainer>
    </AuthGuard>
  );
}

const styles = StyleSheet.create({
  schemeToggle: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 4,
  },
  schemeToggleTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  schemeToggleSubtitle: {
    fontSize: 12,
  },
});
