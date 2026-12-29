"use client"

import { useEffect, useMemo, useRef, useState } from "react"

import type { GetUserCalendarResponse, GetUserHistoryResponse, StudyHistoryEntryResponse } from "@repo/api-schema"

import { StudyHistoryEntryRow } from "@/components/features/learning-record/StudyHistoryEntryRow"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { HorizontalScrollArea } from "@/components/ui/HorizontalScrollArea"
import { SegmentedControl } from "@/components/ui/SegmentedControl"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { getStudyHistoryEntryKey } from "@/features/learning-record/study-history"
import { defineClassNames } from "@/libs/class-names"
import { formatDayLabel, formatStudyDaySummary } from "@/libs/format"

type CalendarDay = GetUserCalendarResponse["days"][number]

type FetchedMonth = CalendarDay[] | "error"

type CalendarView = "month" | "year"

/**
 * 選んだ日の学習履歴の行（取得に失敗したら entries は null）
 */
type DayEntries = { date: string, entries: StudyHistoryEntryResponse[] | null }

/**
 * 色の段階（0〜4。api が学習秒数から決める）の class
 */
const LEVEL_CLASSES = defineClassNames(["bg-heat-0", "bg-heat-1", "bg-heat-2", "bg-heat-3", "bg-heat-4"])

const WEEKDAY_LABELS = ["月", "火", "水", "木", "金", "土", "日"]

const VIEW_OPTIONS: readonly { label: string, value: CalendarView }[] = [
  { label: "今月", value: "month" },
  { label: "1 年", value: "year" },
]

const LOAD_FAILED_MESSAGE = "読み込めませんでした。時間をおいて再度お試しください。"

/**
 * `YYYY-MM-DD` の日の曜日を、月曜を 0・日曜を 6 とする番号で返す
 */
const getMondayBasedWeekday = (date: string): number => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7

/**
 * `YYYY-MM` の月が何日まであるか（28〜31）を返す
 */
const countDaysInMonth = (month: string): number => {
  const [year, monthNumber] = month.split("-").map(Number)
  return new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
}

/**
 * `YYYY-MM` の月から offset か月（負なら前へ）ずらした月を `YYYY-MM` で返す。年をまたぐときは年も進める・戻す
 */
