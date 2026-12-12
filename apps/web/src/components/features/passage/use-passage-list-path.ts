import { readRememberedPassageListPath } from "@/features/passage/passage-list-memory"
import { buildPassageListPath, DEFAULT_PASSAGE_LIST_CONDITION } from "@/features/passage/passage-query"
import { useIsClient } from "@/libs/use-is-client"

/**
 * 最後に開いた問題一覧（同じ絞り込みと並べ替え）の URL を返す
 */
export const usePassageListPath = (): string => {
  const isClient = useIsClient()
  /**
   * sessionStorage はサーバーで読めないので、サーバーの HTML とずれないよう hydration の前は条件の無い一覧にする
   */
  return isClient ? readRememberedPassageListPath() : buildPassageListPath(DEFAULT_PASSAGE_LIST_CONDITION)
}
