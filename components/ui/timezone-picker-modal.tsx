import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { FlatList, Modal, Pressable, Text, View } from "react-native";

import { SearchField, SecondaryButton } from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { listTimezones } from "@/lib/format";
import { useLocalization } from "@/lib/localization-provider";

const ALL_TIMEZONES = listTimezones();

export function TimezonePickerModal({
  visible,
  selectedTimezone,
  onSelect,
  onClose,
}: {
  visible: boolean;
  selectedTimezone: string;
  onSelect: (timezone: string) => void;
  onClose: () => void;
}) {
  const colors = useColors();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_TIMEZONES;
    return ALL_TIMEZONES.filter((tz) => tz.toLowerCase().includes(q));
  }, [query]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View
        style={{ direction: isRTL ? "rtl" : "ltr" }}
        className="flex-1 justify-end bg-black/45"
      >
        <View
          style={{ maxHeight: "80%" }}
          className="gap-4 rounded-t-[32px] border-t border-border bg-background p-6 pb-8"
        >
          <View className="flex-row items-center justify-between gap-3">
            <Text className="text-xl font-bold text-foreground">
              {isAr ? "اختر المنطقة الزمنية" : "Choose timezone"}
            </Text>
            <SecondaryButton
              title={isAr ? "إغلاق" : "Close"}
              compact
              onPress={() => {
                setQuery("");
                onClose();
              }}
            />
          </View>

          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder={
              isAr ? "ابحث مثل: Riyadh أو Cairo" : "Search e.g. Riyadh or UTC"
            }
          />

          <FlatList
            data={filtered}
            keyExtractor={(item) => item}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const isSelected = item === selectedTimezone;
              return (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    onSelect(item);
                    setQuery("");
                    onClose();
                  }}
                  style={({ pressed }) => [
                    {
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingVertical: 14,
                      paddingHorizontal: 14,
                      borderRadius: 16,
                      backgroundColor: isSelected
                        ? `${colors.primary}14`
                        : pressed
                          ? colors.surfaceMuted
                          : "transparent",
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: isSelected ? colors.primary : colors.foreground,
                    }}
                    className="text-sm font-semibold"
                  >
                    {item}
                  </Text>
                  {isSelected ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color={colors.primary}
                    />
                  ) : null}
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <Text className="py-8 text-center text-sm text-muted">
                {isAr
                  ? "لا توجد مناطق زمنية مطابقة."
                  : "No matching timezones found."}
              </Text>
            }
          />
        </View>
      </View>
    </Modal>
  );
}
