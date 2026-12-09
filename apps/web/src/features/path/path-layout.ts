export type TilePoint = {
  x: number
  y: number
}

export type CageSide = "left" | "right"

/**
 * 画面の上端からの上端と下端（getBoundingClientRect の top と bottom）
 */
export type VerticalSpan = {
  bottom: number
  top: number
}

/**
 * 画面の左端からの左端と右端（getBoundingClientRect の left と right）
 */
export type HorizontalSpan = {
  left: number
  right: number
}

/**
 * 中央からの横のずれ（px）。Duolingo の正弦の並べ方と違う、不規則な「ホタルの飛び方」にする
 */
export const TILE_OFFSETS = [-30, 40, 68, 10, -70, -104] as const

export const TILE_SPACING = 125

/**
 * ルミの頭が見出しの帯に重ならないように、最初のマスを帯から離す
 */
export const TRACK_PADDING_TOP = 100

export const TRACK_PADDING_BOTTOM = 72

/**
 * ルミの足をマスの上面の奥に置き、現在地のマスのアイコンを体で隠さない
 */
export const LUMI_LIFT = 20

/**
 * 現在地に立つルミの絵の大きさと、足の位置から絵の上端までの高さ
 */
export const PATH_LUMI_SIZE = 84

export const PATH_LUMI_HEAD_HEIGHT = 77

/**
 * 次の 1 マスのカードが最後のマスに付いたとき、トラックの下端からはみ出す分。マスの下に出すとき（BELOW）とマスの横に出すとき（SIDE）、
 * カードの下の段（挑戦中の読解の知らせ）が入ったときに足す分（FOOTER）。トラックの下に空きを足さないと、現在地へ送ってもカードが下のタブの裏に残る
 */
export const NEXT_CARD_BELOW_SPACE = 176

export const NEXT_CARD_SIDE_SPACE = 56

export const NEXT_CARD_FOOTER_SPACE = 110

const SWING_MIN_WIDTH = 100

const SWING_RANGE = 260

const NEXT_CARD_LEFT_THRESHOLD = 20

const SCROLL_ANCHOR_RATIO = 0.4

const REWARD_LUMI_STAND = { x: 24, y: 6 }

const REWARD_CAGE_POINT = { x: 22, y: -12 }

/**
 * 振れ幅を画面幅に合わせて縮める倍率。buildTileLeft の CSS の式と同じ値にする
 */
export const calculateSwing = (boardWidth: number): number =>
  Math.max(0, Math.min(1, (boardWidth - SWING_MIN_WIDTH) / SWING_RANGE))

/**
 * ユニットが変わるたびに左右を反転する
 */
export const resolveTileOffset = (tileIndex: number, unitIndex: number): number => {
  const offset = TILE_OFFSETS[tileIndex % TILE_OFFSETS.length]
  return unitIndex % 2 === 0 ? offset : -offset
}

export const calculateTileTop = (tileIndex: number): number => TRACK_PADDING_TOP + tileIndex * TILE_SPACING

export const calculateTrackHeight = (tileCount: number): number =>
  TRACK_PADDING_TOP + Math.max(0, tileCount - 1) * TILE_SPACING + TRACK_PADDING_BOTTOM

/**
 * マスの横の位置を CSS（コンテナの幅の単位）で決める。JS で幅を測ってから並べると、サーバーで描いた HTML の位置と違い、読み込みの後にずれる
 */
export const buildTileLeft = (offset: number): string =>
  `calc(50% + ${offset} * min(1px, (100cqw - ${SWING_MIN_WIDTH}px) / ${SWING_RANGE}))`

/**
 * buildTileLeft の 50% を 50cqw にしたもの。疑似要素の中では % がその要素の幅になるので、カードの三角の中でも同じ値になるようにする
 */
export const buildTileX = (offset: number): string =>
  `calc(50cqw + ${offset} * min(1px, (100cqw - ${SWING_MIN_WIDTH}px) / ${SWING_RANGE}))`

/**
 * SVG の道の座標は cqw で書けないので、測った幅から CSS と同じ式で出す
 */
