import { useMemo } from "react"

import { readRememberedPassageListPath } from "@/features/passage/passage-list-memory"
import { buildPassageListPath, DEFAULT_PASSAGE_LIST_CONDITION } from "@/features/passage/passage-query"
import { useIsClient } from "@/libs/use-is-client"

/**
 * 最後に開いた読解の一覧（同じ絞り込みと並べ替え）の URL を返す。画面を開いている間は、最初に読んだ値を返し続ける
 */
export const useRememberedPassageListPath = (): string => {
  const isClient = useIsClient()
  /**
   * sessionStorage はサーバーで読めないので、サーバーの HTML とずれないよう hydration の前は条件の無い一覧にする
   */
  return useMemo(
    () => (isClient ? readRememberedPassageListPath() : buildPassageListPath(DEFAULT_PASSAGE_LIST_CONDITION)),
    [isClient],
  )
}
