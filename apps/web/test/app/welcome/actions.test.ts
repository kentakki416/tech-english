import { saveWelcomeScheduleAction, skipWelcomeAction } from "@/app/welcome/actions"

const { getGoal, redirect, saveGoal } = vi.hoisted(() => ({ getGoal: vi.fn(), redirect: vi.fn(), saveGoal: vi.fn() }))

vi.mock("@/features/learning-record/learning-record.api", () => ({ learningRecordApi: { getGoal, saveGoal } }))
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }))
vi.mock("next/navigation", () => ({ redirect }))

/**
 * 選んだ曜日と 1 日の分数を入れたフォームで、初回の設定の保存の Server Action を呼ぶ。redirectPath はログインの前の画面（既定は無し）
 */
const submitSchedule = async (weekdays: string[], dailyMinutes: string, redirectPath: string | null = null) => {
  const formData = new FormData()
  for (const weekday of weekdays) formData.append("study_weekday", weekday)
  formData.set("daily_minutes", dailyMinutes)
  return saveWelcomeScheduleAction(redirectPath, { message: null }, formData)
}

describe("saveWelcomeScheduleAction", () => {
  beforeEach(() => {
    getGoal.mockResolvedValue({ goal: null })
    saveGoal.mockResolvedValue({ goal: {} })
  })

  afterEach(() => {
    getGoal.mockReset()
    redirect.mockReset()
    saveGoal.mockReset()
  })

  describe("正常系", () => {
    it("選んだ曜日と 1 日の分数を、目標の文と目標日を空にして保存し、ホームへ移す", async () => {
      await submitSchedule(["mon", "wed", "fri"], "15")

      expect(saveGoal).toHaveBeenCalledWith({
        goal_text: null,
        study_schedule: { daily_minutes: 15, weekdays: ["mon", "wed", "fri"] },
        target_date: null,
      })
      expect(redirect).toHaveBeenCalledWith("/")
    })

    it("目標を保存済みなら（別のタブで済ませた・戻るで開き直した）、上書きせずにホームへ移す", async () => {
      getGoal.mockResolvedValue({ goal: { goal_text: "読めるようになる", study_schedule: null, target_date: null, weekly_metric: null, weekly_target: null } })

      await submitSchedule(["mon"], "10")

      expect(saveGoal).not.toHaveBeenCalled()
      expect(redirect).toHaveBeenCalledWith("/")
    })

    it("ログインの前の画面のパスを渡せば、ホームではなくそのパスへ移す", async () => {
      await submitSchedule(["mon"], "10", "/grammar/passive-voice/basics#exercises")

      expect(redirect).toHaveBeenCalledWith("/grammar/passive-voice/basics#exercises")
    })
  })

  describe("異常系", () => {
    it("曜日を 1 つも選んでいなければ、保存せずに失敗の文を返す", async () => {
      expect(await submitSchedule([], "10")).toEqual({ message: "学ぶ曜日を 1 つ以上選んでください。" })
      expect(saveGoal).not.toHaveBeenCalled()
    })

    it("1 日の分数が選択肢に無い値なら、保存せずに失敗の文を返す", async () => {
      expect(await submitSchedule(["mon"], "20")).toEqual({ message: "選んだ予定を確認してください。" })
      expect(saveGoal).not.toHaveBeenCalled()
    })

    it("ほかのサイトへ移れる値（`//` で始まる）を渡されたら、そこへは移さずにホームへ移す", async () => {
      await submitSchedule(["mon"], "10", "//evil.example")

      expect(redirect).toHaveBeenCalledWith("/")
    })

    it("api が失敗したら、ホームへ移さずに失敗の文を返す", async () => {
      saveGoal.mockRejectedValue(new Error("api error"))

      expect(await submitSchedule(["mon"], "10")).toEqual({ message: "保存に失敗しました。時間をおいて再度お試しください。" })
      expect(redirect).not.toHaveBeenCalled()
    })
  })
})

describe("skipWelcomeAction", () => {
  afterEach(() => {
    getGoal.mockReset()
    redirect.mockReset()
    saveGoal.mockReset()
  })

  describe("正常系", () => {
    it("既定の予定（毎日 10 分）を保存し、ホームへ移す", async () => {
      getGoal.mockResolvedValue({ goal: null })
      saveGoal.mockResolvedValue({ goal: {} })

      await skipWelcomeAction(null, { message: null })

      expect(saveGoal).toHaveBeenCalledWith({
        goal_text: null,
        study_schedule: { daily_minutes: 10, weekdays: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] },
        target_date: null,
      })
      expect(redirect).toHaveBeenCalledWith("/")
    })
  })
})
