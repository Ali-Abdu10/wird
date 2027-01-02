import { useEffect, useState } from "react";
import { Text } from "react-native";

import { Card, FeedbackBanner, PrimaryButton, SecondaryButton, SectionHeader, TextInputField } from "@/components/ui";
import { formatReminderTime, parseReminderTime } from "@/features/reminders/calendar";
import { REMINDER_SLOTS, SLOT_CONFIG, type ReminderSlot } from "@/features/reminders/slots";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { clearReminder, getSavedReminder, openGoogleCalendar, reminderMode, setReminder } from "@/lib/reminders";
import { spacing, typography } from "@/theme";

export function ReminderCard() {
  return (
    <>
      {REMINDER_SLOTS.map((slot) => (
        <ReminderSlotCard key={slot} slot={slot} />
      ))}
    </>
  );
}

function ReminderSlotCard({ slot }: { slot: ReminderSlot }) {
  const config = SLOT_CONFIG[slot];
  const { language, isRTL } = useLocalization();
  const colors = useColors();
  const isAr = language === "ar";
  const isCalendar = reminderMode === "calendar";
  const [value, setValue] = useState(formatReminderTime(config.defaultTime));
  const [saved, setSaved] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; tone: "success" | "error" } | null>(null);

  useEffect(() => {
    let active = true;
    void getSavedReminder(slot)
      .then((time) => {
        if (!active || !time) return;
        setValue(formatReminderTime(time));
        setSaved(formatReminderTime(time));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [slot]);

  const title = isAr ? config.title.ar : config.title.en;

  const readTime = () => {
    const time = parseReminderTime(value);
    if (!time) {
      setMessage({
        tone: "error",
        text: isAr ? "اكتب الوقت بصيغة 24 ساعة، مثل 05:30." : "Enter a 24-hour time, such as 05:30.",
      });
    }
    return time;
  };

  const save = async () => {
    const time = readTime();
    if (!time) return;
    const { error } = await setReminder(slot, time, title);
    if (error) {
      setMessage({
        tone: "error",
        text:
          error === "permission"
            ? isAr
              ? "فعّل إذن الإشعارات من إعدادات جهازك."
              : "Allow notifications in your device settings."
            : isAr
              ? "تعذّر ضبط التذكير."
              : "Could not set the reminder.",
      });
      return;
    }
    setSaved(formatReminderTime(time));
    setMessage({
      tone: "success",
      text: isCalendar
        ? isAr
          ? "تم تنزيل ملف التقويم. افتحه وأضف الحدث ليبدأ التذكير."
          : "Calendar file downloaded. Open it and add the event to start the reminder."
        : isAr
          ? "تم ضبط التذكير اليومي."
          : "Daily reminder set.",
    });
  };

  const turnOff = async () => {
    await clearReminder(slot);
    setSaved(null);
    setMessage(null);
  };

  return (
    <Card style={{ gap: spacing.md }}>
      <SectionHeader title={isAr ? config.label.ar : config.label.en} />
      <Text
        style={[
          typography.caption,
          { color: colors.textSecondary, textAlign: isRTL ? "right" : "left", writingDirection: isRTL ? "rtl" : "ltr" },
        ]}
      >
        {isCalendar
          ? isAr
            ? "يُضاف التذكير إلى تقويم جهازك. لتغييره أو إيقافه احذف الحدث القديم من التقويم."
            : "The reminder is added to your calendar. To change or stop it, delete the old event there."
          : saved
            ? isAr
              ? `التذكير مفعّل الساعة ${saved}.`
              : `Reminder is on at ${saved}.`
            : isAr
              ? "اختر وقت تذكيرك اليومي."
              : "Choose when to be reminded each day."}
      </Text>
      <TextInputField
        label={isAr ? "الوقت (24 ساعة)" : "Time (24-hour)"}
        value={value}
        onChangeText={setValue}
        keyboardType="numbers-and-punctuation"
        maxLength={5}
      />
      {message ? <FeedbackBanner message={message.text} tone={message.tone} /> : null}
      <PrimaryButton
        title={
          isCalendar
            ? isAr ? "أضف إلى التقويم" : "Add to calendar"
            : isAr ? "تفعيل التذكير" : "Turn on reminder"
        }
        icon="alarm-outline"
        onPress={() => void save()}
      />
      {isCalendar ? (
        <SecondaryButton
          title={isAr ? "أضف إلى تقويم Google" : "Add to Google Calendar"}
          onPress={() => {
            const time = readTime();
            if (time) void openGoogleCalendar(time, title);
          }}
        />
      ) : saved ? (
        <SecondaryButton title={isAr ? "إيقاف التذكير" : "Turn off reminder"} onPress={() => void turnOff()} />
      ) : null}
    </Card>
  );
}
