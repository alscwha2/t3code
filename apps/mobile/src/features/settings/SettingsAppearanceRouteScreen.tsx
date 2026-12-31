import { useAtomValue } from "@effect/atom-react";
import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { weekdayShortLabel } from "@t3tools/client-runtime/weekday-label";
import { DEFAULT_USAGE_WORKING_HOURS } from "@t3tools/contracts/settings";
import {
  saveMobilePreferences,
  usageLimitsShowUsedAtom,
  usageWorkingHoursAtom,
} from "../../state/preferences";
import { useAtomCommand } from "../../state/use-atom-command";
import { SettingsSwitchRow } from "./components/SettingsSwitchRow";
import { useGT, useLocale, useMessages } from "gt-react-native";
import { useState } from "react";
import { Platform, View } from "react-native";
import { AndroidNavigationAppearanceSection } from "./appearance/sections/AndroidNavigationAppearanceSection";
import { ScreenScrollView as ScrollView } from "../../components/ui/ScreenScrollView";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SettingsRow } from "./components/SettingsRow";
import { SettingsSelectRow } from "./components/SettingsSelectRow";
import { SettingsScreen } from "./components/SettingsScreen";
import { SettingsSection } from "./components/SettingsSection";
import {
  DAYS,
  formatTime,
  repeatLabel,
  timePickerValue,
} from "./SettingsScheduledTasksRouteScreen";
import { CodeAppearanceSection } from "./appearance/sections/CodeAppearanceSection";
import { TerminalAppearanceSection } from "./appearance/sections/TerminalAppearanceSection";
import { TextAppearanceSection } from "./appearance/sections/TextAppearanceSection";
import { ThemeAppearanceSection } from "./appearance/sections/ThemeAppearanceSection";
import { ToolCallsAppearanceSection } from "./appearance/sections/ToolCallsAppearanceSection";

export function SettingsAppearanceRouteScreen() {
  const gt = useGT();
  const insets = useSafeAreaInsets();
  const showUsed = useAtomValue(usageLimitsShowUsedAtom);
  const savePreferences = useAtomCommand(saveMobilePreferences);

  return (
    <SettingsScreen title={gt`Appearance`}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        className="flex-1"
        contentContainerClassName="gap-6 px-5 pt-4"
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, 18) + 18,
        }}
      >
        <ThemeAppearanceSection />
        {Platform.OS === "android" ? <AndroidNavigationAppearanceSection /> : null}
        <TextAppearanceSection />
        <TerminalAppearanceSection />
        <CodeAppearanceSection />
        <ToolCallsAppearanceSection />
        <SettingsSection>
          <SettingsSwitchRow
            label={gt`Show usage consumed`}
            subtitle={gt`Fill usage limit bars from 0% to 100% used instead of draining the remaining allowance.`}
            disabled={showUsed === null}
            value={showUsed === true}
            onValueChange={(value) => void savePreferences({ usageLimitsShowUsed: value })}
          />
          <WorkingHoursRows disabled={showUsed === null} />
          <SettingsRow icon="text.alignleft" label={gt`Thread rows`} target="SettingsThreadRows" />
        </SettingsSection>
      </ScrollView>
    </SettingsScreen>
  );
}

function WorkingHoursRows({ disabled }: { readonly disabled: boolean }) {
  const gt = useGT();
  const m = useMessages();
  const locale = useLocale();
  const hours = useAtomValue(usageWorkingHoursAtom);
  const savePreferences = useAtomCommand(saveMobilePreferences);
  const [picker, setPicker] = useState<"start" | "end" | null>(null);
  return (
    <>
      <SettingsSwitchRow
        label={gt`Working hours`}
        subtitle={gt`Measure weekly and monthly limit pace over the hours you work, in this device's time zone.`}
        disabled={disabled}
        value={hours !== null}
        onValueChange={(value) =>
          void savePreferences({ usageWorkingHours: value ? DEFAULT_USAGE_WORKING_HOURS : null })
        }
      />
      {hours ? (
        <>
          <SettingsSelectRow
            label={gt`Working days`}
            value={repeatLabel(hours.weekdays, m, locale)}
            actions={DAYS.map(({ index }) => ({
              id: String(index),
              title: weekdayShortLabel(index, locale),
              attributes: { keepsMenuPresented: true },
              state: hours.weekdays.includes(index) ? ("on" as const) : undefined,
            }))}
            onSelect={(id) => {
              const day = Number(id);
              const weekdays = hours.weekdays.includes(day)
                ? hours.weekdays.filter((entry) => entry !== day)
                : [...hours.weekdays, day];
              if (weekdays.length > 0) {
                void savePreferences({ usageWorkingHours: { ...hours, weekdays } });
              }
            }}
          />
          {(["start", "end"] as const).map((edge) => (
            <View key={edge}>
              <SettingsRow
                icon="clock"
                label={
                  edge === "start"
                    ? gt({ context: "when the working day starts" })`Start`
                    : gt({ context: "when the working day ends" })`End`
                }
                value={formatTime(hours[edge])}
                onPress={() => setPicker(picker === edge ? null : edge)}
              />
              {picker === edge ? (
                <DateTimePicker
                  value={timePickerValue(hours[edge])}
                  mode="time"
                  display={Platform.OS === "ios" ? "spinner" : "default"}
                  onDismiss={() => setPicker(null)}
                  onValueChange={(_, selected) => {
                    if (Platform.OS === "android") setPicker(null);
                    const time = `${String(selected.getHours()).padStart(2, "0")}:${String(selected.getMinutes()).padStart(2, "0")}`;
                    void savePreferences({ usageWorkingHours: { ...hours, [edge]: time } });
                  }}
                />
              ) : null}
            </View>
          ))}
        </>
      ) : null}
    </>
  );
}
