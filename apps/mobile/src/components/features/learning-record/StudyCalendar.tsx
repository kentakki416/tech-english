import { Ionicons } from "@expo/vector-icons"
import { useEffect, useMemo, useRef, useState } from "react"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"

import type { GetUserCalendarResponse, LearningRecordAttemptResponse } from "@repo/api-schema"

import { appStyles } from "@/components/ui/app-styles"
import { Segment } from "@/components/ui/Segment"
import { HEAT_COLORS, MIN_TOUCH_SIZE, THEME_COLORS, THEME_FONTS } from "@/const/design-theme"
import { learningRecordApi } from "@/features/learning-record/learning-record.api"
import { formatDayLabel, formatSeconds, formatStudyDaySummary } from "@/libs/format"

type CalendarDay = GetUserCalendarResponse["days"][number]

type CalendarView = "month" | "year"

type FetchedMonth = CalendarDay[] | "error"

/**
 * 選んだ日の挑戦（取得に失敗したら attempts は null）
 */
type DayAttempts = { attempts: LearningRecordAttemptResponse[] | null, date: string }

type GrammarDetailRow = { title: string, value: string }

const WEEKDAY_LABELS = ["月", "火", "水", "木", "金", "土", "日"]

const VIEW_OPTIONS: { key: CalendarView, label: string }[] = [
  { key: "year", label: "1 年" },
  { key: "month", label: "今月" },
]

const LOAD_FAILED_MESSAGE = "読み込めませんでした。"

const CELL = 11
const GAP = 3

/**
 * 前の月・次の月のボタンが並びの中で占める大きさ
 */
const MONTH_NAV_SIZE = 28

/**
 * 「今月」の 1 列の幅。7 列の幅の合計が丸めで欄の幅を超えると 7 列目が次の行に回るので、100 / 7 % より少し狭くする
 */
const MONTH_COLUMN_WIDTH = "14.28%"

/**
 * 「今月」の日のマスの、押せる範囲の縁から見た目のマスの縁までの幅
 */
const MONTH_CELL_INSET = 1

/**
 * `YYYY-MM-DD` の曜日を、月曜を 0、日曜を 6 にした番号で返す
 */
const getMondayBasedWeekday = (date: string): number => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7

/**
 * `YYYY-MM` の月の日数（28〜31）を返す
 */
const countDaysInMonth = (month: string): number => {
  const [year, monthNumber] = month.split("-").map(Number)
  return new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
}

/**
 * `YYYY-MM` から offset か月ずらした月を `YYYY-MM` で返す。負の offset は前の月で、年をまたいでもよい
 */
const shiftMonth = (month: string, offset: number): string => {
  const [year, monthNumber] = month.split("-").map(Number)
  const shiftedMonthStart = new Date(Date.UTC(year, monthNumber - 1 + offset, 1))
  return `${shiftedMonthStart.getUTCFullYear()}-${String(shiftedMonthStart.getUTCMonth() + 1).padStart(2, "0")}`
}

/**
 * `YYYY-MM` とその月の日から `YYYY-MM-DD` を作る
 */
const buildMonthDate = (month: string, day: number): string => `${month}-${String(day).padStart(2, "0")}`

/**
 * 学習量の段階（level）のマスの色を返す。HEAT_COLORS に無い段階は学習していない日の色にする
 */
const getHeatColor = (level: number): string => HEAT_COLORS[level] ?? HEAT_COLORS[0]

/**
 * カレンダーのマスの読み上げのラベル（`10月10日（土） 読解 1 問、単語 12 枚、文法 2 節、7 分`）を作る。学習していない日は日付だけを返す
 */
const buildDayCellLabel = (date: string, day: CalendarDay | undefined): string => {
  const summary = day ? formatStudyDaySummary(day) : ""
  return summary === "" ? formatDayLabel(date) : `${formatDayLabel(date)} ${summary}`
}

/**
 * 日の明細に出す文法の行（節の数・章末テストの回数）を、0 の項目を除いて返す
 */
