import { Link, type Href } from "expo-router";
import { Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";

export default function WelcomeScreen() {
  return (
    <ScreenContainer className="bg-background">
      <View className="flex-1 justify-between gap-10 p-6 pt-16">
        <View className="gap-5">
          <Text className="text-sm font-semibold uppercase tracking-[3px] text-primary">WIRD / وِرد</Text>
          <Text className="text-5xl font-bold leading-tight text-foreground">A calmer way to stay consistent.</Text>
          <Text className="text-base leading-7 text-muted">
            The entry flow is ready. Authentication and the full product experience arrive in their dedicated phases.
          </Text>
        </View>
        <View className="gap-4">
          <Link href={"/(auth)/login" as Href} className="rounded-2xl bg-primary p-4 text-center font-semibold text-background">
            Log in
          </Link>
          <Link href={"/(auth)/register" as Href} className="rounded-2xl border border-border p-4 text-center font-semibold text-foreground">
            Create an account
          </Link>
          <Link href="/(tabs)" className="p-3 text-center text-sm font-semibold text-primary">
            Continue to app preview
          </Link>
        </View>
      </View>
    </ScreenContainer>
  );
}