const shiftMonth = (month: string, offset: number): string => {
  const [year, monthNumber] = month.split("-").map(Number)
  const value = new Date(Date.UTC(year, monthNumber - 1 + offset, 1))
  return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, "0")}`
}

/**
 * `YYYY-MM` の月と日の番号から、その日の `YYYY-MM-DD` を作る
 */
const buildMonthDate = (month: string, day: number): string => `${month}-${String(day).padStart(2, "0")}`

/**
 * 学習量の段階（0〜4）のマスの色の class を返す。範囲の外の段階は 0 の色にする
 */
const getLevelClass = (level: number): string => LEVEL_CLASSES[level] ?? LEVEL_CLASSES[0]

/**
 * 年表示の 1 列（7 日）に、月の 1 日が入っているかを返す
 */
const hasFirstOfMonth = (week: (CalendarDay | null)[]): boolean => week.some(day => day?.date.endsWith("-01"))

/**
 * `YYYY-MM` の月の名前を返す。currentMonth と同じ年なら `8月`、違う年なら `2025年12月`
 */
const formatMonthLabel = (month: string, currentMonth: string): string => month.slice(0, 4) === currentMonth.slice(0, 4)
  ? `${Number(month.slice(5, 7))}月`
  : `${month.slice(0, 4)}年${Number(month.slice(5, 7))}月`

/**
 * 年表示の表を読み上げる要約（`過去 1 年で 48 日学習`）。読解・単語・文法のどれかをした日を数える
 */
const buildYearSummaryLabel = (days: CalendarDay[]): string =>
  `過去 1 年で ${days.filter(day => formatStudyDaySummary(day) !== "").length} 日学習`

/**
 * マスのツールチップ・読み上げのラベル（`10月10日（土）、予定した日：読解 1 問、単語 12 枚、文法 2 節、7 分`）。学習していない日は日付（と予定した日か）だけ
 */
const buildDayCellLabel = (date: string, day: CalendarDay | undefined, separator: string): string => {
  const dayLabel = day?.is_planned ? `${formatDayLabel(date)}、予定した日` : formatDayLabel(date)
  const summary = day ? formatStudyDaySummary(day) : ""
  return summary === "" ? dayLabel : `${dayLabel}${separator}${summary}`
}

/**
 * 学習カレンダーを、今月（日付のマスの月の表。最初の表示）と 1 年（日のマスを月曜始まりの週の列で並べる）の表示で切り替えて出す。予定した日のマスは枠で囲む。
 * 今月の表示のマスを押すとその日の読解・文法・単語帳の学習を下に出し、前後の月へ送れる。1 年の表示のマスは押せず、月の見出しを押すとその月を今月の表示で開く。
 * hasStudyPlan なら凡例に予定した日の枠を足す。年表示のデータより前の月は `/api/user/calendar` から、選んだ日の学習は `/api/user/history` から取得する
 */
export function StudyCalendar({ hasStudyPlan = false, initialCalendar }: { hasStudyPlan?: boolean, initialCalendar: GetUserCalendarResponse }) {
  const { today } = initialCalendar
  const currentMonth = today.slice(0, 7)
  const [view, setView] = useState<CalendarView>("month")
  const [month, setMonth] = useState(currentMonth)
  const [fetchedMonths, setFetchedMonths] = useState<Record<string, FetchedMonth>>({})
  const [selectedDate, setSelectedDate] = useState(today)
  const [dayEntries, setDayEntries] = useState<DayEntries | null>(null)
  const monthGridRef = useRef<HTMLDivElement>(null)
  const shouldFocusMonthGridRef = useRef(false)
  const pendingMonthsRef = useRef(new Set<string>())

  /**
   * from の曜日の数だけ空のマスで前を埋め、7 日ずつの列（月曜始まり）にする
   */
  const weeks = useMemo(() => {
    const cells: (CalendarDay | null)[] = [
      ...Array.from({ length: getMondayBasedWeekday(initialCalendar.from) }, () => null),
      ...initialCalendar.days,
    ]
    const result: (CalendarDay | null)[][] = []
    for (let index = 0; index < cells.length; index += 7) result.push(cells.slice(index, index + 7))
    return result
  }, [initialCalendar])

  /**
   * 月の見出し（`YYYY-MM`。無い列は null）は 1 日を含む列に付ける。先頭の列は、続く 3 列に 1 日の列が無いときだけ付ける
   * （見出しの押せる範囲の幅 44px が、次の見出しの範囲と重ならない間）
   */
  const monthHeadings = weeks.map((week, index): string | null => {
    const firstOfMonth = week.find(day => day?.date.endsWith("-01"))
    const headingDay = firstOfMonth ?? (index === 0 && !weeks.slice(1, 4).some(hasFirstOfMonth) ? week.find(day => day !== null) : undefined)
    return headingDay ? headingDay.date.slice(0, 7) : null
  })

  const dayByDate = useMemo(() => {
    const result = new Map<string, CalendarDay>()
    for (const days of Object.values(fetchedMonths)) {
      if (days !== "error") for (const day of days) result.set(day.date, day)
    }
    for (const day of initialCalendar.days) result.set(day.date, day)
    return result
  }, [fetchedMonths, initialCalendar])

  /**
   * `YYYY-MM` の月が、年表示で受け取ったデータ（from 以降）に入っているかを返す
   */
  const isMonthInYearData = (target: string): boolean => `${target}-01` >= initialCalendar.from
  const monthState: "error" | "loaded" | "loading" = isMonthInYearData(month)
    ? "loaded"
    : fetchedMonths[month] === undefined ? "loading" : fetchedMonths[month] === "error" ? "error" : "loaded"

  /**
   * `YYYY-MM` の月の日ごとの学習を `/api/user/calendar` から取得し、fetchedMonths に月ごとに入れる。失敗したら "error" を入れる。
   * 同じ月を取得している途中なら何もしない
   */
  const loadMonth = async (target: string) => {
    if (pendingMonthsRef.current.has(target)) return
    pendingMonthsRef.current.add(target)
    try {
      const params = new URLSearchParams({ from: buildMonthDate(target, 1), to: buildMonthDate(target, countDaysInMonth(target)) })
      const res = await fetch(`/api/user/calendar?${params}`)
      if (!res.ok) throw new Error(`status ${res.status}`)
      const calendar = await res.json() as GetUserCalendarResponse
      setFetchedMonths(current => ({ ...current, [target]: calendar.days }))
    } catch {
      setFetchedMonths(current => ({ ...current, [target]: "error" }))
    } finally {
      pendingMonthsRef.current.delete(target)
    }
  }

  /**
   * 今月の表示で見せる月を target に変える。年表示のデータより前の月は、まだ取得していないか前回失敗したときだけ取得する
   */
  const showMonth = (target: string) => {
    setMonth(target)
    if (!isMonthInYearData(target) && (fetchedMonths[target] === undefined || fetchedMonths[target] === "error")) {
      void loadMonth(target)
    }
  }

  /**
   * 1 年の表示の月の見出しから、target の月を今月の表示で開き、開いた月の最初の押せるマスへフォーカスを移す
   */
  const openMonthFromYear = (target: string) => {
    shouldFocusMonthGridRef.current = true
    setView("month")
    showMonth(target)
  }

  const selectedDay = dayByDate.get(selectedDate)
  /**
   * カレンダーで学習していないと分かっている日は取得しない
   */
  const isKnownNoStudyDay = selectedDay?.level === 0

  useEffect(() => {
    if (isKnownNoStudyDay) return
    const controller = new AbortController()
    fetch(`/api/user/history?${new URLSearchParams({ date: selectedDate })}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`status ${res.status}`)
        return await res.json() as GetUserHistoryResponse
      })
      .then(page => setDayEntries({ date: selectedDate, entries: page.days.flatMap(day => day.entries) }))
      .catch(() => {
        if (!controller.signal.aborted) setDayEntries({ date: selectedDate, entries: null })
      })
    return () => controller.abort()
  }, [isKnownNoStudyDay, selectedDate])

  useEffect(() => {
    if (!shouldFocusMonthGridRef.current) return
    shouldFocusMonthGridRef.current = false
    /**
     * 押した月の見出しは表示の切り替えで消え、フォーカスが頁の先頭に戻るので、キーボードで続けて日を選べるよう開いた月のマスへ移す
     */
    monthGridRef.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus()
  }, [view])

  const monthLeadingBlanks = getMondayBasedWeekday(buildMonthDate(month, 1))
  const monthLabel = formatMonthLabel(month, currentMonth)
  const selectedEntries = isKnownNoStudyDay ? [] : dayEntries?.date === selectedDate ? dayEntries.entries : undefined
  const selectedSummary = selectedDay ? formatStudyDaySummary(selectedDay) : ""

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-base font-semibold text-fg">学習カレンダー</h2>
        <SegmentedControl
          label="表示の切り替え"
          options={VIEW_OPTIONS}
          value={view}
          onChange={(option) => {
            setView(option)
            if (option === "month") showMonth(currentMonth)
          }}
        />
      </div>

      {view === "year" ? (
        <>
          {/**
            * 11px のマスは指で押せないので押す部品にせず、表は見出しより前でこの 1 文だけ読み上げる。日の内訳は、月の見出しから開く今月の表示で見る
            */}
          <p className="sr-only">{buildYearSummaryLabel(initialCalendar.days)}</p>
          {/**
            * 枠は頁の背景が透けないよう canvas で塗り、端のフェードをその地に溶かす。外の mt-3 は、塗った枠を切り替えのボタンから離す間。
            * 月の見出しの押せる範囲（上下に 14.5px 広がる）が横に動く枠の上端で切れないよう、上の間は枠の内側（pt-4）に持たせる
            */}
          <HorizontalScrollArea startAtEnd className="mt-3" frameClassName="rounded-control bg-canvas px-2 pt-4 pb-2" ground="canvas" label="1 年の学習カレンダー">
            {/**
              * 右端の列の見出しのフォーカスの輪が、横のスクロールの端で切れないように右を空ける
              */}
            <div className="inline-grid grid-cols-[1.5rem_auto] gap-x-2 pr-1">
              <span />
              <div className="flex gap-[3px] text-[10px] text-fg-faint">
                {monthHeadings.map((heading, index) => (
                  <span key={index} className="w-[11px] shrink-0 overflow-visible whitespace-nowrap">
                    {heading !== null && (
                      <button
                        aria-label={`${formatMonthLabel(heading, currentMonth)}を開く`}
                        className={`w-max rounded-sm hover:text-fg ${TAP_TARGET_CLASS} ${FOCUS_RING_CLASS}`}
                        onClick={() => openMonthFromYear(heading)}
                        type="button"
                      >
                        {Number(heading.slice(5, 7))}月
                      </button>
                    )}
                  </span>
                ))}
              </div>
              <div aria-hidden className="mt-1 grid grid-rows-7 gap-[3px] text-[10px] leading-[11px] text-fg-faint">
                {WEEKDAY_LABELS.map((label, index) => <span key={label}>{index % 2 === 0 ? label : ""}</span>)}
              </div>
              <div aria-hidden className="mt-1 flex gap-[3px]">
                {weeks.map((week, weekIndex) => (
                  <div key={weekIndex} className="grid grid-rows-7 gap-[3px]">
                    {week.map((day, dayIndex) => day === null ? (
                      <span key={`blank-${dayIndex}`} className="size-[11px]" />
                    ) : (
                      <span
                        key={day.date}
                        className={`size-[11px] rounded-[2px] ${getLevelClass(day.level)} ${
                          day.is_planned ? "ring-1 ring-line-control" : ""
                        } ${
                          day.date === selectedDate ? "outline-1 outline-offset-1 outline-fg" : ""
                        } ${day.date === today && day.level > 0 ? "shadow-glow-primary-sm motion-safe:animate-lamp-on [animation-delay:400ms]" : ""}`}
                        title={buildDayCellLabel(day.date, day, "：")}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </HorizontalScrollArea>
        </>
      ) : (
        <div className="mt-4">
          <div className="flex items-center gap-1">
            <button
              aria-label="前の月"
              className={`grid size-7 place-items-center rounded-md text-fg-muted hover:bg-raised hover:text-fg ${TAP_TARGET_CLASS} ${FOCUS_RING_CLASS}`}
              onClick={() => showMonth(shiftMonth(month, -1))}
              type="button"
            >
              ‹
            </button>
            <p aria-live="polite" className="min-w-14 text-center text-sm text-fg-muted">{monthLabel}</p>
            <button
              aria-label="次の月"
              className={`grid size-7 place-items-center rounded-md text-fg-muted hover:bg-raised hover:text-fg disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-fg-muted ${TAP_TARGET_CLASS} ${FOCUS_RING_CLASS}`}
              disabled={month >= currentMonth}
              onClick={() => showMonth(shiftMonth(month, 1))}
              type="button"
            >
              ›
            </button>
            {monthState === "loading" && <span className="ml-2 text-xs text-fg-faint">読み込み中…</span>}
            {monthState === "error" && (
              <span className="ml-2 flex items-center gap-2 text-xs text-wrong" role="alert">
                {LOAD_FAILED_MESSAGE}
                <button className="text-fg-muted underline hover:text-fg" onClick={() => showMonth(month)} type="button">再読み込み</button>
              </span>
            )}
          </div>
          {/**
            * 日のマスは横幅 360px でも 44px 四方以上にする（640px 未満は間を詰める）。幅が足りない 320px などでも高さは 44px にし（min-h-11）、
            * そのとき縦横の比で幅が列からはみ出さないよう、幅は列に合わせる（w-full）
            */}
          <div className="mt-2 grid grid-cols-7 gap-0.5 text-center text-[11px] text-fg-faint sm:gap-1.5">
            {WEEKDAY_LABELS.map(label => <span key={label}>{label}</span>)}
          </div>
          <div ref={monthGridRef} className="mt-1.5 grid grid-cols-7 gap-0.5 sm:gap-1.5">
            {Array.from({ length: monthLeadingBlanks }, (_, index) => <span key={`blank-${index}`} />)}
            {Array.from({ length: countDaysInMonth(month) }, (_, index) => {
              const date = buildMonthDate(month, index + 1)
              const day = dayByDate.get(date)
              const isFuture = date > today
              return (
                <button
                  key={date}
                  aria-label={buildDayCellLabel(date, day, " ")}
                  aria-pressed={date === selectedDate}
                  className={`flex aspect-square min-h-11 w-full flex-col items-start justify-between rounded-md border p-1.5 text-left sm:aspect-[4/3] ${FOCUS_RING_CLASS} ${
                    date === selectedDate ? "border-fg/60" : "border-line"
                  } ${day?.is_planned ? "inset-ring-2 inset-ring-line-control" : ""} ${isFuture ? "opacity-35" : "hover:border-line-strong"}`}
                  disabled={isFuture}
                  onClick={() => setSelectedDate(date)}
                  type="button"
                >
                  <span className="text-xs text-fg-muted tabular-nums">{index + 1}</span>
                  {day && !isFuture && (
                    <span className="flex items-center gap-1">
                      <span className={`size-2.5 rounded-[2px] ${getLevelClass(day.level)}`} />
                      {day.attempt_count > 0 && <span className="hidden text-[11px] text-fg-muted sm:inline">{day.attempt_count} 問</span>}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-fg-faint">
        <span className="flex items-center gap-1.5">
          少
          {LEVEL_CLASSES.map(levelClass => <span key={levelClass} className={`size-[11px] rounded-[2px] ${levelClass}`} />)}
          多
        </span>
        <span>色の濃さは学習時間（5 分 / 15 分 / 30 分で段階が変わります）</span>
        {hasStudyPlan && (
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-[11px] rounded-[2px] bg-heat-0 ring-1 ring-line-control" />
            予定した日
          </span>
        )}
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="text-sm font-medium text-fg">{formatDayLabel(selectedDate)}</h3>
          {selectedSummary !== "" && <p className="text-xs text-fg-muted tabular-nums">{selectedSummary}</p>}
        </div>
        {selectedEntries === undefined ? (
          <p className="mt-2 text-sm text-fg-faint">読み込み中…</p>
        ) : selectedEntries === null ? (
          <p className="mt-2 text-sm text-wrong" role="alert">{LOAD_FAILED_MESSAGE}</p>
        ) : selectedEntries.length === 0 ? (
          <p className="mt-2 text-sm text-fg-faint">この日の学習はありません。</p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {selectedEntries.map(entry => <StudyHistoryEntryRow key={getStudyHistoryEntryKey(entry)} entry={entry} />)}
          </ul>
        )}
      </div>
    </div>
  )
}
