import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import type { GetTrialPassageResponse } from "@repo/api-schema"

import { TrialScreen } from "@/components/features/trial/TrialScreen"

vi.mock("@/app/try/actions", () => ({ gradeTrialPassageAction: vi.fn() }))
vi.mock("@/features/auth/auth.actions", () => ({ startGitHubOAuthAction: vi.fn() }))

const TRIAL: GetTrialPassageResponse = {
  attribution: {
    commit_sha: null,
    license_spdx: "MIT",
    license_url: "https://opensource.org/licenses/MIT",
    page_url: "https://duckdb.org/docs/sql/indexes",
    permalink_url: null,
    retrieved_at: "2026-10-01T00:00:00.000Z",
    source_kind: "docs",
    source_name: "DuckDB",
  },
  blocks: [
    {
      lang: null,
      paragraph_number: 1,
      segments: [
        { can_look_up: false, kind: "word", text: "Updates" },
        { kind: "space", text: " " },
        { can_look_up: false, kind: "word", text: "fail" },
      ],
      text: "Updates fail",
      translation_ja: "更新が失敗する",
      type: "paragraph",
    },
  ],
  glossary: [],
  passage: { id: 3944, difficulty: 2, is_published: true, title: "Constraint Checking in `UPDATE` Statements", word_count: 2 },
  questions: [
    {
      id: 11,
      choices: ["A `[CHANGE]` note is added.", "The version goes up.", "The repository moves.", "The release is skipped."],
      choices_ja: ["`[CHANGE]` の印を付ける。", "バージョンが上がる。", "リポジトリが移る。", "リリースを飛ばす。"],
      order_index: 0,
      prompt: "Why does the example `UPDATE` fail?",
      prompt_ja: "例の `UPDATE` が失敗するのはなぜですか。",
      type: "detail",
    },
  ],
}

describe("TrialScreen", () => {
  describe("正常系", () => {
    it("題と、問い・選択肢とその和訳のバッククォートで囲んだ英語はコードの見た目にし、バッククォートを出さない", async () => {
      const user = userEvent.setup()
      render(<TrialScreen trial={TRIAL} />)

      await user.click(screen.getByRole("button", { name: "設問の和訳を表示" }))

      expect(screen.getAllByText("UPDATE").map(element => element.tagName)).toEqual(["CODE", "CODE", "CODE"])
      expect(screen.getAllByText("[CHANGE]").map(element => element.tagName)).toEqual(["CODE", "CODE"])
      expect(document.body.textContent).not.toContain("`")
    })
  })
})
