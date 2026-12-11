import type { GrammarCatalogExample } from "@repo/domain"

/**
 * 例文の英文を、[[ ]] で囲んだ強調の部分とそれ以外の部分に、並びの順に分ける。空の部分は除く
 */
export const splitHighlightedText = (en: string): GrammarCatalogExample["enSegments"] =>
  en
    .split(/(\[\[[^[\]]+\]\])/)
    /**
     * split は正規表現の括弧で囲んだ部分も返すので、奇数番目が [[...]] に当たる。先頭が [[ でも閉じていなければ地の文
     */
    .map((part, index) => (index % 2 === 1 ? { highlight: true, text: part.slice(2, -2) } : { highlight: false, text: part }))
    .filter((segment) => segment.text !== "")