const listGrammarDetailRows = (day: CalendarDay): GrammarDetailRow[] => [
  day.grammar_section_count > 0 ? { title: "文法", value: `${day.grammar_section_count} 節` } : null,
  day.grammar_test_count > 0 ? { title: "章末テスト", value: `${day.grammar_test_count} 回` } : null,
].filter((row): row is GrammarDetailRow => row !== null)

/**
 * 学習カレンダー。年表示（草）と月表示を切り替え、日付を選ぶとその日の挑戦と単語帳の枚数・文法の節と章末テストの数を出す（年表示と月表示のマスの作り方は web と同じ）。
 * 年表示のデータは親（マイページ）が取得したものを受け取り、それより前の月と選んだ日の挑戦はここで取得する。
 * 挑戦の行を押すとその挑戦の ID で onPressAttempt を、単語帳の行を押すと onPressVocabulary を呼ぶ
 */
export function StudyCalendar({
  calendar,
  onPressAttempt,
  onPressVocabulary,
}: {
  calendar: GetUserCalendarResponse
  onPressAttempt: (id: number) => void
  onPressVocabulary: () => void
}) {
  const { today } = calendar
  const currentMonth = today.slice(0, 7)
  const scrollRef = useRef<ScrollView>(null)
  const [view, setView] = useState<CalendarView>("year")
  const [month, setMonth] = useState(currentMonth)
  const [fetchedMonths, setFetchedMonths] = useState<Record<string, FetchedMonth>>({})
  const [selectedDate, setSelectedDate] = useState(today)
  const [dayAttempts, setDayAttempts] = useState<DayAttempts | null>(null)
  /**
   * 今選んでいる日付。取得が終わった時点で選択が変わっていたら（素早く切り替えた）結果を捨てるために使う
   */
  const selectedDateRef = useRef(today)
  const pendingMonthsRef = useRef(new Set<string>())
  /**
   * 前回の描画のときの今日。タブの画面はアンマウントされず state が最初のマウントの値のまま残るので、日付をまたいだかを比べるのに使う
   */
  const previousTodayRef = useRef(today)

  /**
   * 日付をまたいで取り直したとき（calendar.today が変わる）、前の今日を選んだままなら新しい今日を選び、
   * 前の今月を表示したままなら今月を表示する。ユーザーが選び直した日・移動した月はそのままにする
   */
  useEffect(() => {
    const previousToday = previousTodayRef.current
    if (previousToday === today) return
    previousTodayRef.current = today
    if (selectedDateRef.current === previousToday) {
      selectedDateRef.current = today
      setSelectedDate(today)
    }
    setMonth(current => current === previousToday.slice(0, 7) ? today.slice(0, 7) : current)
  }, [today])

  /**
   * from の曜日の数だけ空のマスで前を埋め、7 日ずつの列（月曜始まり）にする
   */
  const weeks = useMemo(() => {
    const cells: (CalendarDay | null)[] = [
      ...Array.from({ length: getMondayBasedWeekday(calendar.from) }, () => null),
      ...calendar.days,
    ]
    const result: (CalendarDay | null)[][] = []
    for (let index = 0; index < cells.length; index += 7) result.push(cells.slice(index, index + 7))
    return result
  }, [calendar])

  const dayByDate = useMemo(() => {
    const result = new Map<string, CalendarDay>()
    for (const days of Object.values(fetchedMonths)) {
      if (days !== "error") for (const day of days) result.set(day.date, day)
    }
    for (const day of calendar.days) result.set(day.date, day)
    return result
  }, [calendar, fetchedMonths])

  /**
   * targetMonth（`YYYY-MM`）が、年表示のデータ（calendar.from 以降）に入っているか
   */
  const isMonthInYearData = (targetMonth: string): boolean => `${targetMonth}-01` >= calendar.from
  const monthState: "error" | "loaded" | "loading" = isMonthInYearData(month)
    ? "loaded"
    : fetchedMonths[month] === undefined ? "loading" : fetchedMonths[month] === "error" ? "error" : "loaded"

  /**
   * targetMonth の月のカレンダーを取得して fetchedMonths に入れる。失敗したら "error" を入れ、同じ月を取得している間は何もしない
   */
  const loadMonth = async (targetMonth: string) => {
    if (pendingMonthsRef.current.has(targetMonth)) return
    pendingMonthsRef.current.add(targetMonth)
    try {
      const monthCalendar = await learningRecordApi.getCalendar({ from: buildMonthDate(targetMonth, 1), to: buildMonthDate(targetMonth, countDaysInMonth(targetMonth)) })
      setFetchedMonths(current => ({ ...current, [targetMonth]: monthCalendar.days }))
    } catch (error) {
      console.warn("Failed to fetch calendar month:", error)
      setFetchedMonths(current => ({ ...current, [targetMonth]: "error" }))
    } finally {
      pendingMonthsRef.current.delete(targetMonth)
    }
  }

  /**
   * 月表示で targetMonth の月を出す。年表示のデータより前の月は、まだ取得していない月と取得に失敗した月だけ取得する
   */
  const showMonth = (targetMonth: string) => {
    setMonth(targetMonth)
    if (!isMonthInYearData(targetMonth) && (fetchedMonths[targetMonth] === undefined || fetchedMonths[targetMonth] === "error")) {
      void loadMonth(targetMonth)
    }
  }

  /**
   * 年表示と月表示を切り替える。月表示にするときは今月を出す
   */
  const changeView = (nextView: CalendarView) => {
    setView(nextView)
    if (nextView === "month") showMonth(currentMonth)
  }

  /**
   * 挑戦を出す日を date にする。取得の結果を捨てるかの判定に使う selectedDateRef にもすぐ入れる
   */
  const selectDate = (date: string) => {
    selectedDateRef.current = date
    setSelectedDate(date)
  }

  const selectedDay = dayByDate.get(selectedDate)
  /**
   * カレンダーで挑戦が無いと分かっている日（学習していない日・単語帳や文法だけの日）は取得しない
   */
  const isKnownNoAttemptDay = selectedDay?.attempt_count === 0

  /**
   * 選んだ日の挑戦を取得する。マイページが取り直したとき（calendar が変わる）も取り直す（解いて戻ったときの今日の分）
   */
  useEffect(() => {
    if (isKnownNoAttemptDay) return
    const date = selectedDate
    /**
     * date の挑戦を取得して dayAttempts に入れる（失敗したら attempts を null にする）。取得の間に別の日を選んでいたら捨てる
     */
    const fetchDayAttempts = async () => {
      try {
        const attemptsPage = await learningRecordApi.getAttempts({ date })
        if (selectedDateRef.current === date) setDayAttempts({ attempts: attemptsPage.attempts, date })
      } catch (error) {
        console.warn("Failed to fetch attempts of the day:", error)
        if (selectedDateRef.current === date) setDayAttempts({ attempts: null, date })
      }
    }
    void fetchDayAttempts()
  }, [calendar, isKnownNoAttemptDay, selectedDate])

  const monthLeadingBlanks = getMondayBasedWeekday(buildMonthDate(month, 1))
  const monthLabel = month.slice(0, 4) === currentMonth.slice(0, 4)
    ? `${Number(month.slice(5, 7))}月`
    : `${month.slice(0, 4)}年${Number(month.slice(5, 7))}月`
  const isLatestMonth = month >= currentMonth
  const selectedAttempts = isKnownNoAttemptDay ? [] : dayAttempts?.date === selectedDate ? dayAttempts.attempts : undefined
  const selectedSummary = selectedDay ? formatStudyDaySummary(selectedDay) : ""
  const selectedCardCount = selectedDay?.card_count ?? 0
  const selectedGrammarRows = selectedDay ? listGrammarDetailRows(selectedDay) : []

  return (
    <View>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={appStyles.sectionTitle}>学習カレンダー</Text>
        <Segment options={VIEW_OPTIONS} value={view} onChange={changeView} />
      </View>

      {view === "year" ? (
        <View style={styles.yearRow}>
          {/**
            * 曜日の列は横スクロールの外に置いて動かさない
            */}
          <View style={styles.weekdayColumn}>
            {WEEKDAY_LABELS.map((label, index) => (
              <Text key={label} style={styles.weekdayLabel}>{index % 2 === 0 ? label : ""}</Text>
            ))}
          </View>
          <ScrollView
            ref={scrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
          >
            <View style={styles.weeks}>
              {weeks.map((week, weekIndex) => (
                <View key={weekIndex} style={styles.week}>
                  {/**
                    * 1 年の日のマスは MIN_TOUCH_SIZE にしない。同じ日は「今月」の表示のマスと前の月・次の月で選べるため
                    */}
                  {week.map((day, dayIndex) => day === null ? (
                    <View key={`blank-${dayIndex}`} style={styles.cell} />
                  ) : (
                    <Pressable
                      key={day.date}
                      accessibilityLabel={buildDayCellLabel(day.date, day)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: day.date === selectedDate }}
                      style={[
                        styles.cell,
                        { backgroundColor: getHeatColor(day.level) },
                        day.date === selectedDate && styles.cellSelected,
                        day.date === today && day.level > 0 && styles.cellToday,
                      ]}
                      onPress={() => selectDate(day.date)}
                    />
                  ))}
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      ) : (
        <View style={styles.month}>
          <View style={styles.monthHeader}>
            <Pressable
              accessibilityLabel="前の月"
              accessibilityRole="button"
              style={styles.monthNav}
              onPress={() => showMonth(shiftMonth(month, -1))}
            >
              <Ionicons color={THEME_COLORS.fgMuted} name="chevron-back" size={18} />
            </Pressable>
            <Text accessibilityLiveRegion="polite" style={styles.monthLabel}>{monthLabel}</Text>
            <Pressable
              accessibilityLabel="次の月"
              accessibilityRole="button"
              accessibilityState={{ disabled: isLatestMonth }}
              disabled={isLatestMonth}
              style={[styles.monthNav, isLatestMonth && styles.disabled]}
              onPress={() => showMonth(shiftMonth(month, 1))}
            >
              <Ionicons color={THEME_COLORS.fgMuted} name="chevron-forward" size={18} />
            </Pressable>
            {monthState === "loading" && <Text style={[styles.monthStatus, styles.monthStatusText]}>読み込み中…</Text>}
            {monthState === "error" && (
              <Pressable accessibilityRole="button" style={[styles.monthStatus, styles.monthReloadTouchArea]} onPress={() => showMonth(month)}>
                <Text style={[styles.monthStatusText, styles.errorText]}>{LOAD_FAILED_MESSAGE}再読み込み</Text>
              </Pressable>
            )}
          </View>
          <View style={styles.monthGrid}>
            {WEEKDAY_LABELS.map(label => <Text key={label} style={styles.monthWeekday}>{label}</Text>)}
            {Array.from({ length: monthLeadingBlanks }, (_, index) => <View key={`blank-${index}`} style={styles.monthCell} />)}
            {Array.from({ length: countDaysInMonth(month) }, (_, index) => {
              const date = buildMonthDate(month, index + 1)
              const day = dayByDate.get(date)
              const isFuture = date > today
              return (
                <Pressable
                  key={date}
                  accessibilityLabel={buildDayCellLabel(date, day)}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isFuture, selected: date === selectedDate }}
                  disabled={isFuture}
                  style={[styles.monthCell, isFuture && styles.disabled]}
                  onPress={() => selectDate(date)}
                >
                  <View style={[styles.monthCellBox, date === selectedDate && styles.monthCellSelected]}>
                    <Text style={styles.monthDate}>{index + 1}</Text>
                    {day && !isFuture && <View style={[styles.monthLamp, { backgroundColor: getHeatColor(day.level) }]} />}
                  </View>
                </Pressable>
              )
            })}
          </View>
        </View>
      )}

      <View style={styles.legend}>
        <Text style={styles.legendText}>少</Text>
        {HEAT_COLORS.map(color => <View key={color} style={[styles.cell, { backgroundColor: color }]} />)}
        <Text style={styles.legendText}>多</Text>
        <Text style={[styles.legendText, styles.legendNote]}>色の濃さは学習時間</Text>
      </View>

      <View style={styles.dayDetail}>
        <View style={styles.dayHeader}>
          <Text style={styles.dayTitle}>{formatDayLabel(selectedDate)}</Text>
          {selectedSummary !== "" && <Text style={[appStyles.caption, styles.daySummary]}>{selectedSummary}</Text>}
        </View>
        {selectedAttempts === undefined ? (
          <Text style={styles.empty}>読み込み中…</Text>
        ) : selectedAttempts === null ? (
          <Text style={[styles.empty, styles.errorText]}>{LOAD_FAILED_MESSAGE}</Text>
        ) : selectedAttempts.length === 0 && selectedCardCount === 0 && selectedGrammarRows.length === 0 ? (
          <Text style={styles.empty}>この日の学習はありません。</Text>
        ) : (
          selectedAttempts.map(attempt => (
            <Pressable
              key={attempt.id}
              accessibilityRole="button"
              style={({ pressed }) => [styles.attemptRow, pressed && styles.attemptRowPressed]}
              onPress={() => onPressAttempt(attempt.id)}
            >
              <Text style={styles.attemptTime}>{attempt.submitted_time}</Text>
              <Text numberOfLines={1} style={styles.attemptTitle}>{attempt.title}</Text>
              <Text style={appStyles.caption}>{attempt.correct_count} / {attempt.question_count}</Text>
              <Text style={[appStyles.caption, styles.attemptElapsed]}>{formatSeconds(attempt.elapsed_seconds)}</Text>
            </Pressable>
          ))
        )}
        {/**
          * 挑戦の取得に失敗しても、カレンダーのデータで分かっている単語帳の行は出す
          */}
        {selectedAttempts !== undefined && selectedDay !== undefined && selectedCardCount > 0 && (
          <Pressable
            accessibilityLabel={`単語帳 ${selectedCardCount} 枚（覚えた ${selectedDay.remembered_count}）`}
            accessibilityRole="button"
            style={({ pressed }) => [styles.attemptRow, pressed && styles.attemptRowPressed]}
            onPress={onPressVocabulary}
          >
            <View style={styles.leadColumn}>
              <View style={styles.vocabularyIcon} />
            </View>
            <Text numberOfLines={1} style={styles.countRowTitle}>単語帳</Text>
            <Text style={appStyles.caption}>{selectedCardCount} 枚（覚えた {selectedDay.remembered_count}）</Text>
          </Pressable>
        )}
        {/**
          * mobile に文法の画面は無いので、文法の行は押せない文字にする
          */}
        {selectedAttempts !== undefined && selectedGrammarRows.map(row => (
          <View key={row.title} accessible accessibilityLabel={`${row.title} ${row.value}`} style={styles.attemptRow}>
            <View style={styles.leadColumn} />
            <Text numberOfLines={1} style={styles.countRowTitle}>{row.title}</Text>
            <Text style={appStyles.caption}>{row.value}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  attemptElapsed: {
    textAlign: "right",
    width: 36,
  },
  attemptRow: {
    alignItems: "center",
    borderColor: THEME_COLORS.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 10,
    paddingVertical: 10,
  },
  attemptRowPressed: {
    opacity: 0.7,
  },
  attemptTime: {
    color: THEME_COLORS.fgFaint,
    fontSize: 12,
    width: 40,
  },
  attemptTitle: {
    color: THEME_COLORS.fg,
    flex: 1,
    fontFamily: THEME_FONTS.reading,
    fontSize: 15,
  },
  cell: {
    borderRadius: 2,
    height: CELL,
    width: CELL,
  },
  cellSelected: {
    borderColor: THEME_COLORS.fg,
    borderWidth: 1,
  },
  cellToday: {
    shadowColor: THEME_COLORS.amber,
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 6,
  },
  countRowTitle: {
    color: THEME_COLORS.fg,
    flex: 1,
    fontSize: 14,
  },
  dayDetail: {
    borderColor: THEME_COLORS.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 16,
    paddingTop: 12,
  },
  /**
   * 要約が日付の横に入らないときは、日付を潰さずに要約を次の行へ下ろす
   */
  dayHeader: {
    alignItems: "baseline",
    columnGap: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 6,
    rowGap: 4,
  },
  /**
   * 次の行に下ろしても幅に入らないときは、はみ出さずに折り返す
   */
  daySummary: {
    flexShrink: 1,
  },
  dayTitle: {
    color: THEME_COLORS.fg,
    fontSize: 14,
    fontWeight: "500",
  },
  disabled: {
    opacity: 0.35,
  },
  empty: {
    color: THEME_COLORS.fgFaint,
    fontSize: 13,
    paddingVertical: 6,
  },
  errorText: {
    color: THEME_COLORS.wrong,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  /**
   * 挑戦の行の時刻の列と同じ幅
   */
  leadColumn: {
    width: 40,
  },
  legend: {
    alignItems: "center",
    flexDirection: "row",
    gap: 4,
    marginTop: 10,
  },
  legendNote: {
    marginLeft: 6,
  },
  legendText: {
    color: THEME_COLORS.fgFaint,
    fontSize: 11,
  },
  month: {
    marginTop: 14,
  },
  /**
   * 押せる範囲は 1 列の幅の正方形にし、見た目のマス（monthCellBox）は padding の分だけ内側に描く
   */
  monthCell: {
    aspectRatio: 1,
    padding: MONTH_CELL_INSET,
    width: MONTH_COLUMN_WIDTH,
  },
  monthCellBox: {
    alignItems: "flex-start",
    borderColor: THEME_COLORS.line,
    borderRadius: 6,
    borderWidth: 1,
    flex: 1,
    justifyContent: "space-between",
    padding: 5,
  },
  monthCellSelected: {
    borderColor: "rgba(221, 226, 234, 0.6)",
  },
  monthDate: {
    color: THEME_COLORS.fgMuted,
    fontSize: 11,
  },
  monthGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 8,
    /**
     * 見た目のマスの上下の間を 6 にする
     */
    rowGap: 6 - MONTH_CELL_INSET * 2,
  },
  monthHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 4,
  },
  monthLabel: {
    color: THEME_COLORS.fgMuted,
    fontSize: 12,
    minWidth: 56,
    textAlign: "center",
  },
  monthLamp: {
    borderRadius: 2,
    height: 9,
    width: 9,
  },
  /**
   * 並びの中では MONTH_NAV_SIZE 四方を占め、押せる範囲のはみ出した分は周りに重ねる
   */
  monthNav: {
    alignItems: "center",
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
    margin: -(MIN_TOUCH_SIZE - MONTH_NAV_SIZE) / 2,
    width: MIN_TOUCH_SIZE,
    zIndex: 1,
  },
  /**
   * 並びの中では MONTH_NAV_SIZE の高さを占め、押せる範囲のはみ出した分は上下に重ねる
   */
  monthReloadTouchArea: {
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
    marginVertical: -(MIN_TOUCH_SIZE - MONTH_NAV_SIZE) / 2,
  },
  /**
   * 次の月の押せる範囲は右に (MIN_TOUCH_SIZE - MONTH_NAV_SIZE) / 2 はみ出すので、並びの間と合わせてそれより広く空け、再読み込みの押せる範囲と重ねない
   */
  monthStatus: {
    marginLeft: 6,
  },
  monthStatusText: {
    color: THEME_COLORS.fgFaint,
    fontSize: 12,
  },
  monthWeekday: {
    color: THEME_COLORS.fgFaint,
    fontSize: 11,
    textAlign: "center",
    width: MONTH_COLUMN_WIDTH,
  },
  vocabularyIcon: {
    backgroundColor: THEME_COLORS.paper,
    borderRadius: 2,
    height: 12,
    width: 16,
  },
  week: {
    gap: GAP,
  },
  weekdayColumn: {
    gap: GAP,
    marginRight: 6,
  },
  weekdayLabel: {
    color: THEME_COLORS.fgFaint,
    fontSize: 9,
    height: CELL,
    lineHeight: CELL,
  },
  weeks: {
    flexDirection: "row",
    gap: GAP,
  },
  yearRow: {
    flexDirection: "row",
    marginTop: 14,
  },
})
