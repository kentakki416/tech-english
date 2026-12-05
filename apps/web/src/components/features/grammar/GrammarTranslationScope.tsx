"use client"

import { createContext, useContext, useSyncExternalStore } from "react"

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

const translationListeners = new Set<() => void>()

const subscribeTranslation = (listener: () => void) => {
  translationListeners.add(listener)
  return () => {
    translationListeners.delete(listener)
  }
}

const readTranslationHidden = (): boolean => isTranslationHiddenCookie(findTranslationCookieValue(document.cookie))

/**
 * 和訳は `group-data-[translation-hidden=true]/translation:hidden` の CSS で隠し、例文を描き直さない
 */
export function GrammarTranslationScope({ children, isInitiallyHidden }: { children: React.ReactNode, isInitiallyHidden: boolean }) {
  /**
   * hydration ではサーバーが描いた値（isInitiallyHidden）を使い、その後は cookie を読む。
   * 戻る・進むでは Next が前に描いた結果（そのときの isInitiallyHidden）で部品を作り直すので、props だけだと古い値になる
   */
  const isHidden = useSyncExternalStore(subscribeTranslation, readTranslationHidden, () => isInitiallyHidden)
  const toggle = () => {
    saveTranslationHidden(!isHidden)
    translationListeners.forEach(listener => listener())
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
