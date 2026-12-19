import { Link } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { PrimaryButton } from "@/components/ui/wird-ui";

const slides = [
  ["01", "Your personal daily wird", "Choose a reading rhythm that feels possible, then return to it one day at a time."],
  ["02", "Reading with friends", "Private groups give your habit a gentle sense of company without turning it into a competition."],
  ["03", "Consistency together", "Small, steady actions become easier when the people around you are trying too."],
] as const;

export default function OnboardingScreen() {
  const [index, setIndex] = useState(0);
  const slide = slides[index];
  return <AppScreen><View className="flex-1 justify-between gap-10 pt-8"><View className="gap-8"><Text className="text-sm font-bold tracking-[3px] text-primary">WIRD / {slide[0]}</Text><View className="h-56 items-center justify-center rounded-[40px] bg-primary"><Text className="text-8xl font-bold text-background">{index + 1}</Text></View><View className="gap-3"><Text className="text-4xl font-bold leading-tight text-foreground">{slide[1]}</Text><Text className="text-base leading-7 text-muted">{slide[2]}</Text></View></View><View className="gap-4"><View className="flex-row gap-2">{slides.map((_, dot) => <View key={dot} className={`h-2 flex-1 rounded-full ${dot === index ? "bg-primary" : "bg-border"}`} />)}</View>{index < slides.length - 1 ? <PrimaryButton title="Continue" onPress={() => setIndex((value) => value + 1)} /> : <Link href="/(auth)/register" className="rounded-2xl bg-primary p-4 text-center font-bold text-background">Get started</Link>}<Link href="/(auth)/welcome" className="p-2 text-center text-sm font-bold text-muted">Skip for now</Link></View></View></AppScreen>;
}
