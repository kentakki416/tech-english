import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"

import { CompletionHero, type XpFlight } from "@/components/features/learning-reward/CompletionHero"
import { CompletionStatCard, CompletionStats } from "@/components/features/learning-reward/CompletionStats"
import { streakHudHold } from "@/components/features/streak/streak-hud-hold"
import { levelHudHold } from "@/components/features/xp/level-hud-hold"
import { xpHudHold } from "@/components/features/xp/xp-hud-hold"
import type { LumiReactionContent } from "@/features/learning-reward/completion-reaction"
import type { StreakRewardSummary } from "@/features/streak/streak-rewards"

const playChime = vi.fn()
const playLevelUp = vi.fn()

/**
 * 粒は jsdom に無い Element.animate を使うので、飛ばしたこと・着いたことだけを調べる。飛ばす元が見えているかの判定は実物を使う
 */
const xpParticles = vi.hoisted(() => ({ bumpXpChip: vi.fn(), cancelFlight: vi.fn(), flyXpParticles: vi.fn() }))
vi.mock("@/components/features/xp/fly-xp-particles", async importOriginal => ({
  ...await importOriginal<typeof import("@/components/features/xp/fly-xp-particles")>(),
  bumpXpChip: xpParticles.bumpXpChip,
  flyXpParticles: xpParticles.flyXpParticles,
}))

/**
 * レベルが上がった演出の動きは jsdom に無い Element.animate を使うので、動かした要素と止めたことだけを調べる
 */
const levelUpMotion = vi.hoisted(() => ({ playLevelUpMotion: vi.fn(), stopMotion: vi.fn() }))
vi.mock("@/components/features/xp/play-level-up-motion", () => ({ playLevelUpMotion: levelUpMotion.playLevelUpMotion }))

/**
 * 光の粒は jsdom に無い Element.animate を使い、お祝いの開閉とは関わらない
 */
vi.mock("@/components/features/path/LightBurst", async importOriginal => ({
  ...await importOriginal<typeof import("@/components/features/path/LightBurst")>(),
  LightBurst: () => null,
}))

/**
 * ナビの札の明かりを灯す動きは、灯したことだけを調べる
 */
const lightStreakChip = vi.hoisted(() => vi.fn())
vi.mock("@/components/features/streak/light-streak-chip", async importOriginal => ({
  ...await importOriginal<typeof import("@/components/features/streak/light-streak-chip")>(),
  lightStreakChip,
}))

vi.mock("@/libs/sound-effects", () => ({
  useSoundEffects: () => ({ isEnabled: true, playChime, playChoice: vi.fn(), playFlip: vi.fn(), playLevelUp, toggleSoundEnabled: vi.fn() }),
}))

const CELEBRATE: LumiReactionContent = { alt: "全問正解して跳ねて喜ぶルミ", heading: "全問正解", message: "根拠まで正しく読めています", motion: "celebrate" }

/**
 * 動きを減らす設定かどうか（matches）を返す matchMedia に差し替える
 */
const stubReducedMotion = (matches: boolean) => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    addEventListener: () => undefined,
    matches,
    media: query,
    removeEventListener: () => undefined,
  }))
}

/**
 * 連続日数の報酬を、5 日目・その日の最初の学習・節目と救済なし・週のミッションの達成なしで作る。override で項目を差し替える
 */
const buildStreak = (override: Partial<StreakRewardSummary> = {}): StreakRewardSummary => ({
  current: 5,
  earnedRescue: false,
  isFirstOfDay: true,
  milestone: null,
  rescuedDates: [],
  weeklyMission: null,
  ...override,
})

const MILESTONE_TEXT = "7 日連続で学習しました"

const LEVEL_UP_TEXT = "レベル 5 に上がりました"

/**
 * 全問正解の反応と正解の札 1 つで完了の区画を描く。効果音・動かすか・上がった先のレベル・連続日数・間違えた問題・XP の札は引数で差し替える
 */
const renderHero = ({
  hasChime = false,
  isAnimated = true,
  levelUp = null,
  streak = null,
  wrongAnswers = null,
  xpFlight = null,
}: Partial<Pick<Parameters<typeof CompletionHero>[0], "hasChime" | "isAnimated" | "levelUp" | "streak" | "wrongAnswers" | "xpFlight">> = {}) => render(
  <CompletionHero hasChime={hasChime} isAnimated={isAnimated} levelUp={levelUp} reaction={CELEBRATE} streak={streak} wrongAnswers={wrongAnswers} xpFlight={xpFlight}>
    <CompletionStats footnote={null}>
      <CompletionStatCard format="count" label="正解" order={0} suffix=" / 4" tone="correct" value={3} />
    </CompletionStats>
  </CompletionHero>,
)

/**
 * 全問正解の反応と、正解・得た XP（xpFlight.earned）の札で完了の区画を作り、得た XP の粒を xpFlight の先へ飛ばす
 */
const buildHeroWithXp = (xpFlight: XpFlight) => (
  <CompletionHero hasChime={false} isAnimated reaction={CELEBRATE} streak={null} wrongAnswers={null} xpFlight={xpFlight}>
    <CompletionStats footnote={null}>
      <CompletionStatCard format="count" label="正解" order={0} suffix=" / 4" tone="correct" value={3} />
      <CompletionStatCard format="xp" label="得た XP" order={1} tone="xp" value={xpFlight.earned} />
    </CompletionStats>
  </CompletionHero>
)

/**
 * buildHeroWithXp の完了の区画を描く
 */
const renderHeroWithXp = (xpFlight: XpFlight) => render(buildHeroWithXp(xpFlight))

/**
 * 画面の点にある一番上の要素を、得た XP の数（isSourceShown のとき）か body（ほかの要素に覆われているとき）にする
 */
const stubElementAtPoint = (isSourceShown: boolean) => {
  document.elementFromPoint = () => (isSourceShown ? document.querySelector("[data-xp-flight-source]") : document.body)
}

const unregisterHudChips: (() => void)[] = []

/**
 * 画面に描かれたナビの札（XP か連続学習日数）の代わりを、hudHold に覚えさせて返す（テストの後に外す）
 */
const registerShownHudChip = (hudHold = xpHudHold) => {
  const chip = document.createElement("span")
  chip.getClientRects = () => [{}] as unknown as DOMRectList
  const unregister = hudHold.registerChip(chip)
  if (unregister) unregisterHudChips.push(unregister)
  return chip
}

