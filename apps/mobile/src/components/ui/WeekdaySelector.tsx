import { Pressable, StyleSheet, Text, View } from "react-native"

import { MIN_TOUCH_SIZE, THEME_COLORS } from "@/const/design-theme"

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

const WEEKDAY_CIRCLE_SIZE = 38

/**
 * 曜日を月〜日のボタンで表示し、選んでいる曜日を明るくする。押しても選択は変えず、その ISO の曜日番号で onToggle を呼ぶ。
 * 押せる範囲は 1 マス（幅は 7 等分、高さ MIN_TOUCH_SIZE）で、見た目の丸より広い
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
            style={styles.weekday}
            onPress={() => onToggle(day.value)}
          >
            <View style={[styles.weekdayCircle, isActive && styles.weekdayCircleActive]}>
              <Text style={[styles.weekdayText, isActive && styles.weekdayTextActive]}>{day.label}</Text>
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  weekday: {
    alignItems: "center",
    flex: 1,
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
  },
  weekdayCircle: {
    alignItems: "center",
    borderColor: THEME_COLORS.lineStrong,
    borderRadius: 20,
    borderWidth: 1,
    height: WEEKDAY_CIRCLE_SIZE,
    justifyContent: "center",
    width: WEEKDAY_CIRCLE_SIZE,
  },
  weekdayCircleActive: {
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
    /**
     * マスを左右に広げ、端の丸を本文の端にそろえる
     */
    marginHorizontal: -(MIN_TOUCH_SIZE - WEEKDAY_CIRCLE_SIZE) / 2,
    marginTop: 5,
  },
})
