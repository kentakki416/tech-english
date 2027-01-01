"use client"

import { type RefObject, type SyntheticEvent, useCallback, useEffect, useMemo, useRef, useState } from "react"

import { readPrefersReducedMotion } from "@/libs/prefers-reduced-motion"

import { READING_WORD_ATTRIBUTE } from "./reading-word-attribute"

/**
 * 本文をスクロールするキー。読み上げ中に押されたら自動スクロールを止める
 */
const SCROLL_KEYS = ["ArrowDown", "ArrowUp", "End", "Home", "PageDown", "PageUp", " "]

/**
 * キーを押した先が、文字を入力する要素（input・select・textarea・contenteditable）かを返す
 */
const isEditableTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName))

/**
 * キーを押した先が、ボタン・リンク・メニューの項目のような押せる要素か、その中の要素かを返す
 */
const isActivatableTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && target.closest("a, button, [role='button'], [role='menuitemradio']") !== null

/**
 * 本文を送るときの動き方を返す。動きを減らす設定のときはアニメーションさせない
 */
const readScrollBehavior = (): ScrollBehavior => (readPrefersReducedMotion() ? "auto" : "smooth")

/**
 * blockIndex の段落の要素（id が `block-{blockIndex}` の要素）を返す（無ければ null）
 */
const findBlockSection = (blockIndex: number): HTMLElement | null => document.getElementById(`block-${blockIndex}`)

/**
 * blockIndex の段落の始まりが画面の上の方に来るまで、本文をスクロールし、段落の要素を返す（無ければ null）
 */
const scrollToBlock = (blockIndex: number): HTMLElement | null => {
  const section = findBlockSection(blockIndex)
  section?.scrollIntoView({ behavior: readScrollBehavior(), block: "start" })
  return section
}

/**
 * element が縦に送れる箱（overflow-y が auto・scroll で、中身が縦にはみ出している要素）かを返す
 */
const isVerticallyScrollable = (element: Element): boolean => {
  const { overflowY } = getComputedStyle(element)
  // overflow-x だけを auto・hidden にした箱も overflow-y が auto になるので、はみ出しているかも見る
  return (overflowY === "auto" || overflowY === "scroll") && element.scrollHeight > element.clientHeight
}

/**
 * element を縦にスクロールする一番近い箱（縦に送れる祖先）と、その上端（画面の上からの px）を返す。
 * そういう箱が無ければ（ページ全体がスクロールする）、ページと 0 を返す
 */
const findScrollport = (element: Element): { scroller: Element, top: number } => {
  for (let ancestor = element.parentElement; ancestor !== null; ancestor = ancestor.parentElement) {
    if (isVerticallyScrollable(ancestor)) return { scroller: ancestor, top: ancestor.getBoundingClientRect().top }
  }
  return { scroller: document.scrollingElement ?? document.documentElement, top: 0 }
}

/**
 * target の上のホイール・タッチで送られる箱を返す。target 自身から祖先をたどった最初の縦に送れる箱で、無ければ、ページが縦に送れるならページ、送れなければ null を返す
 */
const findWheelScrollTarget = (target: Element): Element | null => {
  for (let element: Element | null = target; element !== null; element = element.parentElement) {
    if (isVerticallyScrollable(element)) return element
  }
  const page = document.scrollingElement ?? document.documentElement
  return page.scrollHeight > page.clientHeight ? page : null
}

/**
 * element の最後の行の箱を返す。行末で 2 行に割れた語なら後ろの行の箱、ブロックの要素なら要素全体の箱。箱が無ければ（表示していない）、getBoundingClientRect の箱を返す
 */
const readLastLineRect = (element: Element): DOMRect => Array.from(element.getClientRects()).at(-1) ?? element.getBoundingClientRect()

/**
 * word を包むブロックの要素（段落の p・見出しの h1 など、display が inline で始まらない一番近い祖先）を返す。無ければ word を返す
 */
const findTextBlock = (word: Element): Element => {
  for (let ancestor = word.parentElement; ancestor !== null; ancestor = ancestor.parentElement) {
    if (!getComputedStyle(ancestor).display.startsWith("inline")) return ancestor
  }
  return word
}

/**
 * 読み上げ中の語（word）の次の行が読み上げのバー（dock）の上端を越えるか、語の行がまるごと段落（section）の頭を送る位置（スクロール領域の上端から段落の scroll-margin-top の所）より上に外れているなら、
 * 語の行をその位置まで送り、true を返す。語が段落の最後の行にあるときは、語の行がバーの上端を越えるときだけ送る。2 行に割れた語は後ろの行で見て、後ろの行を送る。
 * followed は最後に送った先（段落の頭か語）で、送っている途中でも、followed がその位置に着いた後の位置で見る。followed が null なら今の位置で見る
 */
