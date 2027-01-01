import { defineClassNames } from "@/libs/class-names"

/**
 * 紙の上の例文の学ぶ部分の mark。蛍光ペン（文字の高さの 12〜92% だけ塗る）と太字。色の見分けに頼らないよう太さでも区別する
 */
export const PAPER_MARK_CLASS = defineClassNames(
  "bg-transparent bg-[linear-gradient(transparent_12%,var(--color-marker)_12%,var(--color-marker)_92%,transparent_92%)] font-semibold text-ink",
)