/**
 * 連続日数の行の、灯った明かり（明かりの枠の中で、消えた明かりの輪に重ねた 2 つ目）のクラスと、日数の列（前の日の数を上に重ねた列）のクラスを返す
 */
const readStreakNoteClasses = () => {
  const note = screen.getByText(/^連続 \d+ 日目$/).closest("p")
  return {
    day: note?.querySelector(".overflow-clip > span")?.className ?? "",
    lamp: note?.querySelector("[aria-hidden] > span:nth-child(2)")?.className ?? "",
  }
}

/**
 * 連続日数の行が消えた明かりと前の日の日数なら unlit、灯る動きの途中なら lighting、灯った明かりと今の日数なら lit を返す
 */
const readStreakLampPhase = (): string => {
  const { day, lamp } = readStreakNoteClasses()
  if (lamp.includes("opacity-0") && day.includes("translate-y-full")) return "unlit"
  if (lamp.includes("animate-streak-lamp-light") && day.includes("animate-streak-day-flip")) return "lighting"
  return lamp.includes("animate-") || lamp.includes("opacity-0") || day.includes("translate-y-full") ? `mixed: ${lamp} / ${day}` : "lit"
}

/**
 * 全問正解の反応と正解の札 1 つで、動かす完了の区画を連続日数の報酬（streak）で描く要素を作る
 */
const buildHeroWithStreak = (streak: StreakRewardSummary | null) => (
  <CompletionHero hasChime={false} isAnimated reaction={CELEBRATE} streak={streak} wrongAnswers={null}>
    <CompletionStats footnote={null}>
      <CompletionStatCard format="count" label="正解" order={0} suffix=" / 4" tone="correct" value={3} />
    </CompletionStats>
  </CompletionHero>
)

/**
 * 画面に描かれたナビの XP の札の代わりを、レベルの入れ物に覚えさせて返す（テストの後に外す）
 */
const registerShownLevelChip = () => {
  const chip = document.createElement("span")
  chip.getClientRects = () => [{}] as unknown as DOMRectList
  const unregister = levelHudHold.registerChip(chip)
  if (unregister) unregisterHudChips.push(unregister)
  return chip
}

/**
 * レベルの行（読み上げる文を持つ段落）が、まだ見せない形（opacity-0）か
 */
const isLevelUpNoteHidden = (): boolean => screen.getByText(LEVEL_UP_TEXT).parentElement?.classList.contains("opacity-0") ?? false

/**
 * 最後に飛ばした粒の、着いたときの関数を呼ぶ
 */
const landXpParticles = () => {
  act(() => xpParticles.flyXpParticles.mock.lastCall?.[0].onLand())
}

/**
 * 見出し「全問正解」を名前にした完了の区画を探す
 */
const findSection = () => screen.getByRole("region", { name: "全問正解" })

/**
 * 札の数える途中の値を描く方（読み上げない方）の文字
 */
const readShownValue = (): string | null => screen.getAllByRole("definition")[0].querySelector("[aria-hidden]")?.textContent ?? null

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance", "requestAnimationFrame", "cancelAnimationFrame"] })
  stubReducedMotion(false)
  stubElementAtPoint(true)
  playChime.mockClear()
  lightStreakChip.mockClear()
  playLevelUp.mockClear()
  levelUpMotion.playLevelUpMotion.mockReset()
  levelUpMotion.playLevelUpMotion.mockReturnValue(levelUpMotion.stopMotion)
  levelUpMotion.stopMotion.mockClear()
  xpParticles.bumpXpChip.mockClear()
  xpParticles.cancelFlight.mockClear()
  xpParticles.flyXpParticles.mockReset()
  xpParticles.flyXpParticles.mockReturnValue(xpParticles.cancelFlight)
})

