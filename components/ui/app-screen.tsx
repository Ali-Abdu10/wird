import { ScrollView, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { layout } from "@/design-system/tokens/spacing";
import { useLocalization } from "@/lib/localization-provider";

export function AppScreen({ children, scroll = true }: { children: React.ReactNode; scroll?: boolean }) {
  const { isRTL } = useLocalization();
  const content = (
    <View
      style={{
        direction: isRTL ? "rtl" : "ltr",
        width: "100%",
        maxWidth: layout.contentMaxWidth,
        alignSelf: "center",
        paddingHorizontal: layout.screenHorizontal,
        paddingTop: layout.screenTop,
        paddingBottom: 12,
        flexGrow: 1,
      }}
    >
      {children}
    </View>
  );
  return (
    <ScreenContainer className="bg-background">
      {scroll ? (
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 34, alignItems: "stretch" }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {content}
        </ScrollView>
      ) : content}
    </ScreenContainer>
  );
}
