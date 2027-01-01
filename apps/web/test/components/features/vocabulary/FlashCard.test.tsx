import { act, fireEvent, render, screen, within } from "@testing-library/react"

import { FlashCard } from "@/components/features/vocabulary/FlashCard"
import type { VocabularyCard } from "@/components/features/vocabulary/PaperCard"
import type { Pronunciation } from "@/components/features/vocabulary/use-pronunciation"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"

const CARD: VocabularyCard = {
  citation: "自作",
  lemma: "deploy",
  meaning_ja: "配備する",
  meaning_source: "starter",
  note_ja: null,
  part_of_speech: "動詞",
  passage: null,
  pronunciation: { sentence: null, word_url: null },
  sentence: null,
  short_meaning_ja: "配備する",
  stage: null,
  surface: "deploy",
}

const PRONUNCIATION: Pronunciation = { playing: null, preload: () => undefined, stop: () => undefined, toggle: () => undefined }

/**
 * useCardSwipe の ref を付けた、カードを動かす要素を返す
 */
const getSwipeElement = (): HTMLElement => {
  const swipeElement = document.querySelector<HTMLElement>("[class~=\"group/swipe\"]")
  if (!swipeElement) throw new Error("カードを動かす要素が無い")
  return swipeElement
}

/**
 * 単語カードを 1 枚、1 回分の最初のカードとして出し、出てすぐめくらない時間を過ぎるまで進めて、答えを受け取る関数を返す
 */
const renderFlashCard = () => {
  const onAnswer = vi.fn()
  render(<FlashCard isFirst card={CARD} pronunciation={PRONUNCIATION} remainingCount={3} onAnswer={onAnswer} onFlip={() => undefined} />)
  act(() => vi.advanceTimersByTime(300))
  return onAnswer
}

/**
 * 主の指で、カードを x 方向に offsetX だけ、stepMs おきに 2 回に分けて動かす。release なら離す
 */
const dragCard = (offsetX: number, { release = true, stepMs = 200 }: { release?: boolean, stepMs?: number } = {}) => {
  const card = screen.getByRole("group")
  const pointer = { button: 0, buttons: 1, isPrimary: true, pointerId: 1 }
  fireEvent.pointerDown(card, { ...pointer, clientX: 200 })
  act(() => vi.advanceTimersByTime(stepMs))
  fireEvent.pointerMove(card, { ...pointer, clientX: 200 + offsetX / 2 })
  act(() => vi.advanceTimersByTime(stepMs))
  fireEvent.pointerMove(card, { ...pointer, clientX: 200 + offsetX })
  act(() => vi.advanceTimersByTime(stepMs))
  if (release) fireEvent.pointerUp(card, { ...pointer, buttons: 0, clientX: 200 + offsetX })
}

