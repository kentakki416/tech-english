import {
  type GetVocabularySummaryResponse,
  type GetVocabularyWordsQueryString,
  getVocabularyWordsQueryStringSchema,
  type VocabularyWordResponse,
} from "@repo/api-schema"

export type VocabularyWordStatus = GetVocabularyWordsQueryString["status"]

export type VocabularyWordsQuery = Pick<GetVocabularyWordsQueryString, "cursor" | "q" | "status">

/**
 * API の VOCABULARY_MASTERED_STAGE と同じ値
 */
const VOCABULARY_MASTERED_STAGE = 4

/**
 * 区分のタブの名前。narrowHiddenSuffix は名前の続きで、狭い画面では見た目だけ外す（読み上げの名前には残す）
 */
export const VOCABULARY_WORD_STATUS_TABS: readonly { label: string, narrowHiddenSuffix?: string, status: VocabularyWordStatus }[] = [
  { label: "これから", status: "new" },
  { label: "復習中", status: "learning" },
  { label: "定着", narrowHiddenSuffix: "した単語", status: "mastered" },
]

/**
 * 復習中の単語がいちばん見返す意味があり、無ければこれから出る単語を見せる
 */
const DEFAULT_STATUS_PRIORITY: readonly VocabularyWordStatus[] = ["learning", "new", "mastered"]

/**
 * 単語帳のトップの数を、単語の一覧の区分ごとの語数にする
 */
export const countVocabularyWordsByStatus = (
  summary: Pick<GetVocabularySummaryResponse, "learning_count" | "mastered_count" | "new_count">,
): Record<VocabularyWordStatus, number> => ({
  learning: summary.learning_count,
  mastered: summary.mastered_count,
  new: summary.new_count,
})

/**
 * 区分の指定が無いときに開く区分を、語数から選ぶ。復習中 → これから → 定着した単語 の順に、単語のある最初の区分にし、どれも 0 語なら「これから」にする
 */
export const pickDefaultVocabularyWordStatus = (counts: Record<VocabularyWordStatus, number>): VocabularyWordStatus =>
  DEFAULT_STATUS_PRIORITY.find(status => counts[status] > 0) ?? "new"

/**
 * 画面の URL のクエリの status を区分にする。無いか不正なら null（同じ名前のクエリが複数あれば最初の値を見る）
 */
export const parseVocabularyWordStatus = (value: string | string[] | undefined): VocabularyWordStatus | null => {
  const parsed = getVocabularyWordsQueryStringSchema.shape.status.safeParse(Array.isArray(value) ? value[0] : value)
  return parsed.success ? parsed.data : null
}

/**
 * 画面の URL のクエリの q を、単語を探す文字にする。無いか、空白だけか、長すぎれば null（同じ名前のクエリが複数あれば最初の値を見る）
 */
export const parseVocabularyWordSearchQuery = (value: string | string[] | undefined): string | null => {
  const parsed = getVocabularyWordsQueryStringSchema.shape.q.safeParse(Array.isArray(value) ? value[0] : value)
  return parsed.success ? parsed.data ?? null : null
}

/**
 * 区分と探す文字と cursor を API と同じ名前のクエリにする
 */
export const buildVocabularyWordsSearchParams = (query: VocabularyWordsQuery): URLSearchParams => {
  // 探す文字と cursor は利用者の入れた文字と見出し語で、空白や記号を含むので、文字列をつながずに URLSearchParams で符号化する
  const params = new URLSearchParams({ status: query.status })
  if (query.q) params.set("q", query.q)
  if (query.cursor) params.set("cursor", query.cursor)
  return params
}

/**
 * 単語の一覧の画面の、status の区分を開く URL を作る。searchQuery があれば、その文字で探したままにする
 */
export const buildVocabularyWordListPath = (status: VocabularyWordStatus, searchQuery: string | null = null): string =>
  `/vocabulary/words?${buildVocabularyWordsSearchParams({ q: searchQuery ?? undefined, status })}`

/**
 * 単語の行に出す段階を返す。filledCount は段階の棒（VOCABULARY_MASTERED_STAGE 本）のうち塗る本数で、
 * まだ出ていない単語は 0 本・「これから」、定着した単語は全部・「定着」、復習中は段階の数・「段階 {stage}/{VOCABULARY_MASTERED_STAGE}」にする
 */
export const describeVocabularyWordStage = (stage: VocabularyWordResponse["stage"]): { filledCount: number, label: string, totalCount: number } => {
  if (stage === null) return { filledCount: 0, label: "これから", totalCount: VOCABULARY_MASTERED_STAGE }
  if (stage >= VOCABULARY_MASTERED_STAGE) return { filledCount: VOCABULARY_MASTERED_STAGE, label: "定着", totalCount: VOCABULARY_MASTERED_STAGE }
  return { filledCount: stage, label: `段階 ${stage}/${VOCABULARY_MASTERED_STAGE}`, totalCount: VOCABULARY_MASTERED_STAGE }
}

/**
 * 区分に単語が 1 つも無いときの案内（見出し・説明・次の行動のリンク）を返す。
 * searchQuery で探しているときは、区分によらず、探し方の案内と、同じ区分のまま探すのをやめるリンクを返す
 */
export const describeEmptyVocabularyWordList = (
  status: VocabularyWordStatus,
  searchQuery: string | null = null,
): { actionHref: string, actionLabel: string, body: string, title: string } => {
  if (searchQuery !== null) {
    return {
      actionHref: buildVocabularyWordListPath(status),
      actionLabel: "探すのをやめる",
      body: "綴りの始まりで探します。文字を減らすか、ほかの区分も見てください。",
      title: `「${searchQuery}」で始まる単語はありません`,
    }
  }
  switch (status) {
  case "new":
    return {
      actionHref: "/passages",
      actionLabel: "読解の一覧へ",
      body: "問題を解くと、読んだ本文の単語と調べた単語がここに並びます。",
      title: "まだ出ていない単語はありません",
    }
  case "learning":
    return {
      actionHref: "/vocabulary",
      actionLabel: "単語帳へ",
      body: "単語帳でカードに答えると、覚えている途中の単語がここに並びます。",
      title: "復習中の単語はありません",
    }
  case "mastered":
    return {
      actionHref: "/vocabulary",
      actionLabel: "単語帳へ",
      body: "30 日後の復習でも「覚えた」を付けた単語が、ここに並びます。",
      title: "定着した単語はまだありません",
    }
  }
}
