import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker"
import { useState } from "react"
import { Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native"

import { MIN_TOUCH_SIZE, THEME_COLORS } from "@/const/design-theme"

/**
 * 「日付を消す」と、日付の選択の「キャンセル」「完了」の文字の行の高さ
 */
const CLEAR_LINE_HEIGHT = 20
const SHEET_ACTION_LINE_HEIGHT = 20

/**
 * `YYYY-MM-DD` を、端末のタイムゾーンでその日の 0 時の Date にする
 */
const convertDateStringToLocalDate = (value: string): Date => {
  const [year, month, day] = value.split("-").map(Number)
  /**
   * 日付の選択は端末のローカル時刻で日付を扱うので、端末のタイムゾーンで作る
   */
  return new Date(year, month - 1, day)
}

/**
 * Date を、端末のタイムゾーンでの日付の `YYYY-MM-DD` にする
 */
const convertLocalDateToDateString = (value: Date): string =>
  `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`

/**
 * 目標日の入力欄を表示する。押すと日付の選択を出し（iOS はモーダルの中のカレンダー、Android は標準のダイアログ）、選んだ日付で onChange を呼ぶ。
 * 目標日は空欄にできるので、日付が入っているときは横に「日付を消す」を置く。value は `YYYY-MM-DD`（空欄は ""）
 */
export function TargetDateField({ value, onChange }: { value: string, onChange: (value: string) => void }) {
  const [isIosPickerVisible, setIsIosPickerVisible] = useState(false)
  /**
   * iOS のモーダルで選んでいる途中の日付（「完了」で確定する）
   */
  const [draftDate, setDraftDate] = useState(() => new Date())

  /**
   * 日付の選択を、入力済みの日付（空欄なら今日）で開く。Android は標準のダイアログで選んだ日付を onChange に渡し、iOS はモーダルを出す
   */
  const openPicker = () => {
    const initialDate = value ? convertDateStringToLocalDate(value) : new Date()
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        mode: "date",
        onChange: (event, date) => {
          if (event.type === "set" && date) onChange(convertLocalDateToDateString(date))
        },
        value: initialDate,
      })
      return
    }
    setDraftDate(initialDate)
    setIsIosPickerVisible(true)
  }

  /**
   * iOS のモーダルで選んでいる日付を onChange に渡し、モーダルを閉じる
   */
  const confirmIosPicker = () => {
    onChange(convertLocalDateToDateString(draftDate))
    setIsIosPickerVisible(false)
  }

  return (
    <View style={styles.row}>
      {Platform.OS === "web" ? (
        /**
         * datetimepicker には web の実装が無い（何も表示しない）。開発時にブラウザで確かめるときだけ使う経路なので、
         * web では `YYYY-MM-DD` を手で入力する欄で代用する（形式は保存時の updateUserGoalRequestSchema で検証する）
         */
        <TextInput
          accessibilityLabel="目標日"
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={THEME_COLORS.fgFaint}
          style={[styles.input, styles.inputText]}
          value={value}
          onChangeText={onChange}
        />
      ) : (
        <Pressable accessibilityLabel="目標日" accessibilityRole="button" style={styles.input} onPress={openPicker}>
          <Text style={value ? styles.inputText : styles.placeholder}>{value ? value.replaceAll("-", "/") : "日付を選ぶ"}</Text>
        </Pressable>
      )}
      {value !== "" && (
        <Pressable accessibilityRole="button" style={styles.clearTouchArea} onPress={() => onChange("")}>
          <Text style={styles.clearText}>日付を消す</Text>
        </Pressable>
      )}

      {Platform.OS === "ios" && (
        <Modal animationType="slide" transparent visible={isIosPickerVisible} onRequestClose={() => setIsIosPickerVisible(false)}>
          <View style={styles.backdrop}>
            <View accessibilityViewIsModal style={styles.sheet}>
              <View style={styles.sheetHeader}>
                <Pressable accessibilityRole="button" style={styles.sheetActionTouchArea} onPress={() => setIsIosPickerVisible(false)}>
                  <Text style={styles.sheetCancel}>キャンセル</Text>
                </Pressable>
                <Text accessibilityRole="header" style={styles.sheetTitle}>目標日</Text>
                <Pressable accessibilityRole="button" style={[styles.sheetActionTouchArea, styles.sheetDoneTouchArea]} onPress={confirmIosPicker}>
                  <Text style={styles.sheetDone}>完了</Text>
                </Pressable>
              </View>
              <DateTimePicker
                accentColor={THEME_COLORS.amber}
                display="inline"
                locale="ja-JP"
                mode="date"
                themeVariant="dark"
                value={draftDate}
                onChange={(_event, date) => {
                  if (date) setDraftDate(date)
                }}
              />
            </View>
          </View>
        </Modal>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    flex: 1,
    justifyContent: "flex-end",
  },
  clearText: {
    color: THEME_COLORS.fgMuted,
    fontSize: 13,
    lineHeight: CLEAR_LINE_HEIGHT,
  },
  /**
   * 並びの中では文字の高さだけを占め、押せる範囲のはみ出した分は上下に重ねる
   */
  clearTouchArea: {
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
    marginVertical: -(MIN_TOUCH_SIZE - CLEAR_LINE_HEIGHT) / 2,
  },
  input: {
    backgroundColor: THEME_COLORS.canvas,
    borderColor: THEME_COLORS.lineStrong,
    borderRadius: 10,
    borderWidth: 1,
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputText: {
    color: THEME_COLORS.fg,
    fontSize: 15,
  },
  placeholder: {
    color: THEME_COLORS.fgFaint,
    fontSize: 15,
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    marginTop: 6,
  },
  sheet: {
    backgroundColor: THEME_COLORS.raised,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 32,
    paddingHorizontal: 12,
  },
  /**
   * 並びの中では文字の高さだけを占め、押せる範囲のはみ出した分は上下に重ねる
   */
  sheetActionTouchArea: {
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
    marginVertical: -(MIN_TOUCH_SIZE - SHEET_ACTION_LINE_HEIGHT) / 2,
  },
  sheetCancel: {
    color: THEME_COLORS.fgMuted,
    fontSize: 15,
    lineHeight: SHEET_ACTION_LINE_HEIGHT,
  },
  sheetDone: {
    color: THEME_COLORS.amber,
    fontSize: 15,
    fontWeight: "600",
    lineHeight: SHEET_ACTION_LINE_HEIGHT,
  },
  /**
   * 「完了」は 2 文字で幅が足りないので、押せる範囲を左へ広げる
   */
  sheetDoneTouchArea: {
    alignItems: "flex-end",
    minWidth: MIN_TOUCH_SIZE,
  },
  sheetHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    paddingVertical: 14,
  },
  sheetTitle: {
    color: THEME_COLORS.fg,
    fontSize: 15,
    fontWeight: "600",
  },
})
