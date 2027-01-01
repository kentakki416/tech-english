import { defineClassNames } from "@/libs/class-names"

/**
 * 読み上げ中の単語の印。単語のカードを開いた単語（data-active）とは別の見た目にする
 */
export const READING_WORD_CLASS = defineClassNames("bg-primary/15 shadow-[inset_0_-2px_0_var(--color-primary)]")