const keepWordLineInView = ({ dock, followed, section, word }: { dock: Element, followed: Element | null, section: Element, word: Element }): boolean => {
  const { scroller, top: scrollportTop } = findScrollport(section)
  const targetTop = scrollportTop + Number.parseFloat(getComputedStyle(section).scrollMarginTop)
  // 2 行に割れた語の全体の箱の上端は前の行なので、全体の箱で見ると前の行までしか送らず、後ろの行の語ですぐにまた送る
  const wordLineRect = readLastLineRect(word)
  // 送っている途中の位置で見ると、段落の頭を送り始めた直後に 1 行目の語で、語の行を送り始めた直後に同じ行の語で、送り直してしまう
  const settlingDistance = followed?.isConnected ? targetTop - readLastLineRect(followed).top : 0
  const textBlock = findTextBlock(word)
  // インラインコードは字が小さく行の高さも低いので、語を包むブロックの行の高さを使う
  const lineHeight = Number.parseFloat(getComputedStyle(textBlock).lineHeight) || wordLineRect.height
  // 段落の最後の行には次の行が無く、すぐ後に次の段落の頭を送るので、先の行を見せるために送ると続けて 2 回動く
  const isLastLine = wordLineRect.bottom + lineHeight / 2 > textBlock.getBoundingClientRect().bottom
  const visibleBottom = wordLineRect.bottom + settlingDistance + (isLastLine ? 0 : lineHeight)
  // 語の上端で見ると、送った語と字の大きさが違う同じ行の語（インラインコードとその前後）で上端が数 px ずれて送り直すので、語の行がまるごと上に出たときだけ送る
  const isAboveTarget = wordLineRect.bottom + settlingDistance <= targetTop
  if (!isAboveTarget && visibleBottom <= dock.getBoundingClientRect().top) return false
  scroller.scrollTo({ behavior: readScrollBehavior(), top: scroller.scrollTop + wordLineRect.top - targetTop })
  return true
}

/**
 * 読み上げ中の段落（activeBlockIndex）を追って本文をスクロールし、利用者がホイール・タッチ・キーで本文を動かしたら追うのをやめる。段落が変わると段落の頭を上へ送り、
 * 読み上げ中の語（READING_WORD_ATTRIBUTE の付いた要素）の次の行が読み上げのバーの上端を越えるか、語が段落の頭を送る位置より上に外れたら、語の行を段落の頭と同じ所まで送る。
 * 窓の大きさが変わったときは、一時停止中でも読み上げ中の語を見直す。
 * 単語のカードを開いている間は送らず、閉じたら、開いている間に段落が変わっていれば段落の頭を送り、語の行は今の位置で同じ決まりで見て送る。
 * 追っているか、本文に付ける wheel・touchmove の handler、追うのを再開する関数を返す。読み上げが終わると追う状態に戻す
 */
