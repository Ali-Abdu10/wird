import { ScrollView, View } from "react-native";

import { useLocalization } from "@/lib/localization-provider";
import { ScreenContainer } from "@/components/screen-container";

export function AppScreen({ children, scroll = true }: { children: React.ReactNode; scroll?: boolean }) {
  const { isRTL } = useLocalization();
  const content = <View style={{ direction: isRTL ? "rtl" : "ltr" }} className="flex-1 px-5 pt-6">{children}</View>;
  return <ScreenContainer className="bg-background">{scroll ? <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 34 }} showsVerticalScrollIndicator={false}>{content}</ScrollView> : content}</ScreenContainer>;
}
