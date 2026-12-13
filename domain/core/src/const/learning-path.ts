export const PATH_TILE_KINDS = ["grammar_section", "grammar_test"] as const

/**
 * locked は今のプランで問題を解けない章のマス。stranded は現在地より前のまだのマス（定義の変更で差し込まれたマスと、鍵の章を飛ばして先へ進んだ後に鍵が外れた章のマス）。
 * 値を後から足すと配布済みの mobile が知らない値を受け取るので、最初から入れる
 */
export const PATH_TILE_STATES = ["completed", "current", "locked", "stranded", "upcoming"] as const