export const calculateTilePoints = ({
  boardWidth,
  tileCount,
  unitIndex,
}: {
  boardWidth: number
  tileCount: number
  unitIndex: number
}): TilePoint[] =>
  Array.from({ length: tileCount }, (_, tileIndex) => ({
    x: Math.round(boardWidth / 2 + resolveTileOffset(tileIndex, unitIndex) * calculateSwing(boardWidth)),
    y: calculateTileTop(tileIndex),
  }))

/**
 * 前のマスの下端から次のマスの上端へ、進む向きに膨らむ弧でつなぐ
 */
export const buildConnectorPath = (from: TilePoint, to: TilePoint): string => {
  const controlX = (from.x + to.x) / 2 + (to.x > from.x ? 26 : -26)
  const controlY = (from.y + to.y) / 2
  return `M${from.x} ${from.y + 34} Q${controlX} ${controlY} ${to.x} ${to.y - 36}`
}

/**
 * カードのあるトラックの下に足す空き。カードより後ろのマスがあれば、その分だけはみ出しが減る。
 * はみ出す分は置き場所（マスの下か横か）と下の段の有無で変わり、どちらも CSS で決まるので、トラックの CSS 変数で受ける
 */
export const buildNextCardTrackMargin = (tilesAfterCard: number): string =>
  `max(0px, calc(var(--next-card-space) + var(--next-card-footer-space) - ${tilesAfterCard * TILE_SPACING}px))`

/**
 * 中央より右のマスはカードを左に出し、画面の端で切れないようにする
 */
export const isNextCardOnLeft = (offset: number): boolean => offset > NEXT_CARD_LEFT_THRESHOLD

/**
 * 籠は外側（画面の端の側）に置く。境目を次の 1 マスのカードと同じにして、カードがいつも籠と反対側に出るようにする
 */
export const resolveCageSide = (offset: number): CageSide => (isNextCardOnLeft(offset) ? "right" : "left")

/**
 * 報酬のマスでは、籠に重ならないよう籠の内側の手前に立たせる
 */
export const resolveLumiStand = ({ isReward, offset }: { isReward: boolean, offset: number }): TilePoint => {
  if (!isReward) return { x: 0, y: -LUMI_LIFT }
  return { x: resolveCageSide(offset) === "left" ? REWARD_LUMI_STAND.x : -REWARD_LUMI_STAND.x, y: REWARD_LUMI_STAND.y }
}

export const resolveCagePoint = (offset: number): TilePoint => ({
  x: resolveCageSide(offset) === "left" ? -REWARD_CAGE_POINT.x : REWARD_CAGE_POINT.x,
  y: REWARD_CAGE_POINT.y,
})

/**
 * 現在地へ送るときにカードの下に空ける高さ。下のタブ（marginBottom）に加え、画面の下に重ねた知らせがカードと横に重なるなら、
 * 知らせの上端から gap だけ空ける
 */
export const calculateCardBottomInset = ({
  card,
  gap,
  marginBottom,
  notice,
  viewportHeight,
}: {
  card: HorizontalSpan
  gap: number
  marginBottom: number
  notice: HorizontalSpan & { top: number } | null
  viewportHeight: number
}): number => {
  const isNoticeOverCard = notice !== null && isOverlappingHorizontally(card, notice)
  return Math.max(marginBottom, isNoticeOverCard ? viewportHeight - notice.top : 0) + gap
}

/**
 * 画面の下に重ねた知らせが、カードの下端から gap までを覆うか
 */
export const isCardCoveredByNotice = ({
  card,
  gap,
  notice,
}: {
  card: HorizontalSpan & { bottom: number }
  gap: number
  notice: HorizontalSpan & { top: number }
}): boolean => isOverlappingHorizontally(card, notice) && card.bottom + gap > notice.top

const isOverlappingHorizontally = (a: HorizontalSpan, b: HorizontalSpan): boolean => a.left < b.right && a.right > b.left

