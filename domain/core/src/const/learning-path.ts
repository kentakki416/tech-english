export const PATH_TILE_KINDS = ["grammar_section", "grammar_test"] as const

/**
 * locked は今のプランで問題を解けない章のマス。stranded（定義の変更で現在地より前に差し込まれたまだのマス）は、定義の変更ができるまで現れない。
 * 値を後から足すと配布済みの mobile が知らない値を受け取るので、最初から入れる
 */
export const PATH_TILE_STATES = ["completed", "current", "locked", "stranded", "upcoming"] as const
