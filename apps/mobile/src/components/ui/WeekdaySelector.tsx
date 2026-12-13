import { Pressable, StyleSheet, Text, View } from "react-native"

import { THEME_COLORS } from "@/const/design-theme"

/**
 * 月曜始まり（ISO の曜日番号の順）
 */
const WEEKDAYS = [
  { label: "月", value: 1 },
  { label: "火", value: 2 },
  { label: "水", value: 3 },
  { label: "木", value: 4 },
  { label: "金", value: 5 },
  { label: "土", value: 6 },
  { label: "日", value: 7 },
] as const

const WEEKDAY_BUTTON_SIZE = 38

/**
 * 押せる範囲を 44pt にする（見た目の丸より広い）
 */
const WEEKDAY_HIT_SLOP = (44 - WEEKDAY_BUTTON_SIZE) / 2

/**
 * 曜日を月〜日のボタンで表示し、選んでいる曜日を明るくする。押しても選択は変えず、その ISO の曜日番号で onToggle を呼ぶ
 */
export function WeekdaySelector({ weekdays, onToggle }: { weekdays: number[], onToggle: (isoWeekday: number) => void }) {
  return (
    <View style={styles.weekdays}>
      {WEEKDAYS.map(day => {
        const isActive = weekdays.includes(day.value)
        return (
          <Pressable
            key={day.value}
            accessibilityLabel={`${day.label}曜日`}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            hitSlop={WEEKDAY_HIT_SLOP}
            style={[styles.weekday, isActive && styles.weekdayActive]}
            onPress={() => onToggle(day.value)}
          >
            <Text style={[styles.weekdayText, isActive && styles.weekdayTextActive]}>{day.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  weekday: {
    alignItems: "center",
    borderColor: THEME_COLORS.lineStrong,
    borderRadius: 20,
    borderWidth: 1,
    height: WEEKDAY_BUTTON_SIZE,
    justifyContent: "center",
    width: WEEKDAY_BUTTON_SIZE,
  },
  weekdayActive: {
    backgroundColor: THEME_COLORS.amber,
    borderColor: THEME_COLORS.amber,
  },
  weekdayText: {
    color: THEME_COLORS.fgMuted,
    fontSize: 14,
  },
  weekdayTextActive: {
    color: THEME_COLORS.amberInk,
  },
  weekdays: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
})
