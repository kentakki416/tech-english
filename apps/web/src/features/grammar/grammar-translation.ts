export const GRAMMAR_TRANSLATION_COOKIE = "grammar_translation"

/**
 * 表示が既定なので、隠しているときだけ cookie に `hidden` を置く
 */
export const isTranslationHiddenCookie = (value: string | undefined): boolean => value === "hidden"