describe("FlashCard", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date", "performance", "setTimeout", "clearTimeout", "setInterval", "clearInterval"] })
    /**
     * 動きを減らす設定にして、答えたらすぐ onAnswer に渡るようにする
     */
    vi.stubGlobal("matchMedia", (query: string) => ({ addEventListener: () => undefined, matches: true, media: query, removeEventListener: () => undefined }))
    /**
     * jsdom は pointer の捕まえを持たない
     */
    Object.defineProperty(Element.prototype, "setPointerCapture", { configurable: true, value: () => undefined })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    Reflect.deleteProperty(Element.prototype, "setPointerCapture")
  })

  describe("正常系", () => {
    it("出典の問題の題名のバッククォートで囲んだ英語は、紙の上のコードの見た目にし、バッククォートを出さない", () => {
      const card: VocabularyCard = { ...CARD, citation: null, passage: { id: 3944, title: "Constraint Checking in `UPDATE` Statements" } }
      render(<FlashCard isFirst card={card} pronunciation={PRONUNCIATION} remainingCount={3} onAnswer={vi.fn()} onFlip={() => undefined} />)

      const source = screen.getByText(/より$/)
      expect(within(source).getByText("UPDATE").tagName).toBe("CODE")
      expect(source.textContent).toBe("— Constraint Checking in UPDATE Statements より")
    })

    it("めくった後にカードを右へ 96px を超えて動かして離すと、覚えたで答える", () => {
      const onAnswer = renderFlashCard()
      fireEvent.click(screen.getByRole("button", { name: /めくる/ }))
      dragCard(120)
      expect(onAnswer).toHaveBeenCalledWith("remembered", expect.any(Number))
    })

    it("めくった後にカードを左へ 96px を超えて動かして離すと、まだで答える", () => {
      const onAnswer = renderFlashCard()
      fireEvent.click(screen.getByRole("button", { name: /めくる/ }))
      dragCard(-120)
      expect(onAnswer).toHaveBeenCalledWith("forgot", expect.any(Number))
    })

    it("めくった後に 96px に届かずゆっくり離すと答えず、離した後の click でもめくり直さない", () => {
      const onAnswer = renderFlashCard()
      fireEvent.click(screen.getByRole("button", { name: /めくる/ }))
      dragCard(60)
      fireEvent.click(screen.getByRole("group"), { detail: 1 })
      expect(onAnswer).not.toHaveBeenCalled()
      expect(screen.getByRole("button", { name: /覚えた/ })).toBeTruthy()
      expect(screen.queryByRole("button", { name: /めくる/ })).toBeNull()
    })

    it("めくった後に 8px までしか動かさずに押すと、今と同じにめくり直す", () => {
      renderFlashCard()
      fireEvent.click(screen.getByRole("button", { name: /めくる/ }))
      dragCard(8)
      fireEvent.click(screen.getByRole("group"), { detail: 1 })
      expect(screen.getByRole("button", { name: /めくる/ })).toBeTruthy()
    })

    it("めくった後に動かして離した後も、キーボードや読み上げの操作の click（detail が 0）ではめくり直す", () => {
      renderFlashCard()
      fireEvent.click(screen.getByRole("button", { name: /めくる/ }))
      dragCard(60)
      act(() => vi.advanceTimersByTime(200))
      fireEvent.click(screen.getByRole("group"), { detail: 0 })
      expect(screen.getByRole("button", { name: /めくる/ })).toBeTruthy()
    })

    it("めくった後も、ボタンで答えられる", () => {
      const onAnswer = renderFlashCard()
      fireEvent.click(screen.getByRole("button", { name: /めくる/ }))
      fireEvent.click(screen.getByRole("button", { name: /まだ/ }))
      expect(onAnswer).toHaveBeenCalledWith("forgot", expect.any(Number))
    })

    it.each([
      { buttonName: /覚えた/, flyClass: "translate-x-[max(115%,100vw)]", grade: "remembered" },
      { buttonName: /まだ/, flyClass: "translate-x-[min(-115%,-100vw)]", grade: "forgot" },
    ])("動きを減らす設定でなければ、ボタンで答えたカードを、広い幅でも画面の外まで（カードの幅の 115% と画面の幅の長い方）飛ばしてから $grade を渡す", ({ buttonName, flyClass, grade }) => {
      vi.stubGlobal("matchMedia", (query: string) => ({ addEventListener: () => undefined, matches: false, media: query, removeEventListener: () => undefined }))
      const onAnswer = renderFlashCard()
      fireEvent.click(screen.getByRole("button", { name: /めくる/ }))
      fireEvent.click(screen.getByRole("button", { name: buttonName }))

      // jsdom はスタイルを計算しないので、飛ぶ先を決めるクラスで確かめる
      expect(getSwipeElement().classList.contains(flyClass)).toBe(true)
      expect(onAnswer).not.toHaveBeenCalled()
      act(() => vi.advanceTimersByTime(300))
      expect(onAnswer).toHaveBeenCalledWith(grade, expect.any(Number))
    })

    it("めくった後に発音のボタン（押せる範囲を 44px に広げる）を押すと音を鳴らし、カードはめくれず動かない", () => {
      const toggle = vi.fn()
      const onAnswer = vi.fn()
      const wordUrl = "https://media.example.com/words/deploy.mp3"
      render(
        <FlashCard
          isFirst
          card={{ ...CARD, pronunciation: { sentence: null, word_url: wordUrl } }}
          pronunciation={{ ...PRONUNCIATION, toggle }}
          remainingCount={3}
          onAnswer={onAnswer}
          onFlip={() => undefined}
        />,
      )
      act(() => vi.advanceTimersByTime(300))
      fireEvent.click(screen.getByRole("button", { name: /めくる/ }))
      const soundButton = screen.getByRole("button", { name: "deploy の発音を聞く" })
      expect(soundButton.className).toContain(TAP_TARGET_CLASS)

      const pointer = { button: 0, buttons: 1, isPrimary: true, pointerId: 1 }
      fireEvent.pointerDown(soundButton, { ...pointer, clientX: 200 })
      fireEvent.pointerUp(soundButton, { ...pointer, buttons: 0, clientX: 202 })
      fireEvent.click(soundButton, { detail: 1 })

      expect(toggle).toHaveBeenCalledWith("word", { url: wordUrl })
      expect(screen.getByRole("button", { name: /覚えた/ })).toBeTruthy()
      expect(getSwipeElement().dataset.swipe).toBeUndefined()
      expect(onAnswer).not.toHaveBeenCalled()
    })

    it("高さ 500px 以下では答えの段を画面の下端に張り付けてカードを中身の高さに詰め、カードへのフォーカスでは段に頁を送らせない", () => {
      renderFlashCard()

      // jsdom はスタイルを計算しないので、張り付く高さとカードの高さを決めるクラスで確かめる
      const answerBar = screen.getByRole("button", { name: /めくる/ }).closest("[data-ready]")
      const card = screen.getByRole("group")
      expect(answerBar?.className).toContain("short-window:sticky")
      expect(card.querySelector("[class*='h-[440px]']")?.className).toContain("short-window:h-auto")
      expect(card.hasAttribute("data-focus-without-scroll")).toBe(true)
    })
  })

  describe("異常系", () => {
    it("音声が準備中で押せない発音のボタンは、押せる範囲を広げない", () => {
      renderFlashCard()

      expect(screen.getByRole("button", { name: "deploy の発音は準備中です" }).className).not.toContain(TAP_TARGET_CLASS)
    })

    it("めくる前は、カードを横に動かしても答えない", () => {
      const onAnswer = renderFlashCard()
      dragCard(150)
      expect(onAnswer).not.toHaveBeenCalled()
    })

    it("カードを動かしている間にボタンで答えると、カードは指の位置を離れて飛び、離しても 2 回目は答えない", () => {
      vi.stubGlobal("matchMedia", (query: string) => ({ addEventListener: () => undefined, matches: false, media: query, removeEventListener: () => undefined }))
      const onAnswer = renderFlashCard()
      fireEvent.click(screen.getByRole("button", { name: /めくる/ }))
      act(() => vi.advanceTimersByTime(300))
      dragCard(60, { release: false })
      expect(document.querySelector("[data-swipe=dragging]")).toBeTruthy()
      fireEvent.click(screen.getByRole("button", { name: /覚えた/ }))
      expect(document.querySelector("[data-swipe]")).toBeNull()
      act(() => vi.advanceTimersByTime(300))
      fireEvent.pointerUp(screen.getByRole("group"), { button: 0, buttons: 0, clientX: 260, isPrimary: true, pointerId: 1 })
      expect(onAnswer).toHaveBeenCalledTimes(1)
      expect(onAnswer).toHaveBeenCalledWith("remembered", expect.any(Number))
    })

    it("カードを動かしている間に Space でめくり直すと、表に札を残さない", () => {
      renderFlashCard()
      fireEvent.click(screen.getByRole("button", { name: /めくる/ }))
      dragCard(60, { release: false })
      expect(getSwipeElement().style.getPropertyValue("--swipe-remembered")).not.toBe("0")
      fireEvent.keyDown(window, { key: " " })
      expect(screen.getByRole("button", { name: /めくる/ })).toBeTruthy()
      expect(getSwipeElement().dataset.swipe).toBeUndefined()
      expect(getSwipeElement().style.getPropertyValue("--swipe-remembered")).toBe("0")
    })

    it("マウスで押して動かし始める前にカードから外れると、外から押したまま入っても動かず答えない", () => {
      const onAnswer = renderFlashCard()
      fireEvent.click(screen.getByRole("button", { name: /めくる/ }))
      const card = screen.getByRole("group")
      const pointer = { button: 0, buttons: 1, isPrimary: true, pointerId: 1 }
      fireEvent.pointerDown(card, { ...pointer, clientX: 200 })
      fireEvent.pointerLeave(getSwipeElement(), { ...pointer, clientX: 200 })
      act(() => vi.advanceTimersByTime(200))
      fireEvent.pointerMove(card, { ...pointer, clientX: 320 })
      expect(getSwipeElement().dataset.swipe).toBeUndefined()
      fireEvent.pointerUp(card, { ...pointer, buttons: 0, clientX: 320 })
      expect(onAnswer).not.toHaveBeenCalled()
    })
  })
})