afterEach(() => {
  act(() => {
    for (const hudHold of [levelHudHold, streakHudHold, xpHudHold]) {
      hudHold.hold()
      hudHold.release()
    }
  })
  for (const unregister of unregisterHudChips.splice(0)) unregister()
  Reflect.deleteProperty(document, "elementFromPoint")
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe("CompletionHero", () => {
  describe("正常系", () => {
    it("動かすときは、出した直後は札を 0 から数え、動きを止める印が無い", () => {
      renderHero()

      expect(findSection().hasAttribute("data-completion-still")).toBe(false)
      expect(readShownValue()).toBe("0 / 4")
    })

    it("画面のどこかを押すと、その時点で最後の状態にする（札は最後の値）", () => {
      renderHero()

      act(() => {
        fireEvent.pointerDown(window)
      })

      expect(findSection().hasAttribute("data-completion-still")).toBe(true)
      expect(readShownValue()).toBe("3 / 4")
    })

    it("キーを押しても最後の状態にする", () => {
      renderHero()

      act(() => {
        fireEvent.keyDown(window, { key: "Tab" })
      })

      expect(findSection().hasAttribute("data-completion-still")).toBe(true)
    })

    it("1.5 秒たつと最後の状態にする", () => {
      renderHero()

      act(() => vi.advanceTimersByTime(1499))
      expect(findSection().hasAttribute("data-completion-still")).toBe(false)
      act(() => vi.advanceTimersByTime(1))
      expect(findSection().hasAttribute("data-completion-still")).toBe(true)
    })

    it("hasChime のときは、ルミが出終わる 420ms に 1 音だけ鳴らす", () => {
      renderHero({ hasChime: true })

      act(() => vi.advanceTimersByTime(419))
      expect(playChime).not.toHaveBeenCalled()
      act(() => vi.advanceTimersByTime(2000))
      expect(playChime).toHaveBeenCalledTimes(1)
    })

    it("出した直後に見出しにフォーカスを移す", () => {
      renderHero()

      expect(document.activeElement).toBe(screen.getByRole("heading", { name: "全問正解" }))
    })

    it("その日の最初の学習なら連続日数を出す", () => {
      renderHero({ streak: buildStreak() })

      expect(screen.getByText("連続 5 日目")).toBeTruthy()
    })

    it("救済が効いた・節目・増えたを連続日数の下に 1 行ずつ出す", () => {
      renderHero({ streak: buildStreak({ current: 7, earnedRescue: true, milestone: 7, rescuedDates: ["2026-12-05"] }) })

      expect(screen.getByText("学習しなかった 1 日を救済でお休みにして、連続日数をつなぎました")).toBeTruthy()
      expect(screen.getByText("連続 7 日の節目です")).toBeTruthy()
      expect(screen.getByText("連続 7 日のごほうびに、救済が 1 つ増えました")).toBeTruthy()
    })

    it("その日 2 回目でも、週のミッションを達成したら達成の 1 行だけを出す", () => {
      renderHero({ isAnimated: false, streak: buildStreak({ current: 7, isFirstOfDay: false, weeklyMission: { rescueEarned: true } }) })

      expect(screen.getByText("今週のミッションを達成しました。救済が 1 つ増えました")).toBeTruthy()
      expect(screen.queryByText(/連続 \d+ 日目/)).toBeNull()
    })

    it("救済が効いた 1 行を出したら、同じ救済の日をホームで知らせ直さないよう覚える", () => {
      window.localStorage.clear()
      renderHero({ streak: buildStreak({ rescuedDates: ["2026-12-04", "2026-12-05"] }) })

      expect(window.localStorage.getItem("tech-english:streak-rescue-notice")).toBe("2026-12-05")
    })

    it("節目の日は、明かりが灯り終えて区画の出る順（2 秒）が終わってからお祝いを重ね、2 秒で閉じる", () => {
      renderHero({ streak: buildStreak({ current: 7, milestone: 7 }) })

      act(() => vi.advanceTimersByTime(1999))
      expect(screen.queryByText(MILESTONE_TEXT)).toBeNull()
      act(() => vi.advanceTimersByTime(1))
      expect(screen.getByText(MILESTONE_TEXT)).toBeTruthy()
      act(() => vi.advanceTimersByTime(1999))
      expect(screen.getByText(MILESTONE_TEXT)).toBeTruthy()
      act(() => vi.advanceTimersByTime(1))
      expect(screen.queryByText(MILESTONE_TEXT)).toBeNull()
    })

    it("お祝いは、押す・キーの 1 回目でバッジを止まった形にして残し、2 回目で先に閉じる。節目の 1 行は残る", () => {
      renderHero({ isAnimated: false, streak: buildStreak({ current: 7, milestone: 7 }) })
      expect(screen.getByText(MILESTONE_TEXT)).toBeTruthy()
      expect(document.querySelector("[class*=\"animate-badge-spin\"]")).not.toBeNull()

      act(() => {
        fireEvent.keyDown(window, { key: "Escape" })
      })
      expect(screen.getByText(MILESTONE_TEXT)).toBeTruthy()
      expect(document.querySelector("[class*=\"animate-badge-spin\"]")).toBeNull()

      act(() => {
        fireEvent.pointerDown(window)
      })
      expect(screen.queryByText(MILESTONE_TEXT)).toBeNull()
      expect(screen.getByText("連続 7 日の節目です")).toBeTruthy()
    })

    it("キーを押し続けても反復の keydown では閉じず、押し直すと閉じる", () => {
      renderHero({ isAnimated: false, streak: buildStreak({ current: 7, milestone: 7 }) })

      act(() => {
        fireEvent.keyDown(window, { key: "Enter" })
      })
      expect(document.querySelector("[class*=\"animate-badge-spin\"]")).toBeNull()

      act(() => {
        fireEvent.keyDown(window, { key: "Enter", repeat: true })
      })
      expect(screen.getByText(MILESTONE_TEXT)).toBeTruthy()

      act(() => {
        fireEvent.keyDown(window, { key: "Enter" })
      })
      expect(screen.queryByText(MILESTONE_TEXT)).toBeNull()
    })

    it("押してバッジを止めても、閉じるのは出てから 2 秒のまま", () => {
      renderHero({ isAnimated: false, streak: buildStreak({ current: 7, milestone: 7 }) })

      act(() => {
        fireEvent.pointerDown(window)
      })
      act(() => vi.advanceTimersByTime(1999))
      expect(screen.getByText(MILESTONE_TEXT)).toBeTruthy()
      act(() => vi.advanceTimersByTime(1))

      expect(screen.queryByText(MILESTONE_TEXT)).toBeNull()
    })

    it("区画を押して飛ばすと、その後からお祝いを重ねる（同じ押下ではバッジを止めない）", () => {
      renderHero({ streak: buildStreak({ current: 30, milestone: 30 }) })

      act(() => {
        fireEvent.pointerDown(window)
      })
      expect(screen.getByText("30 日連続で学習しました")).toBeTruthy()

      act(() => {
        fireEvent.pointerDown(window)
      })
      expect(screen.getByText("30 日連続で学習しました")).toBeTruthy()

      act(() => {
        fireEvent.pointerDown(window)
      })
      expect(screen.queryByText("30 日連続で学習しました")).toBeNull()
    })

    it("XP の札を区画の右上に重ねるときは、前の累計で出し、820ms に得た XP の数から札へ粒を飛ばし、着いたら札をふくらませて新しい累計にする", () => {
      renderHeroWithXp({ earned: 9, target: "chip", totalAfter: 26 })
      expect(screen.getByText("累計 17 XP")).toBeTruthy()

      act(() => vi.advanceTimersByTime(819))
      expect(xpParticles.flyXpParticles).not.toHaveBeenCalled()
      act(() => vi.advanceTimersByTime(1))
      const flight = xpParticles.flyXpParticles.mock.lastCall?.[0]
      expect(flight?.from.hasAttribute("data-xp-flight-source")).toBe(true)
      expect(flight?.from.textContent).toContain("9")
      expect(flight?.to.textContent).toContain("累計 17 XP")
      expect(screen.getByText("累計 17 XP")).toBeTruthy()

      landXpParticles()
      expect(xpParticles.bumpXpChip).toHaveBeenCalledWith(flight?.to)
      expect(screen.getByText("累計 26 XP")).toBeTruthy()
    })

    it("ナビの札へ飛ばすときは、出した直後からナビの札を前の値で止め、粒が着いたら解き、ナビの札の累計が替わったときにふくらませる", () => {
      const chip = registerShownHudChip()
      renderHeroWithXp({ earned: 9, target: "hud" })
      expect(xpHudHold.isHeld()).toBe(true)

      act(() => vi.advanceTimersByTime(820))
      expect(xpParticles.flyXpParticles.mock.lastCall?.[0].to).toBe(chip)
      expect(xpHudHold.isHeld()).toBe(true)

      landXpParticles()
      expect(xpHudHold.isHeld()).toBe(false)
      expect(xpParticles.bumpXpChip).not.toHaveBeenCalled()

      xpHudHold.notifyShownValueChange()
      expect(xpParticles.bumpXpChip).toHaveBeenCalledWith(chip)
    })

    it("得た XP が区画を出して 300ms 後に分かったときも、区画を出した時刻から数えて 820ms に粒を飛ばす", () => {
      const { rerender } = renderHeroWithXp({ earned: 0, target: "chip", totalAfter: 17 })
      act(() => vi.advanceTimersByTime(300))

      rerender(buildHeroWithXp({ earned: 9, target: "chip", totalAfter: 26 }))
      act(() => vi.advanceTimersByTime(519))
      expect(xpParticles.flyXpParticles).not.toHaveBeenCalled()
      act(() => vi.advanceTimersByTime(1))

      expect(xpParticles.flyXpParticles).toHaveBeenCalledTimes(1)
    })

    it("その日の最初の学習なら、連続日数の行を消えた明かりと前の日の日数で出し、1400ms に明かりを灯して日数をめくり始め、1960ms に灯った形にする", () => {
      renderHero({ streak: buildStreak() })
      expect(screen.getByText("連続 5 日目")).toBeTruthy()
      expect(readStreakLampPhase()).toBe("unlit")

      act(() => vi.advanceTimersByTime(1399))
      expect(readStreakLampPhase()).toBe("unlit")
      act(() => vi.advanceTimersByTime(1))
      expect(readStreakLampPhase()).toBe("lighting")

      act(() => vi.advanceTimersByTime(559))
      expect(readStreakLampPhase()).toBe("lighting")
      act(() => vi.advanceTimersByTime(1))
      expect(readStreakLampPhase()).toBe("lit")
      expect(findSection().hasAttribute("data-completion-still")).toBe(false)
    })

    it("その日の最初の学習なら、出した直後から灯り終えるまでナビの連続学習日数の札を止め、灯り終えたら解き、札に出す値が替わったときに札の明かりを灯す", () => {
      const chip = registerShownHudChip(streakHudHold)
      renderHero({ streak: buildStreak() })
      expect(streakHudHold.isHeld()).toBe(true)

      act(() => vi.advanceTimersByTime(1959))
      expect(streakHudHold.isHeld()).toBe(true)
      act(() => vi.advanceTimersByTime(1))
      expect(streakHudHold.isHeld()).toBe(false)
      expect(lightStreakChip).not.toHaveBeenCalled()

      streakHudHold.notifyShownValueChange()
      expect(lightStreakChip).toHaveBeenCalledWith(chip)
    })

    it("灯し始めが長いタスクで 50ms 遅れても、灯り終える時刻（1960ms）にナビの連続学習日数の札の止めを解き、札に出す値が替わったときに札の明かりを灯す", () => {
      const fakeSetTimeout = window.setTimeout
      // 灯し始めの待ち（1400ms）だけを 50ms 延ばし、灯し始めのタイマーが長いタスクで遅れた回にする
      const setTimeoutSpy = vi.spyOn(window, "setTimeout").mockImplementation(((handler: TimerHandler, timeoutMs?: number) =>
        fakeSetTimeout(handler, timeoutMs === 1400 ? 1450 : timeoutMs)) as typeof window.setTimeout)
      const chip = registerShownHudChip(streakHudHold)
      renderHero({ streak: buildStreak() })
      setTimeoutSpy.mockRestore()

      act(() => vi.advanceTimersByTime(1450))
      expect(readStreakLampPhase()).toBe("lighting")
      act(() => vi.advanceTimersByTime(509))
      expect(streakHudHold.isHeld()).toBe(true)
      act(() => vi.advanceTimersByTime(1))
      expect(streakHudHold.isHeld()).toBe(false)
      expect(readStreakLampPhase()).toBe("lit")

      streakHudHold.notifyShownValueChange()
      expect(lightStreakChip).toHaveBeenCalledTimes(1)
      expect(lightStreakChip).toHaveBeenCalledWith(chip)
    })

    it("連続日数が区画を出して 300ms 後に分かったときも、区画を出した時刻から数えて 1400ms に明かりを灯し始め、2 秒で最後の状態にする", () => {
      const { rerender } = render(buildHeroWithStreak(null))
      act(() => vi.advanceTimersByTime(300))

      rerender(buildHeroWithStreak(buildStreak()))
      act(() => vi.advanceTimersByTime(1099))
      expect(readStreakLampPhase()).toBe("unlit")
      act(() => vi.advanceTimersByTime(1))
      expect(readStreakLampPhase()).toBe("lighting")

      act(() => vi.advanceTimersByTime(599))
      expect(findSection().hasAttribute("data-completion-still")).toBe(false)
      act(() => vi.advanceTimersByTime(1))
      expect(findSection().hasAttribute("data-completion-still")).toBe(true)
    })

    it("連続日数が区画を出して 700ms 後に分かったら、連続日数の行は区画を出して 1000ms の時刻から出し始める（行が加わってから 300ms 後）", () => {
      const { rerender } = render(buildHeroWithStreak(null))
      act(() => vi.advanceTimersByTime(700))

      rerender(buildHeroWithStreak(buildStreak()))

      const streakRow = screen.getByText(/^連続 \d+ 日目$/).closest("p")?.parentElement
      expect(streakRow?.style.animationDelay).toBe("300ms")
    })

    it("レベルが上がった回は、行の場所を取って見せずにおき、区画の出る順（1.5 秒）の後に見せて演出を始め、はじける 360ms に効果音を 1 回鳴らす", () => {
      renderHero({ levelUp: 5 })
      expect(isLevelUpNoteHidden()).toBe(true)

      act(() => vi.advanceTimersByTime(1499))
      expect(levelUpMotion.playLevelUpMotion).not.toHaveBeenCalled()
      act(() => vi.advanceTimersByTime(1))
      expect(isLevelUpNoteHidden()).toBe(false)
      const motion = levelUpMotion.playLevelUpMotion.mock.lastCall?.[0]
      expect(motion?.chip.textContent).toBe("Lv5")
      expect(motion?.label.textContent).toBe("レベルアップ")
      expect(motion?.hudChip).toBeNull()

      act(() => vi.advanceTimersByTime(359))
      expect(playLevelUp).not.toHaveBeenCalled()
      act(() => vi.advanceTimersByTime(1))
      expect(playLevelUp).toHaveBeenCalledTimes(1)
      act(() => vi.advanceTimersByTime(3000))
      expect(playLevelUp).toHaveBeenCalledTimes(1)
    })

    it("節目の日は、節目のお祝いを閉じてからレベルの演出を始める", () => {
      renderHero({ levelUp: 5, streak: buildStreak({ current: 7, milestone: 7 }) })

      act(() => vi.advanceTimersByTime(2000))
      expect(screen.getByText(MILESTONE_TEXT)).toBeTruthy()
      expect(isLevelUpNoteHidden()).toBe(true)
      expect(levelUpMotion.playLevelUpMotion).not.toHaveBeenCalled()

      act(() => vi.advanceTimersByTime(2000))
      expect(screen.queryByText(MILESTONE_TEXT)).toBeNull()
      expect(levelUpMotion.playLevelUpMotion).toHaveBeenCalledTimes(1)
    })

    it("その日の最初の学習でレベルも上がった回は、明かりを灯した出る順（2 秒）が終わってから 400ms 後にレベルの演出を始める", () => {
      renderHero({ levelUp: 5, streak: buildStreak() })

      act(() => vi.advanceTimersByTime(2000))
      expect(findSection().hasAttribute("data-completion-still")).toBe(true)
      expect(isLevelUpNoteHidden()).toBe(true)

      act(() => vi.advanceTimersByTime(399))
      expect(levelUpMotion.playLevelUpMotion).not.toHaveBeenCalled()
      act(() => vi.advanceTimersByTime(1))
      expect(isLevelUpNoteHidden()).toBe(false)
      expect(levelUpMotion.playLevelUpMotion).toHaveBeenCalledTimes(1)
    })

    it("その日の最初の学習でレベルも上がった回に、明かりが灯る途中で押して飛ばすと、待たずにレベルの演出を始める", () => {
      renderHero({ levelUp: 5, streak: buildStreak() })
      act(() => vi.advanceTimersByTime(1500))

      act(() => {
        fireEvent.pointerDown(window)
      })

      expect(isLevelUpNoteHidden()).toBe(false)
      expect(levelUpMotion.playLevelUpMotion).toHaveBeenCalledTimes(1)
    })

    it("その日の最初の学習でレベルも上がった回に、出る順が終わった後の待つ間に押すと、待たずにレベルの演出を始める", () => {
      renderHero({ levelUp: 5, streak: buildStreak() })
      act(() => vi.advanceTimersByTime(2100))
      expect(isLevelUpNoteHidden()).toBe(true)

      act(() => {
        fireEvent.pointerDown(window)
      })

      expect(isLevelUpNoteHidden()).toBe(false)
      expect(levelUpMotion.playLevelUpMotion).toHaveBeenCalledTimes(1)
    })

    it("連続日数が出る順（1.5 秒）の後に分かった回は、明かりを灯さないので、レベルの演出を待たせず、出した行を隠し直さない", () => {
      /**
       * レベルが 5 に上がった動かす完了の区画を、連続日数の報酬（streak）を差し替えて描く要素を作る
       */
      const buildLevelUpHeroWithStreak = (streak: StreakRewardSummary | null) => (
        <CompletionHero hasChime={false} isAnimated levelUp={5} reaction={CELEBRATE} streak={streak} wrongAnswers={null}>
          <CompletionStats footnote={null}>
            <CompletionStatCard format="count" label="正解" order={0} suffix=" / 4" tone="correct" value={3} />
          </CompletionStats>
        </CompletionHero>
      )
      const { rerender } = render(buildLevelUpHeroWithStreak(null))
      act(() => vi.advanceTimersByTime(1500))
      expect(isLevelUpNoteHidden()).toBe(false)
      act(() => vi.advanceTimersByTime(100))

      rerender(buildLevelUpHeroWithStreak(buildStreak()))
      act(() => vi.advanceTimersByTime(1))

      expect(readStreakLampPhase()).toBe("lit")
      expect(isLevelUpNoteHidden()).toBe(false)
      expect(levelUpMotion.playLevelUpMotion).toHaveBeenCalledTimes(1)
    })

    it("ナビの札（hud）のときは、出した直後からナビのレベルを止め、満ちた輪を動かすナビの札を渡し、はじける時刻に解いて、レベルが替わったときにふくらませる", () => {
      const chip = registerShownLevelChip()
      renderHero({ levelUp: 5, xpFlight: { earned: 9, target: "hud" } })
      expect(levelHudHold.isHeld()).toBe(true)

      act(() => vi.advanceTimersByTime(1500))
      expect(levelUpMotion.playLevelUpMotion.mock.lastCall?.[0].hudChip).toBe(chip)
      expect(levelHudHold.isHeld()).toBe(true)

      act(() => vi.advanceTimersByTime(360))
      expect(levelHudHold.isHeld()).toBe(false)
      expect(xpParticles.bumpXpChip).not.toHaveBeenCalled()
      levelHudHold.notifyShownValueChange()
      expect(xpParticles.bumpXpChip).toHaveBeenCalledWith(chip)
    })

    it("区画を押して飛ばすと、その後からレベルの演出を始める（同じ押下では演出を飛ばさない）", () => {
      renderHero({ levelUp: 5 })

      act(() => {
        fireEvent.pointerDown(window)
      })
      expect(levelUpMotion.playLevelUpMotion).toHaveBeenCalledTimes(1)
      expect(levelUpMotion.stopMotion).not.toHaveBeenCalled()

      act(() => {
        fireEvent.pointerDown(window)
      })
      expect(levelUpMotion.stopMotion).toHaveBeenCalledTimes(1)
    })

    it("レベルの演出は 1.5 秒で止めて最後の形にし、その後に押しても何もしない", () => {
      renderHero({ levelUp: 5 })
      act(() => vi.advanceTimersByTime(1500))

      act(() => vi.advanceTimersByTime(1499))
      expect(levelUpMotion.stopMotion).not.toHaveBeenCalled()
      act(() => vi.advanceTimersByTime(1))
      expect(levelUpMotion.stopMotion).toHaveBeenCalledTimes(1)

      act(() => {
        fireEvent.pointerDown(window)
      })
      expect(levelUpMotion.playLevelUpMotion).toHaveBeenCalledTimes(1)
      expect(isLevelUpNoteHidden()).toBe(false)
    })

    it("wrongAnswers を渡すと「間違えた N 問の解説を見る」を出し、押すと onShow を呼ぶ", () => {
      const onShow = vi.fn()
      renderHero({ wrongAnswers: { count: 3, onShow } })

      fireEvent.click(screen.getByRole("button", { name: "間違えた 3 問の解説を見る" }))

      expect(onShow).toHaveBeenCalledTimes(1)
    })

    it("狭い窓・低い窓では、ルミを小さくして見出しと一言の左に並べる", () => {
      renderHero()

      const header = screen.getByRole("heading", { name: "全問正解" }).parentElement?.parentElement
      const lumi = screen.getByRole("img", { name: CELEBRATE.alt }).closest("div.relative.mx-auto")
      expect(header?.contains(lumi ?? null)).toBe(true)
      expect(header?.className).toContain("cramped-window:flex")
      expect(lumi?.className).toContain("max-[360px]:size-12")
      expect(lumi?.className).toContain("cramped-window:min-[360px]:size-16")
    })

    it("見出しを句の単位で折り返すのは、狭い窓・低い窓だけにする", () => {
      renderHero()

      const headingClassNames = screen.getByRole("heading", { name: "全問正解" }).className.split(" ")
      expect(headingClassNames).toContain("cramped-window:[word-break:auto-phrase]")
      expect(headingClassNames).not.toContain("[word-break:auto-phrase]")
    })

    it("640px 以上の低い窓で区画の幅が 448px 以上のときは、得たものの札と、連続日数・レベル・間違えた問題の行を 2 列に並べ、札と見出しの行を左の端にそろえる", () => {
      renderHero({ isAnimated: false, levelUp: 5, streak: buildStreak(), wrongAnswers: { count: 1, onShow: vi.fn() } })

      const header = screen.getByRole("heading", { name: "全問正解" }).parentElement?.parentElement
      const statsColumn = screen.getByText("正解").closest("dl")?.parentElement?.parentElement
      const afterStatsColumn = screen.getByText("連続 5 日目").closest("div.flex-col")?.parentElement
      expect(findSection().className).toContain("@container")
      expect(statsColumn?.parentElement).toBe(afterStatsColumn?.parentElement)
      expect(statsColumn?.parentElement?.className).toContain("sm:cramped-window:@md:grid-cols-5")
      expect(statsColumn?.parentElement?.className).toContain("sm:cramped-window:@md:items-start")
      expect(statsColumn?.className).toContain("sm:cramped-window:@md:col-span-3")
      expect(afterStatsColumn?.className).toContain("sm:cramped-window:@md:col-span-2")
      expect(afterStatsColumn?.className).toContain("sm:cramped-window:@md:self-center")
      expect(header?.className).toContain("sm:cramped-window:@md:justify-start")
      expect(afterStatsColumn?.contains(screen.getByText(LEVEL_UP_TEXT))).toBe(true)
      expect(afterStatsColumn?.contains(screen.getByRole("button", { name: "間違えた 1 問の解説を見る" }))).toBe(true)
    })

    it("区画の右上の XP の札は、640px 未満の狭い窓・低い窓では、ルミの横の見出しと重ならないよう見出しの上の行に置く", () => {
      renderHeroWithXp({ earned: 10, target: "chip", totalAfter: 60 })

      const chipPlace = screen.getByText(/^累計 \d+ XP$/).closest("[aria-hidden]")
      expect(chipPlace?.className).toContain("absolute")
      expect(chipPlace?.className).toContain("cramped-window:max-sm:static")
    })
  })

  describe("異常系", () => {
    it("動かさないとき（開き直した結果）は、最初から最後の状態で、札は最後の値、音も鳴らさない", () => {
      renderHero({ hasChime: true, isAnimated: false })

      act(() => vi.advanceTimersByTime(2000))

      expect(findSection().hasAttribute("data-completion-still")).toBe(true)
      expect(readShownValue()).toBe("3 / 4")
      expect(playChime).not.toHaveBeenCalled()
    })

    it("hasChime でなければ鳴らさない", () => {
      renderHero()

      act(() => vi.advanceTimersByTime(2000))

      expect(playChime).not.toHaveBeenCalled()
    })

    it("連続日数が null と wrongAnswers が null なら、どちらも出さない", () => {
      renderHero()

      expect(screen.queryByText(/連続 \d+ 日目/)).toBeNull()
      expect(screen.queryByRole("button", { name: /間違えた/ })).toBeNull()
    })

    it("閉じたお祝いは、保存のし直しで連続日数がいったん消えて戻っても、もう一度出さない", () => {
      /**
       * 動かさず効果音なしの完了の区画を、連続日数の報酬（streak）を差し替えて描く要素を作る
       */
      const renderWithStreak = (streak: StreakRewardSummary | null) => (
        <CompletionHero hasChime={false} isAnimated={false} reaction={CELEBRATE} streak={streak} wrongAnswers={null}>
          <CompletionStats footnote={null}>
            <CompletionStatCard format="count" label="正解" order={0} suffix=" / 4" tone="correct" value={3} />
          </CompletionStats>
        </CompletionHero>
      )
      const milestone = buildStreak({ current: 7, milestone: 7 })
      const { rerender } = render(renderWithStreak(milestone))
      act(() => {
        fireEvent.keyDown(window, { key: "Escape" })
      })
      act(() => {
        fireEvent.keyDown(window, { key: "Escape" })
      })

      rerender(renderWithStreak(null))
      rerender(renderWithStreak(milestone))

      expect(screen.queryByText(MILESTONE_TEXT)).toBeNull()
    })

    it("保存のし直しで levelUp がいったん null になって戻っても、レベルの行を出し続け、演出と効果音を繰り返さない", () => {
      /**
       * 完了の区画を、上がった先のレベル（levelUp）を差し替えて描く要素を作る
       */
      const buildHeroWithLevelUp = (levelUp: number | null) => (
        <CompletionHero hasChime={false} isAnimated levelUp={levelUp} reaction={CELEBRATE} streak={null} wrongAnswers={null}>
          <CompletionStats footnote={null}>
            <CompletionStatCard format="count" label="正解" order={0} suffix=" / 4" tone="correct" value={3} />
          </CompletionStats>
        </CompletionHero>
      )
      const { rerender } = render(buildHeroWithLevelUp(5))
      act(() => vi.advanceTimersByTime(3000))

      rerender(buildHeroWithLevelUp(null))
      expect(isLevelUpNoteHidden()).toBe(false)
      rerender(buildHeroWithLevelUp(5))
      act(() => vi.advanceTimersByTime(3000))

      expect(isLevelUpNoteHidden()).toBe(false)
      expect(levelUpMotion.playLevelUpMotion).toHaveBeenCalledTimes(1)
      expect(playLevelUp).toHaveBeenCalledTimes(1)
    })

    it("粒が飛んでいる間に押すと、粒を消してナビの札の止めを解き、ナビの札の累計が替わってもふくらませない", () => {
      registerShownHudChip()
      renderHeroWithXp({ earned: 9, target: "hud" })
      act(() => vi.advanceTimersByTime(900))

      act(() => {
        fireEvent.pointerDown(window)
      })

      expect(xpParticles.cancelFlight).toHaveBeenCalledTimes(1)
      expect(xpHudHold.isHeld()).toBe(false)
      xpHudHold.notifyShownValueChange()
      expect(xpParticles.bumpXpChip).not.toHaveBeenCalled()
    })

    it("区画の右上の札は、飛ばす前に押すと粒を飛ばさずに新しい累計にする", () => {
      renderHeroWithXp({ earned: 9, target: "chip", totalAfter: 26 })

      act(() => {
        fireEvent.pointerDown(window)
      })
      act(() => vi.advanceTimersByTime(2000))

      expect(screen.getByText("累計 26 XP")).toBeTruthy()
      expect(xpParticles.flyXpParticles).not.toHaveBeenCalled()
    })

    it("動きを減らす設定では粒を飛ばさず、札は最初から新しい累計で、ナビの札も止めない", () => {
      stubReducedMotion(true)
      registerShownHudChip()
      renderHeroWithXp({ earned: 9, target: "hud" })
      expect(xpHudHold.isHeld()).toBe(false)
      cleanup()
      renderHeroWithXp({ earned: 9, target: "chip", totalAfter: 26 })

      expect(screen.getByText("累計 26 XP")).toBeTruthy()
      act(() => vi.advanceTimersByTime(2000))
      expect(xpParticles.flyXpParticles).not.toHaveBeenCalled()
    })

    it("ナビに描かれた XP の札が無いときは、飛ばす時刻に粒を飛ばさずに止めを解く", () => {
      renderHeroWithXp({ earned: 9, target: "hud" })

      act(() => vi.advanceTimersByTime(820))

      expect(xpParticles.flyXpParticles).not.toHaveBeenCalled()
      expect(xpHudHold.isHeld()).toBe(false)
    })

    it("得た XP の数がほかの要素（張り付く区画・ナビ）に覆われていれば、粒を飛ばさずに区画の右上の札をふくらませて新しい累計にする", () => {
      stubElementAtPoint(false)
      renderHeroWithXp({ earned: 9, target: "chip", totalAfter: 26 })

      act(() => vi.advanceTimersByTime(820))

      expect(xpParticles.flyXpParticles).not.toHaveBeenCalled()
      expect(xpParticles.bumpXpChip).toHaveBeenCalledWith(screen.getByText("累計 26 XP").parentElement)
    })

    it("ナビの札へ飛ばすときに得た XP の数が覆われていれば、粒を飛ばさずに止めを解き、ナビの札の累計が替わったときにふくらませる", () => {
      stubElementAtPoint(false)
      const chip = registerShownHudChip()
      renderHeroWithXp({ earned: 9, target: "hud" })

      act(() => vi.advanceTimersByTime(820))

      expect(xpParticles.flyXpParticles).not.toHaveBeenCalled()
      expect(xpHudHold.isHeld()).toBe(false)
      xpHudHold.notifyShownValueChange()
      expect(xpParticles.bumpXpChip).toHaveBeenCalledWith(chip)
    })

    it("得た XP が飛ばし始める時刻（820ms）を過ぎてから分かったら、粒を飛ばさずに新しい累計にする", () => {
      const { rerender } = renderHeroWithXp({ earned: 0, target: "chip", totalAfter: 17 })
      act(() => vi.advanceTimersByTime(900))

      rerender(buildHeroWithXp({ earned: 9, target: "chip", totalAfter: 26 }))
      act(() => vi.advanceTimersByTime(2000))

      expect(xpParticles.flyXpParticles).not.toHaveBeenCalled()
      expect(screen.getByText("累計 26 XP")).toBeTruthy()
    })

    it("得た XP が 0 なら、粒を飛ばさず札も止めない", () => {
      renderHeroWithXp({ earned: 0, target: "chip", totalAfter: 17 })

      act(() => vi.advanceTimersByTime(2000))

      expect(screen.getByText("累計 17 XP")).toBeTruthy()
      expect(xpParticles.flyXpParticles).not.toHaveBeenCalled()
    })

    it("明かりが灯る途中で押すと、灯った形にしてナビの連続学習日数の札の止めを解き、札に出す値が替わっても札の明かりを灯さない", () => {
      registerShownHudChip(streakHudHold)
      renderHero({ streak: buildStreak() })
      act(() => vi.advanceTimersByTime(1500))
      expect(readStreakLampPhase()).toBe("lighting")

      act(() => {
        fireEvent.pointerDown(window)
      })

      expect(readStreakLampPhase()).toBe("lit")
      expect(streakHudHold.isHeld()).toBe(false)
      streakHudHold.notifyShownValueChange()
      expect(lightStreakChip).not.toHaveBeenCalled()
    })

    it("動きを減らす設定では、最初から灯った明かりと今の日数で出し、ナビの連続学習日数の札を止めず、1.5 秒で最後の状態にする", () => {
      stubReducedMotion(true)
      renderHero({ streak: buildStreak() })

      expect(readStreakLampPhase()).toBe("lit")
      expect(streakHudHold.isHeld()).toBe(false)
      act(() => vi.advanceTimersByTime(1500))
      expect(findSection().hasAttribute("data-completion-still")).toBe(true)
    })

    it("連続日数が灯し始める時刻（1400ms）を過ぎてから分かったら、灯す動きにせず灯った形で出し、ナビの札も止めたままにせず、1.5 秒で最後の状態にする", () => {
      const { rerender } = render(buildHeroWithStreak(null))
      act(() => vi.advanceTimersByTime(1450))

      rerender(buildHeroWithStreak(buildStreak()))
      act(() => vi.advanceTimersByTime(1))

      expect(readStreakLampPhase()).toBe("lit")
      expect(streakHudHold.isHeld()).toBe(false)

      // 灯さないので、出る順は明かりの無い回と同じ 1.5 秒で終える
      act(() => vi.advanceTimersByTime(48))
      expect(findSection().hasAttribute("data-completion-still")).toBe(false)
      act(() => vi.advanceTimersByTime(1))
      expect(findSection().hasAttribute("data-completion-still")).toBe(true)
    })

    it("明かりが灯る途中で区画を外す（頁を移る）と、ナビの連続学習日数の札の止めを解く", () => {
      const { unmount } = renderHero({ streak: buildStreak() })
      act(() => vi.advanceTimersByTime(1500))
      expect(streakHudHold.isHeld()).toBe(true)

      unmount()

      expect(streakHudHold.isHeld()).toBe(false)
    })

    it("動かさないとき（開き直した結果）は、灯った明かりと今の日数で出す", () => {
      renderHero({ isAnimated: false, streak: buildStreak() })

      expect(readStreakLampPhase()).toBe("lit")
      expect(streakHudHold.isHeld()).toBe(false)
    })

    it("レベルの演出の途中に押すと、動きを止めて最後の形にし、はじける前なら効果音を鳴らさず、ナビのレベルの止めを解いてもふくらませない", () => {
      registerShownLevelChip()
      renderHero({ levelUp: 5, xpFlight: { earned: 9, target: "hud" } })
      act(() => vi.advanceTimersByTime(1600))

      act(() => {
        fireEvent.keyDown(window, { key: "Enter" })
      })

      expect(levelUpMotion.stopMotion).toHaveBeenCalledTimes(1)
      expect(levelHudHold.isHeld()).toBe(false)
      act(() => vi.advanceTimersByTime(2000))
      expect(playLevelUp).not.toHaveBeenCalled()
      levelHudHold.notifyShownValueChange()
      expect(xpParticles.bumpXpChip).not.toHaveBeenCalled()
    })

    it("はじけた後に節目のお祝いが出て行が隠れ、お祝いを閉じて行がまた出ても、効果音は 1 回だけ鳴らす", () => {
      /**
       * レベルが 5 に上がった完了の区画を、連続日数の報酬（streak）を差し替えて描く要素を作る
       */
      const buildHeroWithStreak = (streak: StreakRewardSummary | null) => (
        <CompletionHero hasChime={false} isAnimated levelUp={5} reaction={CELEBRATE} streak={streak} wrongAnswers={null}>
          <CompletionStats footnote={null}>
            <CompletionStatCard format="count" label="正解" order={0} suffix=" / 4" tone="correct" value={3} />
          </CompletionStats>
        </CompletionHero>
      )
      const { rerender } = render(buildHeroWithStreak(null))
      act(() => vi.advanceTimersByTime(1500))
      act(() => vi.advanceTimersByTime(400))
      expect(playLevelUp).toHaveBeenCalledTimes(1)

      rerender(buildHeroWithStreak(buildStreak({ current: 7, milestone: 7 })))
      expect(isLevelUpNoteHidden()).toBe(true)
      act(() => vi.advanceTimersByTime(2000))
      act(() => vi.advanceTimersByTime(2000))

      expect(isLevelUpNoteHidden()).toBe(false)
      expect(playLevelUp).toHaveBeenCalledTimes(1)
    })

    it("キーを押し続けた反復の keydown では、レベルの演出を止めない", () => {
      renderHero({ levelUp: 5 })
      act(() => vi.advanceTimersByTime(1500))

      act(() => {
        fireEvent.keyDown(window, { key: "Enter", repeat: true })
      })

      expect(levelUpMotion.stopMotion).not.toHaveBeenCalled()
    })

    it("動きを減らす設定では、ナビのレベルを止めず、番が来たら動かさずに見せて効果音を 1 回鳴らす", () => {
      stubReducedMotion(true)
      registerShownLevelChip()
      renderHero({ levelUp: 5, xpFlight: { earned: 9, target: "hud" } })
      expect(levelHudHold.isHeld()).toBe(false)

      act(() => vi.advanceTimersByTime(1499))
      expect(playLevelUp).not.toHaveBeenCalled()
      act(() => vi.advanceTimersByTime(1))
      expect(isLevelUpNoteHidden()).toBe(false)
      expect(playLevelUp).toHaveBeenCalledTimes(1)
      act(() => vi.advanceTimersByTime(3000))
      expect(playLevelUp).toHaveBeenCalledTimes(1)
      expect(levelUpMotion.playLevelUpMotion).not.toHaveBeenCalled()
    })

    it("動きを減らす設定では、その日の最初の学習の回でも、出る順の終わり（1.5 秒）に待たずにレベルの行を見せる", () => {
      stubReducedMotion(true)
      renderHero({ levelUp: 5, streak: buildStreak() })

      act(() => vi.advanceTimersByTime(1499))
      expect(isLevelUpNoteHidden()).toBe(true)
      act(() => vi.advanceTimersByTime(1))
      expect(isLevelUpNoteHidden()).toBe(false)
      expect(playLevelUp).toHaveBeenCalledTimes(1)
    })

    it("動かさないとき（開き直した結果）は、レベルの行を最初から見せ、演出も効果音も出さない", () => {
      renderHero({ isAnimated: false, levelUp: 5 })

      act(() => vi.advanceTimersByTime(3000))

      expect(isLevelUpNoteHidden()).toBe(false)
      expect(levelUpMotion.playLevelUpMotion).not.toHaveBeenCalled()
      expect(playLevelUp).not.toHaveBeenCalled()
    })

    it("levelUp が null なら、レベルの行を出さず、ナビのレベルも止めない", () => {
      renderHero({ xpFlight: { earned: 9, target: "hud" } })

      expect(screen.queryByText(/レベル \d+ に上がりました/)).toBeNull()
      expect(levelHudHold.isHeld()).toBe(false)
    })

    it("その日 2 回目なら、節目が返っても連続日数・1 行・お祝いを出さない", () => {
      renderHero({ isAnimated: false, streak: buildStreak({ current: 7, isFirstOfDay: false, milestone: 7 }) })

      expect(screen.queryByText(/連続 \d+ 日目/)).toBeNull()
      expect(screen.queryByText("連続 7 日の節目です")).toBeNull()
      expect(screen.queryByText(MILESTONE_TEXT)).toBeNull()
    })
  })
})
