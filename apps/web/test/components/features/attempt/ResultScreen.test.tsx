import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { ReactNode } from "react"

import type { SubmittedAttempt } from "@repo/api-schema"

import { ResultScreen } from "@/components/features/attempt/ResultScreen"
import type { ReadAloudPlayback } from "@/components/features/read-aloud/use-read-aloud"

// 音声を取りに行かず、準備ができた読み上げを、描くたびに同じ参照で返す。playback はテストごとに替える（既定は止まっている）
const { readAloud } = vi.hoisted(() => ({
  readAloud: {
    availability: "ready",
    pause: vi.fn(),
    playback: null as ReadAloudPlayback | null,
    playBlock: vi.fn(),
    progress: 0,
    rate: 1,
    reading: null,
    setRate: vi.fn(),
    stop: vi.fn(),
    togglePlay: vi.fn(),
  },
}))
vi.mock("@/components/features/read-aloud/use-read-aloud", () => ({ useReadAloud: () => readAloud }))

// 完了の区画の動き・効果音は、読み上げのバーの置き方と関わらない
vi.mock("@/components/features/learning-reward/CompletionHero", () => ({ CompletionHero: ({ children }: { children: ReactNode }) => <div>{children}</div> }))
vi.mock("@/components/features/learning-reward/CompletionStats", () => ({
  CompletionStatCard: () => null,
  CompletionStats: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))

const RESULT: SubmittedAttempt = {
  id: 159,
  attribution: {
    commit_sha: null,
    license_spdx: "CC-BY-4.0",
    license_url: "https://creativecommons.org/licenses/by/4.0/",
    page_url: "https://react.dev/learn/responding-to-events",
    permalink_url: null,
    retrieved_at: "2026-10-01T00:00:00.000Z",
    source_kind: "docs",
    source_name: "React Docs",
  },
  blocks: [
    {
      lang: null,
      paragraph_number: 1,
      segments: [
        { can_look_up: true, kind: "word", text: "React" },
        { kind: "space", text: " " },
        { can_look_up: true, kind: "word", text: "responds" },
      ],
      text: "React responds",
      translation_ja: "React は応答する",
      type: "paragraph",
    },
  ],
  correct_count: 1,
  elapsed_seconds: 120,
  glossary: [],
  is_overtime: false,
  listened_block_count: 0,
  passage: { id: 1, difficulty: 1, is_published: true, title: "Responding to events", word_count: 2 },
  question_count: 1,
  questions: [
    {
      id: 11,
      choices: ["It retries the request.", "It drops the request.", "It logs the error.", "It stops the server."],
      choices_ja: null,
      correct_choice_index: 0,
      evidence: null,
      explanation_ja: "本文の 1 文目に書かれている。",
      is_answer_key_changed: false,
      is_correct: true,
      order_index: 0,
      prompt: "What does the client do when the token expires?",
      prompt_ja: null,
      selected_choice_index: 0,
      type: "detail",
    },
  ],
  rewards: {
    level_up: null,
    path: { completed_tiles: [] },
    streak: { current: 1, earned_rescue: false, is_first_of_day: false, milestone: null, rescued_dates: [] },
    weekly_mission: null,
    xp: { breakdown: [], earned: 10 },
  },
  started_at: "2026-12-31T00:00:00.000Z",
  status: "submitted",
  study_date: "2026-12-31",
  submitted_at: "2026-12-31T00:02:00.000Z",
  time_limit_seconds: 600,
  translated_block_count: 0,
  translated_question_count: 0,
  word_lookup_count: 0,
  word_lookups: [],
  words_per_minute: 1,
}

/**
 * 設問 1 問の結果画面を、学習履歴から開いた（提出の直後でない）、読み上げの Pro の使い方が無い人の画面として描く
 */
const renderScreen = () => render(
  <ResultScreen
    isJustSubmitted={false}
    readAloudEntitlements={{ can_change_playback_rate: false, can_follow_highlight: false, can_play_by_paragraph: false }}
    result={RESULT}
    xpTotal={null}
  />,
)

/**
 * 名前が name のボタンを含む、読み上げのバーの外側（張り付かせる箱）を返す
 */
const findReadAloudDock = (name: string) => screen.getByRole("button", { name }).closest(".sticky")

describe("ResultScreen", () => {
  beforeEach(() => {
    readAloud.playback = null
  })

  describe("正常系", () => {
    it("上のバーの題と、開いた設問の問い・選択肢・その和訳・解説のバッククォートで囲んだ英語はコードの見た目にし、バッククォートを出さない", async () => {
      const user = userEvent.setup()
      const [question] = RESULT.questions
      render(
        <ResultScreen
          isJustSubmitted={false}
          readAloudEntitlements={{ can_change_playback_rate: false, can_follow_highlight: false, can_play_by_paragraph: false }}
          result={{
            ...RESULT,
            passage: { ...RESULT.passage, title: "Constraint Checking in `UPDATE` Statements" },
            questions: [{
              ...question,
              choices: ["A `[CHANGE]` note is added.", "The version goes up.", "The repository moves.", "The release is skipped."],
              choices_ja: ["`[CHANGE]` の印を付ける。", "バージョンが上がる。", "リポジトリが移る。", "リリースを飛ばす。"],
              explanation_ja: "`DELETE` の後に `INSERT` が続きます。",
              prompt: "Why does the example `UPDATE` fail?",
              prompt_ja: "例の `UPDATE` が失敗するのはなぜですか。",
            }],
          }}
          xpTotal={null}
        />,
      )

      await user.click(screen.getByRole("button", { name: /^Q1/ }))
      await user.click(screen.getByRole("button", { name: "設問の和訳を表示" }))

      expect(screen.getAllByText("UPDATE").map(element => element.tagName)).toEqual(["CODE", "CODE", "CODE"])
      expect(screen.getAllByText("[CHANGE]").map(element => element.tagName)).toEqual(["CODE", "CODE"])
      expect(screen.getByText("DELETE").tagName).toBe("CODE")
      expect(document.body.textContent).not.toContain("`")
    })

    it("読み上げが止まっている間は、1024px 未満の高さ 500px 以下だけ読み上げのバーを張り付かせず本文の後に置く", () => {
      renderScreen()

      const classNames = findReadAloudDock("全文を読み上げ")?.className.split(" ") ?? []
      expect(classNames).toContain("max-lg:short-window:static")
      expect(classNames).not.toContain("short-window:static")
    })

    it("全文を読み上げている間は、1024px 未満の高さ 500px 以下でも読み上げのバーを張り付かせ、どこを読んでいても止められる", () => {
      readAloud.playback = { blockIndex: 0, isPlaying: true, mode: "all", partIndex: 0, wordIndex: -1 }
      renderScreen()

      const classNames = findReadAloudDock("読み上げを停止")?.className.split(" ") ?? []
      expect(classNames).toContain("sticky")
      expect(classNames).not.toContain("max-lg:short-window:static")
    })

    it("読み上げを一時停止している間も、止めるまでは 1024px 未満の高さ 500px 以下で読み上げのバーを張り付かせる", () => {
      readAloud.playback = { blockIndex: 0, isPlaying: false, mode: "all", partIndex: 0, wordIndex: 3 }
      renderScreen()

      const classNames = findReadAloudDock("読み上げを停止")?.className.split(" ") ?? []
      expect(classNames).not.toContain("max-lg:short-window:static")
    })

    it("1024px 以上は、読み上げのバーの下の本文の列の余白（20px）を `canvas` の地で埋め、裏の本文の行をバーの下に見せない", () => {
      renderScreen()

      const classNames = findReadAloudDock("全文を読み上げ")?.className.split(" ") ?? []
      expect(classNames).toEqual(expect.arrayContaining(["lg:after:absolute", "lg:after:top-full", "lg:after:h-5"]))
      expect(screen.getByRole("main").className.split(" ")).toContain("pb-5")
    })

    it("1024px 以上は、読み上げのバーの下の角の丸みの外に裏の本文の字の端が見えないよう、バーの裏の下端を丸みの高さだけ `canvas` の地で塗り、1024px 未満（下の区画の淡い地がかかる）は塗らない", () => {
      renderScreen()

      const classNames = findReadAloudDock("全文を読み上げ")?.className.split(" ") ?? []
      expect(classNames).toEqual(expect.arrayContaining(["lg:bg-clip-content", "lg:bg-[linear-gradient(to_top,var(--color-canvas)_var(--radius-xl),transparent_var(--radius-xl))]"]))
      expect(classNames.filter(className => className.includes("bg-") && !className.startsWith("lg:"))).toEqual([])
    })

    it("段落ごとに読み上げられない人が段落の読み上げを押して Pro の案内を開いている間は、読み上げが止まっていても 1024px 未満の高さ 500px 以下で読み上げのバーを張り付かせ、案内を押した段落のそばに出す", async () => {
      const user = userEvent.setup()
      renderScreen()

      await user.click(screen.getAllByRole("button", { name: "この段落を読み上げ" })[0])

      const classNames = findReadAloudDock("全文を読み上げ")?.className.split(" ") ?? []
      expect(classNames).toContain("sticky")
      expect(classNames).not.toContain("max-lg:short-window:static")
    })
  })
})
