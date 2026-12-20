import { buildPassageListPath, buildPassageSearchParams, DEFAULT_PASSAGE_LIST_CONDITION, parsePassageSearchParams, type PassageListCondition } from "./passage-query"

/**
 * 最後に開いた読解の一覧の条件を sessionStorage に覚える。ブラウザでだけ動かすので `server-only` を付けない。
 * 開始確認から解答・結果まで条件を URL で渡すと、開始の Server Action と提出の redirect まで条件を通すことになるため、覚えておいて戻るときに読む。
 * 別のタブや、タブを閉じて開き直したときまで前の条件を持ち越さないよう、localStorage でなく sessionStorage にする。
 * sessionStorage はサイトのデータを保存しない設定や容量超過で例外になるため、読み書きは try / catch で包み、使えなければ条件の無い一覧にする
 */

const PASSAGE_LIST_QUERY_KEY = "passage-list-query"

/**
 * 開いた読解の一覧の条件（絞り込みと並べ替え）を覚える。条件の無い一覧なら空の条件を覚え、前に覚えた条件を残さない
 */
export const rememberPassageListCondition = (condition: PassageListCondition): void => {
  try {
    window.sessionStorage.setItem(PASSAGE_LIST_QUERY_KEY, buildPassageSearchParams(condition).toString())
  } catch {
    return
  }
}

/**
 * 覚えた条件を付けた読解の一覧の URL を返す。覚えていない・sessionStorage が使えないときは `/passages`。
 * 覚えた値は一覧の URL と同じ検証を通してから組み立て直し、壊れた値は条件の無い一覧にする
 */
export const readRememberedPassageListPath = (): string => {
  try {
    const query = window.sessionStorage.getItem(PASSAGE_LIST_QUERY_KEY)
    return buildPassageListPath(query === null ? DEFAULT_PASSAGE_LIST_CONDITION : parsePassageSearchParams(new URLSearchParams(query)))
  } catch {
    return buildPassageListPath(DEFAULT_PASSAGE_LIST_CONDITION)
  }
}
