import { saveGoalAction, updateCharacterMotionAction } from "@/app/(with-nav)/settings/actions"

const { revalidatePath, saveGoal, saveIsCharacterMotionStopped } = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  saveGoal: vi.fn(),
  saveIsCharacterMotionStopped: vi.fn(async () => undefined),
}))

vi.mock("@/features/character-motion/character-motion-cookie", () => ({ saveIsCharacterMotionStopped }))
vi.mock("@/features/learning-record/learning-record.api", () => ({ learningRecordApi: { saveGoal } }))
vi.mock("@/features/user/user.api", () => ({ userApi: {} }))
vi.mock("next/cache", () => ({ revalidatePath }))

/**
 * 目標の文・目標日・選んだ曜日・1 日の分数を入れたフォームで、設定の目標の保存の Server Action を呼ぶ
 */
const submitGoal = async ({ goalText = "", targetDate = "", weekdays, dailyMinutes = "10" }: {
  dailyMinutes?: string
  goalText?: string
  targetDate?: string
  weekdays: string[]
}) => {
  const formData = new FormData()
  formData.set("goal_text", goalText)
  formData.set("target_date", targetDate)
  for (const weekday of weekdays) formData.append("study_weekday", weekday)
  formData.set("daily_minutes", dailyMinutes)
  return saveGoalAction({ status: "idle" }, formData)
}

describe("saveGoalAction", () => {
  beforeEach(() => {
    saveGoal.mockResolvedValue({ goal: {} })
  })

  afterEach(() => {
    saveGoal.mockReset()
  })

  describe("正常系", () => {
    it("目標の文・目標日と、選んだ曜日と 1 日の分数の予定を保存する", async () => {
      expect(await submitGoal({ dailyMinutes: "30", goalText: " 読めるようになる ", targetDate: "2027-03-31", weekdays: ["sat", "sun"] }))
        .toEqual({ status: "saved" })
      expect(saveGoal).toHaveBeenCalledWith({
        goal_text: "読めるようになる",
        study_schedule: { daily_minutes: 30, weekdays: ["sat", "sun"] },
        target_date: "2027-03-31",
      })
    })

    it("曜日を 1 つも選んでいなければ、予定を null（予定なし）にして保存する", async () => {
      await submitGoal({ weekdays: [] })

      expect(saveGoal).toHaveBeenCalledWith({ goal_text: null, study_schedule: null, target_date: null })
    })
  })

  describe("異常系", () => {
    it("1 日の分数が選択肢に無い値なら、保存せずに失敗の文を返す", async () => {
      expect(await submitGoal({ dailyMinutes: "60", weekdays: ["mon"] })).toEqual({ message: "入力内容を確認してください。", status: "error" })
      expect(saveGoal).not.toHaveBeenCalled()
    })
  })
})

describe("updateCharacterMotionAction", () => {
  afterEach(() => {
    revalidatePath.mockClear()
    saveIsCharacterMotionStopped.mockClear()
  })

  describe("正常系", () => {
    it.each([true, false])("%s を cookie に保存し、全部の画面を layout ごと描き直させる", async (isStopped) => {
      expect(await updateCharacterMotionAction(isStopped)).toEqual({ status: "saved" })
      expect(saveIsCharacterMotionStopped).toHaveBeenCalledWith(isStopped)
      expect(revalidatePath).toHaveBeenCalledWith("/", "layout")
    })
  })

  describe("異常系", () => {
    it("boolean でない値が届いたら、保存せずに error を返す", async () => {
      expect(await updateCharacterMotionAction("true" as unknown as boolean)).toEqual({ status: "error" })
      expect(saveIsCharacterMotionStopped).not.toHaveBeenCalled()
    })
  })
})
