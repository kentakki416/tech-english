import { act, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { ComponentProps } from "react"

import type { InProgressAttempt } from "@repo/api-schema"

import type { SubmitAttemptActionResult } from "@/app/attempts/[id]/actions"
import { SolvingScreen } from "@/components/features/attempt/SolvingScreen"
import type { ReadAloudPlayback } from "@/components/features/read-aloud/use-read-aloud"

type SubmitAttemptAction = ComponentProps<typeof SolvingScreen>["submitAction"]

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

const ATTEMPT: InProgressAttempt = {
  id: 160,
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
  expires_at: "2026-12-31T12:00:00.000Z",
  glossary: [],
  passage: { id: 1, difficulty: 1, is_published: true, title: "Responding to events", word_count: 2 },
  questions: [
    {
      id: 11,
      choices: ["It retries the request.", "It drops the request.", "It logs the error.", "It stops the server."],
      choices_ja: null,
      order_index: 0,
      prompt: "What does the client do when the token expires?",
      prompt_ja: null,
      type: "detail",
    },
  ],
  server_now: "2026-12-31T00:00:00.000Z",
  started_at: "2026-12-31T00:00:00.000Z",
  status: "in_progress",
  time_limit_seconds: 600,
}

const ALL_ANSWERED_ANNOUNCEMENT = "全問に答えました。「提出する」か ⌘ + Enter で提出できます"

const SUBMIT_FAILED_MESSAGE = "提出できませんでした。時間をおいて再度お試しください。"

/**
 * 設問 1 問の挑戦の解答画面を、読み上げの Pro の使い方（速さの変更・追いかけ・段落の再生）が無い人の画面として描く
 */
const renderScreen = (submitAction: SubmitAttemptAction = vi.fn()) => render(
  <SolvingScreen
    attempt={ATTEMPT}
    readAloudEntitlements={{ can_change_playback_rate: false, can_follow_highlight: false, can_play_by_paragraph: false }}
    submitAction={submitAction}
  />,
)

/**
 * 名前が name のボタンを含む、読み上げのバーの外側（張り付かせる箱）を返す
 */
const findReadAloudDock = (name: string) => screen.getByRole("button", { name }).closest(".sticky")

/**
 * 結果を渡すまで返らない提出の action で解答画面を描き、全問に答えてから、上部バーか開いた設問のシート（isFromSheet）の「提出する」を Enter で押して確認なしの提出中にする。
 * 押した「提出する」・action に結果を渡す finishSubmission・user を返す
 */
const submitAllAnsweredAndKeepPending = async ({ isFromSheet }: { isFromSheet: boolean }) => {
  const finishSubmission = vi.fn<(result: SubmitAttemptActionResult) => void>()
  const submitAction = vi.fn(async () => new Promise<SubmitAttemptActionResult>(resolve => finishSubmission.mockImplementation(resolve)))
  const user = userEvent.setup()
  renderScreen(submitAction)
  // シートの「提出する」は、シートを開いている間だけ描く
  if (isFromSheet) await user.click(screen.getByRole("button", { name: /Q1 を開く$/ }))
  const [firstChoice] = screen.getAllByRole("button", { name: /It retries the request\./ })
  await user.click(firstChoice)
  // 上部バーの「提出する」が DOM で先、シートの「提出する」が後
  const submitButtons = screen.getAllByRole("button", { name: "提出する" })
  const submitButton = isFromSheet ? submitButtons[1] : submitButtons[0]
  act(() => submitButton.focus())
  await user.keyboard("{Enter}")
  expect(submitAction).toHaveBeenCalledTimes(1)
  return { finishSubmission, submitButton, user }
}

/**
 * 提出中に押せなくなった「提出する」からフォーカスが body に落ちる、ブラウザの動きを再現する。「全文訳」にフォーカスを移してから外し、body に落ちたことを確かめる
 */
const dropFocusToBody = () => {
  const allTranslationsButton = screen.getByRole("button", { name: "全文訳" })
  // jsdom は押せなくなったボタンからフォーカスを外さず、押せないボタンの blur() も何もしないので、押せるボタンを経由する
  act(() => allTranslationsButton.focus())
  act(() => allTranslationsButton.blur())
  expect(document.activeElement).toBe(document.body)
}

describe("SolvingScreen", () => {
  beforeEach(() => {
    readAloud.playback = null
  })

  describe("正常系", () => {
    it("上のバーの題のバッククォートで囲んだ英語はコードの見た目にし、バッククォートを出さない", () => {
      render(
        <SolvingScreen
          attempt={{ ...ATTEMPT, passage: { ...ATTEMPT.passage, title: "Constraint Checking in `UPDATE` Statements" } }}
          readAloudEntitlements={{ can_change_playback_rate: false, can_follow_highlight: false, can_play_by_paragraph: false }}
          submitAction={vi.fn()}
        />,
      )

      const header = screen.getByRole("banner")
      expect(within(header).getByText("UPDATE").tagName).toBe("CODE")
      expect(header.textContent).toContain("Constraint Checking in UPDATE Statements")
      expect(header.textContent).not.toContain("`")
    })

    it("読み上げが止まっている間は、1024px 未満の高さ 500px 以下だけ読み上げのバーを本文の列の下端に張り付かせず、1024px 以上は低い窓でも張り付かせる", () => {
      renderScreen()

      // jsdom はスタイルを計算しないので、張り付かせるかを決めるクラスで確かめる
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
      expect(screen.getByRole("main").className.split(" ")).toContain("lg:pb-5")
    })

    it("1024px 未満は、張り付いた読み上げのバーと閉じた設問シートの間（16px）を `canvas` の地で埋め、本文の列の下の余白（pb-20）の中に収めて送れる量を変えない", () => {
      renderScreen()

      const classNames = findReadAloudDock("全文を読み上げ")?.className.split(" ") ?? []
      expect(classNames).toEqual(expect.arrayContaining(["max-lg:after:absolute", "max-lg:after:top-full", "max-lg:after:h-4"]))
      expect(screen.getByRole("main").className.split(" ")).toContain("pb-20")
    })

    it("どの幅でも、張り付いた読み上げのバーの下の角の丸みの外に裏の本文の字の端が見えないよう、バーの裏の下端を丸みの高さだけ `canvas` の地で塗る", () => {
      renderScreen()

      const classNames = findReadAloudDock("全文を読み上げ")?.className.split(" ") ?? []
      expect(classNames).toEqual(expect.arrayContaining([
        "lg:bg-clip-content",
        "lg:bg-[linear-gradient(to_top,var(--color-canvas)_var(--radius-xl),transparent_var(--radius-xl))]",
        "max-lg:bg-clip-content",
        "max-lg:bg-[linear-gradient(to_top,var(--color-canvas)_var(--radius-xl),transparent_var(--radius-xl))]",
      ]))
    })

    it("段落ごとに読み上げられない人が段落の読み上げを押して Pro の案内を開いている間は、読み上げが止まっていても 1024px 未満の高さ 500px 以下で読み上げのバーを張り付かせ、案内を押した段落のそばに出す", async () => {
      const user = userEvent.setup()
      renderScreen()

      await user.click(screen.getAllByRole("button", { name: "この段落を読み上げ" })[0])

      const classNames = findReadAloudDock("全文を読み上げ")?.className.split(" ") ?? []
      expect(classNames).toContain("sticky")
      expect(classNames).not.toContain("max-lg:short-window:static")
    })

    it("1024px 未満の本文の列は、閉じた設問シートの高さの分をスクロールの余白に取り、Tab で移った本文の押せる物をシートの裏に入れない", () => {
      renderScreen()

      const classNames = screen.getByRole("main").className.split(" ")
      expect(classNames).toContain("pb-20")
      expect(classNames).toContain("max-lg:scroll-pb-20")
    })

    it("1024px 以上の 2 列は、行の高さを下の段より上の残りの高さに収め、設問の列の中身が高くても 2 列の下端を下の段の裏で切らない", () => {
      renderScreen()

      const classNames = screen.getByRole("main").parentElement?.className.split(" ") ?? []
      expect(classNames).toContain("lg:grid-rows-[minmax(0,1fr)]")
    })

    it("画面の外枠は、下の段の押せる範囲がはみ出しても本文のスクロールで画面ごとずれないよう、スクロールしない overflow-clip で切る", () => {
      renderScreen()

      const classNames = screen.getByRole("banner").parentElement?.className.split(" ") ?? []
      expect(classNames).toContain("overflow-clip")
      expect(classNames).not.toContain("overflow-hidden")
    })

    it("ショートカットの一覧を Esc で閉じたら、開く前にフォーカスのあった「ショートカット」のボタンへフォーカスを戻す", async () => {
      const user = userEvent.setup()
      renderScreen()

      const shortcutsButton = screen.getByRole("button", { name: /ショートカット$/ })
      await user.click(shortcutsButton)
      expect(screen.getByRole("dialog", { name: "キーボードショートカット" })).toBeTruthy()
      await user.keyboard("{Escape}")

      expect(screen.queryByRole("dialog")).toBeNull()
      expect(document.activeElement).toBe(shortcutsButton)
    })

    it("まだの設問を残して「提出する」で開いた確認のダイアログを Esc で閉じたら、押した「提出する」へフォーカスを戻す", async () => {
      const user = userEvent.setup()
      renderScreen()

      const [submitButton] = screen.getAllByRole("button", { name: "提出する" })
      await user.click(submitButton)
      expect(screen.getByRole("dialog", { name: "未回答の設問が 1 問あります" })).toBeTruthy()
      await user.keyboard("{Escape}")

      expect(screen.queryByRole("dialog")).toBeNull()
      expect(document.activeElement).toBe(submitButton)
    })

    it("最後のまだの設問に答えたら、全問に答えたことと「提出する」か ⌘ + Enter で提出できることを、前からある読み上げだけの領域に入れる", async () => {
      const user = userEvent.setup()
      renderScreen()
      // 読み上げは、すでにある領域の中身が変わったときにだけ起きるので、答える前からある領域に入ることを確かめる
      const politeRegionsBeforeAnswer = [...document.querySelectorAll("[aria-live='polite']")]
      expect(screen.queryByText(ALL_ANSWERED_ANNOUNCEMENT)).toBeNull()

      const [firstChoice] = screen.getAllByRole("button", { name: /It retries the request\./ })
      await user.click(firstChoice)

      const announcement = screen.getByText(ALL_ANSWERED_ANNOUNCEMENT)
      expect(politeRegionsBeforeAnswer).toContain(announcement)
      expect(announcement.className.split(" ")).toContain("sr-only")
    })
  })

  describe("異常系", () => {
    it.each([
      ["上部バー", false],
      ["設問のシート", true],
    ])("全問に答えて%sの「提出する」で確認なしに提出し、失敗して開いた確認のダイアログを Esc で閉じたら、押せなくなって body に落ちたフォーカスを押した「提出する」へ戻す", async (_, isFromSheet) => {
      const { finishSubmission, submitButton, user } = await submitAllAnsweredAndKeepPending({ isFromSheet })
      dropFocusToBody()
      await act(async () => finishSubmission({ error: "failed" }))

      expect(screen.getByRole("dialog", { name: "回答を提出しますか？" })).toBeTruthy()
      expect(screen.getByRole("alert").textContent).toBe(SUBMIT_FAILED_MESSAGE)
      await user.keyboard("{Escape}")

      expect(screen.queryByRole("dialog")).toBeNull()
      expect(document.activeElement).toBe(submitButton)
    })

    it("確認なしの提出中にほかへ移したフォーカスは、失敗して開いた確認のダイアログを閉じたときも奪わない", async () => {
      const { finishSubmission, user } = await submitAllAnsweredAndKeepPending({ isFromSheet: false })
      const allTranslationsButton = screen.getByRole("button", { name: "全文訳" })
      act(() => allTranslationsButton.focus())
      await act(async () => finishSubmission({ error: "failed" }))
      await user.keyboard("{Escape}")

      expect(screen.queryByRole("dialog")).toBeNull()
      expect(document.activeElement).toBe(allTranslationsButton)
    })
  })
})
