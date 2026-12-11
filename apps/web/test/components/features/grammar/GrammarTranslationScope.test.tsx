import { act, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { hydrateRoot } from "react-dom/client"
import { renderToString } from "react-dom/server"

import { GrammarTranslationScope } from "@/components/features/grammar/GrammarTranslationScope"
import { GrammarTranslationToggle } from "@/components/features/grammar/GrammarTranslationToggle"

/**
 * isInitiallyHidden を渡した GrammarTranslationScope の中に、和訳の切り替えボタンを置いた要素を作る
 */
const buildScope = (isInitiallyHidden: boolean) => (
  <GrammarTranslationScope isInitiallyHidden={isInitiallyHidden}>
    <GrammarTranslationToggle />
  </GrammarTranslationScope>
)

/**
 * サーバーで描いた HTML を document に置き、setCookieBeforeHydration で cookie を変えてから hydration する。
 * hydration の食い違いで呼ばれる onRecoverableError のモックを返す
 */
const hydrateScope = async (isInitiallyHidden: boolean, setCookieBeforeHydration: () => void) => {
  const container = document.createElement("div")
  container.innerHTML = renderToString(buildScope(isInitiallyHidden))
  document.body.append(container)
  setCookieBeforeHydration()
  const onRecoverableError = vi.fn()
  await act(async () => {
    hydrateRoot(container, buildScope(isInitiallyHidden), { onRecoverableError })
  })
  return { onRecoverableError }
}

describe("GrammarTranslationScope", () => {
  beforeEach(() => {
    window.history.pushState({}, "", "/grammar/passive-voice/basics")
  })

  afterEach(() => {
    document.cookie = "grammar_translation=; path=/grammar; max-age=0"
    document.body.innerHTML = ""
  })

  describe("正常系", () => {
    it("切り替えると cookie に覚え、ボタンの文字が変わる", async () => {
      const user = userEvent.setup()
      await hydrateScope(false, () => undefined)

      await user.click(screen.getByRole("button", { name: "和訳を隠す" }))
      expect(document.cookie).toContain("grammar_translation=hidden")
      expect(screen.getByRole("button").textContent).toBe("和訳を出す")
    })
  })

  describe("異常系", () => {
    it("hydration の前に別のタブで和訳を隠しても、hydration はサーバーの値で描き、その後に cookie にそろえる", async () => {
      const { onRecoverableError } = await hydrateScope(false, () => {
        document.cookie = "grammar_translation=hidden; path=/grammar"
      })

      expect(onRecoverableError).not.toHaveBeenCalled()
      expect(screen.getByRole("button").textContent).toBe("和訳を出す")
    })
  })
})
