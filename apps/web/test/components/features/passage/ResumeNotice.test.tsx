import { render, screen } from "@testing-library/react"
import { renderToString } from "react-dom/server"

import { ResumeNotice } from "@/components/features/passage/ResumeNotice"
import { ATTEMPT_PROGRESS_KEY_PREFIX } from "@/features/attempt/attempt-progress"

const PROPS = {
  attemptId: 159,
  canStart: true,
  expiresAt: "2026-12-05T03:00:00.000Z",
  questionCount: 4,
  serverNow: "2026-12-04T04:00:00.000Z",
  timeLimitSeconds: 360,
}

describe("ResumeNotice", () => {
  afterEach(() => {
    localStorage.clear()
  })

  describe("正常系", () => {
    it("残り時間と回答数を端末の途中経過から、期限までの時間をサーバーの時刻から出す", () => {
      localStorage.setItem(`${ATTEMPT_PROGRESS_KEY_PREFIX}159`, JSON.stringify({
        answers: { 239: 0, 240: 1 },
        elapsedSeconds: 108,
        translatedBlockIndexes: [],
        version: 1,
        wordLookups: [],
      }))

      render(<ResumeNotice {...PROPS} />)

      expect(screen.getByText("前回の続きから再開できます。")).not.toBeNull()
      expect(screen.getByText("残り 4:12、回答 2 / 4。")).not.toBeNull()
      expect(screen.getByText("あと 23 時間で期限切れになります。").className).not.toContain("text-warning")
    })

    it("サーバーの描画では、端末の途中経過を読まずに期限までの時間だけを出す", () => {
      const html = renderToString(<ResumeNotice {...PROPS} />)

      expect(html).toContain("あと 23 時間で期限切れになります。")
      expect(html).not.toContain("残り")
    })

    it("期限まで 1 時間を切ったら、期限の文を警告の色にする（59 分。境界値）", () => {
      render(<ResumeNotice {...PROPS} expiresAt="2026-12-04T04:59:00.000Z" />)

      expect(screen.getByText("あと 1 時間以内に期限切れになります。").className).toContain("text-warning")
    })
  })

  describe("異常系", () => {
    it("公開を終えた問題では、新しく始められないことを添える", () => {
      render(<ResumeNotice {...PROPS} canStart={false} />)

      expect(screen.getByText("この問題は公開を終了しています。この挑戦は再開して提出できますが、新しく始めることはできません。")).not.toBeNull()
    })
  })
})
