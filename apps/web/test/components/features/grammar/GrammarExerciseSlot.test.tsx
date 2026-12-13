import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import type { GrammarPublicExercise } from "@repo/api-schema"

import { GrammarExerciseSlot } from "@/components/features/grammar/GrammarExerciseSlot"
import { GUEST_LEARNER_ID, orderChoices } from "@/features/grammar/choice-order"

const CHOICE: Extract<GrammarPublicExercise, { type: "choice" }> = {
  choices: ["throws", "is thrown", "is throwing", "has thrown"],
  context_ja: null,
  hint_ja: null,
  key: "passive-voice.basics.error-thrown",
  prompt_ja: "空所に入る最も適切なものを選んでください。",
  sentence: "If the file cannot be found, an error ____.",
  source: "docs",
  type: "choice",
}

const SIGN_IN_HREF = "/sign-in?redirect=%2Fgrammar%2Fpassive-voice%2Fbasics%23exercises"

describe("GrammarExerciseSlot", () => {
  describe("正常系", () => {
    it("見出しの行を解答中と同じ形（1 / 問題の数と XP の案内）にし、見本の 4 択をログインしていない人の並び（GUEST_LEARNER_ID）で出して、答える代わりにログインへ案内する", () => {
      render(<GrammarExerciseSlot exerciseCount={3} sampleExercise={CHOICE} signInHref={SIGN_IN_HREF} />)

      const expectedChoices = orderChoices({ choiceCount: 4, exerciseKey: CHOICE.key, learnerId: GUEST_LEARNER_ID }).map(choiceIndex => CHOICE.choices[choiceIndex])
      expect(screen.getByText("1 / 3")).toBeTruthy()
      expect(screen.getByText("全問に答えて完了すると XP がもらえます")).toBeTruthy()
      expect(screen.getByRole("heading", { name: CHOICE.prompt_ja })).toBeTruthy()
      expect(screen.getAllByRole("button").map(button => button.textContent)).toEqual(expectedChoices.map((choice, position) => `${String.fromCharCode(65 + position)} ${choice}`))
      expect(screen.getByRole("link", { name: "ログインして答える" }).getAttribute("href")).toBe(SIGN_IN_HREF)
    })

    it("選択肢を選ぶと選んだ印が付くが、答えは送らない（答える場所はログインのリンクだけ）", async () => {
      render(<GrammarExerciseSlot exerciseCount={3} sampleExercise={CHOICE} signInHref={SIGN_IN_HREF} />)

      await userEvent.click(screen.getByRole("button", { name: /is thrown/ }))

      expect(screen.getByRole("button", { name: /is thrown/ }).getAttribute("aria-pressed")).toBe("true")
      expect(screen.queryByRole("button", { name: /答える/ })).toBeNull()
    })
  })

  describe("異常系", () => {
    it("見本の 4 択が無ければ、問題の数とログインのリンクだけを出す", () => {
      render(<GrammarExerciseSlot exerciseCount={3} sampleExercise={null} signInHref={SIGN_IN_HREF} />)

      expect(screen.getByText("3 問")).toBeTruthy()
      expect(screen.queryAllByRole("button")).toHaveLength(0)
      expect(screen.getByRole("link", { name: "ログインして答える" })).toBeTruthy()
    })
  })
})
