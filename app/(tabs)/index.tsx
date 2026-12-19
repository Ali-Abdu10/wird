import { ScrollView, Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";

export default function HomeScreen() {
  return (
    <ScreenContainer className="bg-background">
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, padding: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 justify-between gap-10 pt-8">
          <View className="gap-8">
            <View className="gap-3">
              <Text className="text-sm font-semibold uppercase tracking-[3px] text-primary">
                WIRD / وِرد
              </Text>
              <Text className="max-w-sm text-4xl font-bold leading-tight text-foreground">
                Your daily wird, with friends who help you stay consistent.
              </Text>
              <Text className="max-w-sm text-base leading-7 text-muted">
                A quiet place for your Quran reading habit and the people who help you keep it.
              </Text>
            </View>

            <View className="gap-4 rounded-3xl border border-border bg-surface p-6">
              <View className="h-2 w-16 rounded-full bg-primary" />
              <Text className="text-xl font-semibold text-foreground">Foundation ready</Text>
              <Text className="text-base leading-6 text-muted">
                WIRD is being built in focused phases, with privacy, consistency, and a calm
                reading experience at its core.
              </Text>
            </View>
          </View>

          <Text className="text-center text-sm text-muted">
            وردك اليومي، ورفقة تعينك على الثبات.
          </Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
