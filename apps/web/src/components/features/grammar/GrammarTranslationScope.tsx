"use client"

import { createContext, useContext, useSyncExternalStore } from "react"

import { findTranslationCookieValue, GRAMMAR_TRANSLATION_COOKIE, isTranslationHiddenCookie } from "@/features/grammar/grammar-translation"

type TranslationState = { isHidden: boolean, toggle: () => void }

const TranslationContext = createContext<TranslationState | null>(null)

/**
 * 和訳を隠すかを cookie（/grammar の下だけ）に保存する。隠すなら 1 年残る値を書き、出すなら cookie を消す
 */
const saveTranslationHidden = (isHidden: boolean): void => {
  /**
   * localStorage でなく cookie に置く。読み込み後に隠すと本文がずれるので、サーバーが cookie を読んで最初から隠した状態で描く
   */
  document.cookie = isHidden
    ? `${GRAMMAR_TRANSLATION_COOKIE}=hidden; path=/grammar; max-age=31536000; samesite=lax`
    : `${GRAMMAR_TRANSLATION_COOKIE}=; path=/grammar; max-age=0; samesite=lax`
}

const translationListeners = new Set<() => void>()

/**
 * 和訳を隠すかが切り替わったときに呼ぶ listener を登録し、登録を外す関数を返す
 */
const subscribeTranslation = (listener: () => void) => {
  translationListeners.add(listener)
  return () => {
    translationListeners.delete(listener)
  }
}

/**
 * cookie を読み、和訳を隠す設定なら true を返す
 */
const readTranslationHidden = (): boolean => isTranslationHiddenCookie(findTranslationCookieValue(document.cookie))

/**
 * 中に置いた和訳を隠すか出すかの設定と切り替えを、useGrammarTranslation で子に渡す。
 * 隠すときは和訳を `group-data-[translation-hidden=true]/translation:hidden` の CSS で隠し、例文は描き直さない
 */
export function GrammarTranslationScope({ children, isInitiallyHidden }: { children: React.ReactNode, isInitiallyHidden: boolean }) {
  /**
   * hydration ではサーバーが描いた値（isInitiallyHidden）を使い、その後は cookie を読む。
   * 戻る・進むでは Next が前に描いた結果（そのときの isInitiallyHidden）で部品を作り直すので、props だけだと古い値になる
   */
  const isHidden = useSyncExternalStore(subscribeTranslation, readTranslationHidden, () => isInitiallyHidden)
  /**
   * 和訳を隠す・出すを今と逆にして cookie に保存し、登録された listener を呼んで設定を読み直させる
   */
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

/**
 * 囲んでいる GrammarTranslationScope の、和訳を隠しているかと切り替える関数を返す。GrammarTranslationScope の外で呼ぶと例外を投げる
 */
export const useGrammarTranslation = (): TranslationState => {
  const state = useContext(TranslationContext)
  if (!state) throw new Error("useGrammarTranslation must be used inside GrammarTranslationScope")
  return state
}