/**
 * 現在地のマスを画面の上から 40% に、カードの下端を画面（下のタブの上）に入れる位置。全部は入らないときは、
 * カードの主要ボタン（actionBottom）> ルミの頭（lumiTop。上のバー topInset に隠さない）> カードの下端 > マスの 40% の順に優先する。
 * lumiTop はジャンプの演出があるときだけ渡す。演出ではカードが跳び終える先のマスにあり、跳ぶ前のルミとカードの両方が 375px の画面に入らないことがあるため。
 * マスとカードがもう画面に入っていても 40% まで送る。今の位置がもうその位置か、それより下なら動かさない（null）。
 * 長いページから戻ってルミが上に隠れているときだけは戻す。
 * 送った位置でユニットの帯（unitHeader）が上で途中から切れるなら、帯を丸ごと隠して縮めた帯（stickyBand）を出す位置まで送る。
 * 隠すとルミの頭が隠れるとき・ページの終わり（maxScrollY）まで送っても隠れないときは帯が丸ごと見える位置まで戻し、
 * 戻すとカード（入らないときは主要ボタン）が下に出るときは切れたままにする
 */
export const calculateScrollTarget = ({
  actionBottom,
  bottomInset,
  cardBottom,
  elementTop,
  lumiTop,
  maxScrollY = Number.POSITIVE_INFINITY,
  scrollY,
  stickyBand,
  topInset,
  unitHeader,
  viewportHeight,
}: {
  actionBottom: number
  bottomInset: number
  cardBottom: number
  elementTop: number
  lumiTop?: number
  maxScrollY?: number
  scrollY: number
  stickyBand?: VerticalSpan
  topInset: number
  unitHeader?: VerticalSpan
  viewportHeight: number
}): number | null => {
  const calculateTargetShowing = (bottom: number): number => scrollY + bottom - (viewportHeight - bottomInset)
  const tileTarget = scrollY + elementTop - viewportHeight * SCROLL_ANCHOR_RATIO
  const lumiLimit = lumiTop === undefined ? Number.POSITIVE_INFINITY : scrollY + lumiTop - topInset
  const cardTarget = calculateTargetShowing(cardBottom)
  const actionTarget = calculateTargetShowing(actionBottom)
  const preferred = Math.min(Math.max(tileTarget, cardTarget, scrollY), lumiLimit)
  const target = Math.max(preferred, actionTarget)
  const snapped = stickyBand && unitHeader
    ? snapToUnitHeader({ bottomLimit: Math.max(actionTarget, Math.min(cardTarget, target)), hideLimit: Math.min(lumiLimit, maxScrollY), scrollY, stickyBand, target, unitHeader })
    : target
  const rounded = Math.round(snapped)
  return rounded === Math.round(scrollY) ? null : rounded
}

const snapToUnitHeader = ({
  bottomLimit,
  hideLimit,
  scrollY,
  stickyBand,
  target,
  unitHeader,
}: {
  bottomLimit: number
  hideLimit: number
  scrollY: number
  stickyBand: VerticalSpan
  target: number
  unitHeader: VerticalSpan
}): number => {
  /**
   * 帯の位置は小数なので、隠す側は切り上げ、見せる側は切り捨てて、丸めた後も帯の端が境目を越えないようにする
   */
  const hiddenTarget = Math.ceil(scrollY + unitHeader.bottom - stickyBand.bottom)
  const shownTarget = Math.floor(scrollY + unitHeader.top - stickyBand.top)
  const isCut = target > shownTarget && target < hiddenTarget
  if (!isCut) return target
  if (hiddenTarget <= hideLimit) return hiddenTarget
  return shownTarget >= bottomLimit ? shownTarget : target
}

/**
 * 縮めた帯に出すユニット。帯の下端が縮めた帯の下端（revealBottom）より上に出て、まだ終わりが縮めた帯より下にあるユニット。
 * 帯が見えている間と、ユニットを通り過ぎて次のユニットの帯がまだ見えている間は null
 */
export const findStuckUnitKey = (
  units: { bottom: number, headerBottom: number, key: string }[],
  revealBottom: number,
): string | null => units.find(unit => unit.headerBottom <= revealBottom && unit.bottom > revealBottom)?.key ?? null
