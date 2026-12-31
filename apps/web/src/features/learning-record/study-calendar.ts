/**
 * 学習カレンダーの年表示の 1 列（月曜始まりの 7 日。データの無い日は null）に、月の 1 日が入っているかを返す
 */
const hasFirstOfMonth = (week: ({ date: string } | null)[]): boolean => week.some(day => day?.date.endsWith("-01"))

/**
 * 学習カレンダーの年表示の列ごとに、月の見出しにする月（`YYYY-MM`）を返す。見出しの無い列は null。
 * 1 日を含む列にその月を付け、先頭の列は、続く 3 列に 1 日の列が無いときだけ、その列の最初の日の月を付ける
 */
export const buildMonthHeadings = (weeks: ({ date: string } | null)[][]): (string | null)[] => weeks.map((week, index) => {
  const firstOfMonth = week.find(day => day?.date.endsWith("-01"))
  // 先頭の列は、続く 3 列に 1 日の列があると、見出しの押せる範囲（TAP_TARGET_CLASS で広げた幅）が次の見出しの範囲と重なるので付けない
  const headingDay = firstOfMonth ?? (index === 0 && !weeks.slice(1, 4).some(hasFirstOfMonth) ? week.find(day => day !== null) : undefined)
  return headingDay ? headingDay.date.slice(0, 7) : null
})
