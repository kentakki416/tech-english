import { useCallback, useEffect, useRef, useState } from "react"

import type { PassageListItemResponse } from "@repo/api-schema"

import type { PassageFilterQuery } from "./passage-query"
import { passageApi } from "./passage.api"

/**
 * 1 ページ目の取り方。initial は絞り込みが変わったとき（一覧の代わりに読み込み中を出す）、
 * refresh は引っ張って更新、silent は画面に戻ったときの取り直し（読み込み中を出さず、読み込み済みのページも消さない）
 */
type FirstPageMode = "initial" | "refresh" | "silent"

export type PassageListState = {
  /**
   * 1 ページ目を取れなかった（一覧が空のときだけ画面に出す）
   */
  hasError: boolean
  isLoading: boolean
  isLoadingMore: boolean
  isRefreshing: boolean
  items: PassageListItemResponse[]
  loadMore: () => void
  /**
   * 1 ページ目から取り直す。isSilent なら引っ張って更新の表示（isRefreshing）を出さず、一覧を置き換えずに
   * 1 ページ目にある問題（挑戦状況など）だけを id で差し替える
   */
  refresh: (options?: { isSilent?: boolean }) => void
  /**
   * 公開中の問題があるソースのタグ全件
   */
  tags: string[]
  /**
   * 絞り込み後の件数
   */
  totalCount: number
}

/**
 * 読解の一覧を cursor ページングで取得し、一覧・タグ・件数・読み込みの状態と、続きを読む・取り直す関数を返す。
 * filter の参照が変わるたびに 1 ページ目から取り直す（同じ条件でも参照が変われば取り直す）
 */
export function usePassageList(filter: PassageFilterQuery): PassageListState {
  const [items, setItems] = useState<PassageListItemResponse[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [tags, setTags] = useState<string[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [hasError, setHasError] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)

  /**
   * 1 ページ目を取りに行くたびに進める連番。前の絞り込みのレスポンスが後から届いたら（連番が古ければ）捨てる
   */
  const requestSeqRef = useRef(0)
  /**
   * 次のページを取りに行っている間は重ねない（onEndReached は描画の前に続けて呼ばれることがある）
   */
  const isLoadingMoreRef = useRef(false)
  /**
   * 画面に戻ったときの取り直し（silent）の最中は次のページを取りに行かない
   * （取り直しの前の cursor で取ったページと混ざって、間のページが抜けないように）
   */
  const isSilentRefreshingRef = useRef(false)
  /**
   * 読み込み済みの一覧。silent の取り直しで、一覧が空なら置き換え、あれば差し替えにするため
   */
  const itemsRef = useRef(items)
  /**
   * 最新の絞り込み。refresh の参照を変えずに今の条件で取り直すため
   */
  const filterRef = useRef(filter)

  useEffect(() => {
    itemsRef.current = items
  }, [items])

  /**
   * 今の絞り込みで 1 ページ目を取得し、mode に合わせて一覧を置き換える（silent で読み込み済みなら、1 ページ目にある問題だけを id で差し替える）。
   * 後から別の 1 ページ目の取得を始めていたら、結果を捨てる
   */
  const fetchFirstPage = useCallback(async (mode: FirstPageMode) => {
    const requestSeq = ++requestSeqRef.current
    isLoadingMoreRef.current = false
    isSilentRefreshingRef.current = mode === "silent"
    setIsLoadingMore(false)
    if (mode === "initial") setIsLoading(true)
    if (mode === "refresh") setIsRefreshing(true)
    try {
      const page = await passageApi.getList(filterRef.current)
      if (requestSeq !== requestSeqRef.current) return
      if (mode === "silent" && itemsRef.current.length > 0) {
        /**
         * 画面に戻ったときは読み込み済みのページを消さない（60 件読んでいた一覧が 20 件に縮んでスクロールが飛ばないように）。
         * 1 ページ目にある問題だけを id で差し替え、続きの cursor はそのまま使う
         */
        const freshPassageById = new Map(page.passages.map(passage => [passage.id, passage]))
        setItems(current => current.map(passage => freshPassageById.get(passage.id) ?? passage))
      } else {
        setItems(page.passages)
        setNextCursor(page.next_cursor)
      }
      setTags(page.tags)
      setTotalCount(page.total_count)
      setHasError(false)
    } catch (error) {
      if (requestSeq !== requestSeqRef.current) return
      console.warn("Failed to fetch passages:", error)
      setHasError(true)
      /**
       * 絞り込みを変えたときは前の条件の一覧を残さない。取り直しの失敗は今の一覧を残す
       */
      if (mode === "initial") {
        setItems([])
        setNextCursor(null)
        setTotalCount(0)
      }
    } finally {
      if (requestSeq === requestSeqRef.current) {
        isSilentRefreshingRef.current = false
        setIsLoading(false)
        setIsRefreshing(false)
      }
    }
  }, [])

  useEffect(() => {
    filterRef.current = filter
    void fetchFirstPage("initial")
  }, [fetchFirstPage, filter])

  /**
   * isSilent なら silent、そうでなければ引っ張って更新（refresh）の取り方で、1 ページ目から取り直す
   */
  const refresh = useCallback((options?: { isSilent?: boolean }) => {
    void fetchFirstPage(options?.isSilent ? "silent" : "refresh")
  }, [fetchFirstPage])

  /**
   * 続きの cursor で次のページを取得し、一覧の最後に足す。続きが無い・読み込み中・取り直し中・次のページを取得中なら何もしない
   */
  const loadMore = useCallback(() => {
    if (nextCursor === null || isLoading || isRefreshing || isLoadingMoreRef.current || isSilentRefreshingRef.current) return
    const requestSeq = requestSeqRef.current
    isLoadingMoreRef.current = true
    setIsLoadingMore(true)

    /**
     * 次のページを取得し、一覧にまだ無い問題だけを最後に足して、続きの cursor と件数を置き換える。
     * その間に 1 ページ目の取得を始めていたら、結果を捨てる
     */
    const fetchNextPage = async () => {
      try {
        const page = await passageApi.getList({ ...filterRef.current, cursor: nextCursor })
        if (requestSeq !== requestSeqRef.current) return
        /**
         * ページの間に公開された問題で行が重なっても、同じ問題を 2 回出さない
         */
        setItems(current => {
          const loadedPassageIds = new Set(current.map(passage => passage.id))
          return [...current, ...page.passages.filter(passage => !loadedPassageIds.has(passage.id))]
        })
        setNextCursor(page.next_cursor)
        setTotalCount(page.total_count)
      } catch (error) {
        /**
         * 失敗しても一覧はそのまま。もう一度下端までスクロールすると onEndReached から再び取りに行く
         */
        if (requestSeq === requestSeqRef.current) console.warn("Failed to fetch more passages:", error)
      } finally {
        if (requestSeq === requestSeqRef.current) {
          isLoadingMoreRef.current = false
          setIsLoadingMore(false)
        }
      }
    }
    void fetchNextPage()
  }, [isLoading, isRefreshing, nextCursor])

  return { hasError, isLoading, isLoadingMore, isRefreshing, items, loadMore, refresh, tags, totalCount }
}
