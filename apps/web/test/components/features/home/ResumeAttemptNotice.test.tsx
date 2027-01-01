import { render, screen, within } from "@testing-library/react"

import { ResumeAttemptNotice } from "@/components/features/home/ResumeAttemptNotice"
import { writeAttemptProgress } from "@/features/attempt/attempt-progress"
import { describeResumableAttempt } from "@/features/home/home-state"

const NOTICE = describeResumableAttempt({ attemptId: 42, questionCount: 4, remainingMs: 5 * 60 * 60 * 1000, title: "Responding to events" })

describe("ResumeAttemptNotice", () => {
  afterEach(() => {
    window.localStorage.clear()
  })

  describe("正常系", () => {
    it("挑戦中の読解の題と期限までの残りを出し、副のボタンでその挑戦に戻す", () => {
      render(<ResumeAttemptNotice notice={NOTICE} variant="panel" />)

      const notice = screen.getByRole("region", { name: "挑戦中の読解" })
      expect(within(notice).getByText("「Responding to events」")).toBeTruthy()
      expect(within(notice).getByText("期限まであと 5 時間")).toBeTruthy()
      expect(within(notice).getByRole("link", { name: "続きを解く" }).getAttribute("href")).toBe("/attempts/42")
    })

    it("題のバッククォートで囲んだ英語はコードの見た目にし、バッククォートを出さない", () => {
      const notice = describeResumableAttempt({ attemptId: 42, questionCount: 3, remainingMs: 5 * 60 * 60 * 1000, title: "Use `CORSMiddleware`" })
      render(<ResumeAttemptNotice notice={notice} variant="panel" />)

      const region = screen.getByRole("region", { name: "挑戦中の読解" })
      expect(within(region).getByText("CORSMiddleware").tagName).toBe("CODE")
      expect(region.textContent).toContain("「Use CORSMiddleware」")
      expect(region.textContent).not.toContain("`")
    })

    it("端末に途中経過があれば、答えた数と設問の数を出す", () => {
      writeAttemptProgress(42, { answers: { 1: 0, 2: 1 }, elapsedSeconds: 60, translatedBlockIndexes: [], wordLookups: [] })

      render(<ResumeAttemptNotice notice={NOTICE} variant="card-footer" />)

      expect(screen.getByText("回答 2 / 4")).toBeTruthy()
    })
  })

  describe("異常系", () => {
    it("途中経過が無い（別の端末で始めた）ときは、回答の数を出さない", () => {
      render(<ResumeAttemptNotice notice={NOTICE} variant="card-footer" />)

      expect(screen.queryByText(/^回答/)).toBeNull()
    })
  })
})
