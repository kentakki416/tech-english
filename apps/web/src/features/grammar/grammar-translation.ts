export const GRAMMAR_TRANSLATION_COOKIE = "grammar_translation"

/**
 * 文法の和訳の cookie の値から、和訳を隠しているかを返す。表示が既定なので、隠しているときだけ cookie に `hidden` を置く
 */
export const isTranslationHiddenCookie = (value: string | undefined): boolean => value === "hidden"

/**
 * `document.cookie`（`a=1; b=2`）から和訳の cookie の値を取り出す
 */
export const findTranslationCookieValue = (cookieHeader: string): string | undefined =>
  cookieHeader
    .split(";")
    .map(pair => pair.trim())
    .find(pair => pair.startsWith(`${GRAMMAR_TRANSLATION_COOKIE}=`))
    ?.slice(GRAMMAR_TRANSLATION_COOKIE.length + 1)
