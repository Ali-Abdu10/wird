import { Link, type Href } from "expo-router";
import { Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";

type PhasePlaceholderProps = {
  eyebrow: string;
  title: string;
  description: string;
  backHref?: Href;
};

export function PhasePlaceholder({
  eyebrow,
  title,
  description,
  backHref = "/(auth)/welcome" as Href,
}: PhasePlaceholderProps) {
  return (
    <ScreenContainer className="bg-background">
      <View className="flex-1 justify-center gap-5 p-6">
        <Text className="text-sm font-semibold uppercase tracking-[3px] text-primary">{eyebrow}</Text>
        <Text className="text-4xl font-bold leading-tight text-foreground">{title}</Text>
        <Text className="text-base leading-7 text-muted">{description}</Text>
        <Link href={backHref} className="mt-4 text-base font-semibold text-primary">
          Back to entry
        </Link>
      </View>
    </ScreenContainer>
  );
}
