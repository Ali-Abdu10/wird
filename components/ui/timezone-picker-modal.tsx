import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { FlatList } from "react-native";

import { useColors } from "@/hooks/use-colors";
import { listTimezones } from "@/lib/format";
import { useLocalization } from "@/lib/localization-provider";
import { Divider } from "./divider";
import { EmptyState } from "./empty-state";
import { SearchInput } from "./input";
import { ListItem } from "./list-item";
import { AppModal } from "./modal-dialog";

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
  const { language } = useLocalization();
  const isAr = language === "ar";
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_TIMEZONES;
    return ALL_TIMEZONES.filter((tz) => tz.toLowerCase().includes(q));
  }, [query]);

  const handleClose = () => {
    setQuery("");
    onClose();
  };

  return (
    <AppModal
      visible={visible}
      onClose={handleClose}
      presentation="sheet"
      title={isAr ? "اختر المنطقة الزمنية" : "Choose timezone"}
      maxHeight="82%"
    >
      <SearchInput
        value={query}
        onChangeText={setQuery}
        placeholder={isAr ? "ابحث مثل: Riyadh أو Cairo" : "Search e.g. Riyadh or UTC"}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => item}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <Divider />}
        renderItem={({ item }) => {
          const isSelected = item === selectedTimezone;
          return (
            <ListItem
              title={item}
              selected={isSelected}
              onPress={() => {
                onSelect(item);
                handleClose();
              }}
              trailing={
                isSelected ? (
                  <Ionicons name="checkmark-circle" size={20} color={colors.primaryText} />
                ) : null
              }
            />
          );
        }}
        ListEmptyComponent={
          <EmptyState
            bordered={false}
            icon="globe-outline"
            title={isAr ? "لا توجد نتائج" : "No matches"}
            description={
              isAr ? "لا توجد مناطق زمنية مطابقة." : "No matching timezones found."
            }
          />
        }
      />
    </AppModal>
  );
}
