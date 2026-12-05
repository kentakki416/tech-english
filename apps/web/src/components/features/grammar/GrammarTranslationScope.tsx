"use client"

import { createContext, useContext, useState } from "react"

import { findTranslationCookieValue, GRAMMAR_TRANSLATION_COOKIE, isTranslationHiddenCookie } from "@/features/grammar/grammar-translation"

type TranslationState = { isHidden: boolean, toggle: () => void }

const TranslationContext = createContext<TranslationState | null>(null)

/**
 * localStorage でなく cookie に置く。読み込み後に隠すと本文がずれるので、サーバーが cookie を読んで最初から隠した状態で描く
 */
const saveTranslationHidden = (isHidden: boolean): void => {
  document.cookie = isHidden
    ? `${GRAMMAR_TRANSLATION_COOKIE}=hidden; path=/grammar; max-age=31536000; samesite=lax`
    : `${GRAMMAR_TRANSLATION_COOKIE}=; path=/grammar; max-age=0; samesite=lax`
}

/**
 * 和訳は `group-data-[translation-hidden=true]/translation:hidden` の CSS で隠し、例文を描き直さない
 */
export function GrammarTranslationScope({ children, isInitiallyHidden }: { children: React.ReactNode, isInitiallyHidden: boolean }) {
  /**
   * ブラウザの戻る・進むでは、Next は節を取り直さず前に描いた結果（そのときの cookie の値の isInitiallyHidden）で部品を作り直すので、
   * ブラウザでは cookie を読み直す。hydration のときはサーバーと同じ cookie を読むので、描いた結果と食い違わない
   */
  const [isHidden, setIsHidden] = useState(() =>
    typeof document === "undefined" ? isInitiallyHidden : isTranslationHiddenCookie(findTranslationCookieValue(document.cookie)),
  )
  const toggle = () => {
    const next = !isHidden
    saveTranslationHidden(next)
    setIsHidden(next)
  }
  return (
    <TranslationContext value={{ isHidden, toggle }}>
      <div className="group/translation" data-translation-hidden={isHidden}>{children}</div>
    </TranslationContext>
  )
}

export const useGrammarTranslation = (): TranslationState => {
  const state = useContext(TranslationContext)
  if (!state) throw new Error("useGrammarTranslation must be used inside GrammarTranslationScope")
  return state
}