export function useReadingAutoScroll({ activeBlockIndex, dockRef, isWordCardOpen, readingSegmentStart }: {
  /**
   * 読み上げ中（一時停止中を含む）の段落。null なら追わない
   */
  activeBlockIndex: number | null
  /**
   * 本文の下に張り付く読み上げのバーの外側の要素。読み上げ中の語はこの要素の上端より下に入れない
   */
  dockRef: RefObject<HTMLElement | null>
  isWordCardOpen: boolean
  /**
   * 読み上げ中の語の、段落の中のセグメントの添字。単語の時刻が無いときと最初の語の前は null で、段落の頭だけを送る
   */
  readingSegmentStart: number | null
}): {
  isFollowing: boolean
  /**
   * 本文のスクロール領域に付ける
   */
  scrollHandlers: { onTouchMove: (event: SyntheticEvent<HTMLElement>) => void, onWheel: (event: SyntheticEvent<HTMLElement>) => void }
  resumeFollowing: () => void
} {
  const [isFollowing, setIsFollowing] = useState(true)
  const [previousBlockIndex, setPreviousBlockIndex] = useState(activeBlockIndex)
  const isReading = activeBlockIndex !== null
  const followedRef = useRef<Element | null>(null)
  // 単語のカードを閉じたときに、開いている間に段落が変わったかを見るため
  const scrolledBlockIndexRef = useRef<number | null>(null)

  // 読み上げが終わったら追う状態に戻す（描画中に前の値と比べて直す。Effect で直すと 1 回余分に描き直すため）
  if (previousBlockIndex !== activeBlockIndex) {
    setPreviousBlockIndex(activeBlockIndex)
    if (activeBlockIndex === null) setIsFollowing(true)
  }

  useEffect(() => {
    if (activeBlockIndex === null || !isFollowing) {
      // 読み上げを始め直したときと追うのを再開したときは、同じ段落でも段落の頭を送る
      scrolledBlockIndexRef.current = null
      return
    }
    // 開いている間に送ると、押した単語の隣に出したカードが単語から離れ、読んでいる行を覆う
    if (isWordCardOpen || scrolledBlockIndexRef.current === activeBlockIndex) return
    followedRef.current = scrollToBlock(activeBlockIndex)
    scrolledBlockIndexRef.current = activeBlockIndex
  }, [activeBlockIndex, isFollowing, isWordCardOpen])

  /**
   * 段落を追っていて、単語のカードを開いておらず、読み上げ中の語があれば、語の行を keepWordLineInView で見て、送ったら最後に送った先（followedRef）を語にする。
   * followed は送り終えた後の位置で見る基準の要素で、null なら今の位置で見る
   */
  const followReadingWord = useCallback((followed: Element | null) => {
    if (activeBlockIndex === null || readingSegmentStart === null || !isFollowing || isWordCardOpen) return
    const section = findBlockSection(activeBlockIndex)
    const word = section?.querySelector(`[${READING_WORD_ATTRIBUTE}]`)
    if (!section || !word || !dockRef.current) return
    if (keepWordLineInView({ dock: dockRef.current, followed, section, word })) followedRef.current = word
  }, [activeBlockIndex, dockRef, isFollowing, isWordCardOpen, readingSegmentStart])

  useEffect(() => {
    followReadingWord(followedRef.current)
  }, [followReadingWord])

  // 単語のカードを開く時は、カードを単語の隣に置くために送りの途中でも本文を止めるので、最後に送った先に着くとは限らない。閉じた後は今の位置で見る
  useEffect(() => {
    if (isWordCardOpen) followedRef.current = null
  }, [isWordCardOpen])

  // 端末を回すなどで窓の大きさが変わると、本文の行が組み直されて最後に送った先も動き、送った位置に着くとは限らない。
  // 一時停止中は次の語が来ないので、次の語を待たずにその場で見直す
  useEffect(() => {
    if (!isReading) return
    /**
     * 最後に送った先（followedRef）を空にし、読み上げ中の語を今の位置で見て、外れていれば語の行を送る
     */
    const recheckReadingWord = () => {
      followedRef.current = null
      followReadingWord(null)
    }
    window.addEventListener("resize", recheckReadingWord)
    return () => window.removeEventListener("resize", recheckReadingWord)
  }, [followReadingWord, isReading])

  // scrollIntoView が起こすスクロールは scroll イベントだけなので、利用者が動かしたことは wheel / touchmove / キーで見分ける
  useEffect(() => {
    if (!isReading) return
    /**
     * 本文をスクロールするキー（SCROLL_KEYS）が押されたら、段落を追うのをやめる。IME の変換中・修飾キーつき・入力欄のキーと、押せる要素での Space は見ない
     */
    const stopOnScrollKey = (event: KeyboardEvent) => {
      if (event.isComposing || event.metaKey || event.ctrlKey || event.altKey || isEditableTarget(event.target)) return
      // ボタン・リンクにフォーカスがあるときの Space は押す操作で、スクロールしない
      if (event.key === " " && isActivatableTarget(event.target)) return
      if (SCROLL_KEYS.includes(event.key)) setIsFollowing(false)
    }
    window.addEventListener("keydown", stopOnScrollKey)
    return () => window.removeEventListener("keydown", stopOnScrollKey)
  }, [isReading])

  const scrollHandlers = useMemo(() => {
    /**
     * 読み上げ中に、本文か、本文を含む送れる箱（ページ）を送るホイール・タッチが起きたら、段落を追うのをやめる
     */
    const stopFollowing = (event: SyntheticEvent<HTMLElement>) => {
      if (!isReading) return
      const target = event.target as Element
      // portal で本文の外に描いた単語のカードの中の送りも、React の木をたどって届く。送られるのが語義の一覧か、送れる箱が無い（本文の列だけが送られる画面）ときは本文が動かないので見ない。
      // ページ全体が送れる画面では、一覧の外の送りがページへ伝わって本文が動く
      if (!event.currentTarget.contains(target) && !findWheelScrollTarget(target)?.contains(event.currentTarget)) return
      setIsFollowing(false)
    }
    return { onTouchMove: stopFollowing, onWheel: stopFollowing }
  }, [isReading])

  /**
   * 段落を追う状態に戻す。追っていなかったときは、上の Effect がすぐに読み上げ中の段落までスクロールする
   */
  const resumeFollowing = useCallback(() => setIsFollowing(true), [])

  return { isFollowing, resumeFollowing, scrollHandlers }
}
