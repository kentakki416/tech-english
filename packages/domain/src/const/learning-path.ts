import { VOCABULARY_SESSION_SIZE } from "./vocabulary"

export const PATH_TILE_KINDS = ["grammar_section", "grammar_test", "reading", "vocabulary"] as const

/**
 * locked（Pro だけのマス）と stranded（定義の変更で現在地より前に差し込まれたまだのマス）は、鍵のユニットと定義の変更ができるまで現れない。
 * 値を後から足すと配布済みの mobile が知らない値を受け取るので、最初から入れる
 */
export const PATH_TILE_STATES = ["completed", "current", "locked", "stranded", "upcoming"] as const

export const VOCABULARY_TILE_REVIEW_COUNT = VOCABULARY_SESSION_SIZE

/**
 * 学習パスの定義（ユニットの並び、ユニットはマスの並び）。公開したユニットは消さず、そのマスのキーと並びも変えない。足すのは後ろのユニットだけにする。
 * 埋まったマスの記録はキーで引き、ユニットの完了の XP はこの定義から毎回数えるので、ユニットを消したりマスを差し込んだりすると、
 * 終えた人のユニットが終わっていないことになり XP が下がる。名前・説明・所要時間の変更はよい
 */
export const LEARNING_PATH_UNITS = [
  {
    description: "技術文書の英文に慣れる",
    key: "warmup",
    tiles: [
      { key: "warmup.reading-1", kind: "reading", minutes: 10, title: "読解を 1 問" },
      { key: "warmup.vocabulary-1", kind: "vocabulary", minutes: 4, title: "単語帳を 1 回" },
      { key: "warmup.reading-2", kind: "reading", minutes: 10, title: "読解を 1 問" },
      { key: "warmup.vocabulary-2", kind: "vocabulary", minutes: 4, title: "単語帳を 1 回" },
      { key: "warmup.reading-3", kind: "reading", minutes: 10, title: "仕上げの 1 問" },
    ],
    title: "準備運動",
  },
] as const
