/**
 * 頁をまたぐ動き（View Transitions）の種類。markPageTransition で html の data-page-transition に付け、globals.css で動きを選ぶ。
 * 種類の付かない行き来（下のタブ・サイドバー・戻る・進む）は、切り替わるだけにする
 */
export const PAGE_TRANSITION_TYPES = {
  /**
   * 完了の区画の「ボードに戻る」。節の頁が縮んで薄くなり、ホームの頁（読み込み中なら骨組み）が寄ってくる
   */
  boardReturn: "board-return",
  /**
   * ホームの次の 1 マスのカードから、そのマスの文法の節へ。カードが節の見出しの区画へ広がる
   */
  tileEnter: "tile-enter",
} as const

export type PageTransitionType = (typeof PAGE_TRANSITION_TYPES)[keyof typeof PAGE_TRANSITION_TYPES]

/**
 * 頁をまたぐ動きで、根（root）の写しから外して動かさないナビの写しの名前（view-transition-name）。globals.css でこの名前の動きを止める
 */
export const PAGE_TRANSITION_NAV_NAMES = {
  bottom: "app-nav-bottom",
  side: "app-nav-side",
  top: "app-nav-top",
} as const

/**
 * マスに入る動き（tileEnter）で、カードと節の見出しの区画を結ぶ印の props。付けた要素に globals.css が写しの名前を付ける
 */
export const TILE_ENTER_MORPH_PROPS = { "data-tile-enter-morph": "" } as const

/**
 * 種類を付けたまま頁の切り替えが始まらないときに、種類を外すまでの時間。外した後に切り替わったときは、動かずに切り替わるだけになる
 */
const PAGE_TRANSITION_MARK_LIMIT_MS = 10_000

let latestMarkId = 0

/**
 * 頁をまたぐ動き（View Transitions の疑似要素の animation）のうち、今動いているものを返す。Web Animations の無い環境（テストの jsdom）では空
 */
const readPageTransitionAnimations = (): Animation[] => {
  const root = document.documentElement
  if (typeof root.getAnimations !== "function") return []
  return root.getAnimations({ subtree: true }).filter((animation) => {
    const effect = animation.effect
    return effect !== null && "pseudoElement" in effect && typeof effect.pseudoElement === "string" && effect.pseudoElement.startsWith("::view-transition")
  })
}

/**
 * 動いている animation が終わるか取り消されるまで待つ
 */
const waitForAnimationsSettled = async (animations: Animation[]): Promise<void> => {
  // 頁の切り替えが終わると React が animation を取り消す（finished が reject になる）ので、取り消しも終わりとして待つ
  await Promise.allSettled(animations.map(async animation => animation.finished))
}

/**
 * 次の頁の切り替えの動きの種類（type）を html の data-page-transition に付け、切り替えの動きが終わったら外す。
 * 切り替えが始まらないまま PAGE_TRANSITION_MARK_LIMIT_MS 経ったときも外す。View Transitions の無いブラウザでは何もしない
 */
export const markPageTransition = (type: PageTransitionType) => {
  // 切り替えが始まらないので、種類を付けると PAGE_TRANSITION_MARK_LIMIT_MS の間、毎コマ animation を調べ続けることになる
  if (typeof document.startViewTransition !== "function") return
  const root = document.documentElement
  const markId = ++latestMarkId
  const markedAt = performance.now()
  root.dataset.pageTransition = type
  /**
   * 後から別の種類を付けていなければ、付けた種類を外す
   */
  const clearMark = () => {
    if (markId === latestMarkId) delete root.dataset.pageTransition
  }
  /**
   * 切り替えの動きが始まるまで毎コマ見て、始まったら終わるのを待って外す
   */
  const clearAfterTransition = async () => {
    if (markId !== latestMarkId) return
    const animations = readPageTransitionAnimations()
    if (animations.length > 0) {
      await waitForAnimationsSettled(animations)
      clearMark()
      return
    }
    if (performance.now() - markedAt > PAGE_TRANSITION_MARK_LIMIT_MS) {
      clearMark()
      return
    }
    requestAnimationFrame(() => void clearAfterTransition())
  }
  requestAnimationFrame(() => void clearAfterTransition())
}

/**
 * html の data-page-transition に付いている頁をまたぐ動きの種類が type かを返す。サーバーの描画（document が無い）では false
 */
export const isPageTransitionMarked = (type: PageTransitionType): boolean =>
  typeof document !== "undefined" && document.documentElement.dataset.pageTransition === type

/**
 * 頁をまたぐ動きが動いていれば、終わるまで待つ。動いていなければすぐに戻る
 */
export const waitForPageTransitionEnd = async (): Promise<void> => {
  await waitForAnimationsSettled(readPageTransitionAnimations())
}
