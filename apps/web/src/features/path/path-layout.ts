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
 * ルミの絵の接地の基準（240 の枠の y = 208）の、枠の高さに対する割合
 */
export const LUMI_GROUND_RATIO = 208 / 240

/**
 * 現在地に立つルミの絵の大きさと、足の位置（接地の基準）から絵の上端までの高さ
 */
export const PATH_LUMI_SIZE = 84

export const PATH_LUMI_HEAD_HEIGHT = LUMI_GROUND_RATIO * PATH_LUMI_SIZE

/**
 * 跳ぶ間のルミの頭の最高点の上に空ける高さ
 */
export const LUMI_APEX_TOP_GAP = 8

/**
 * 次の 1 マスのカードが最後のマスに付いたとき、トラックの下端からはみ出す分。マスの下に出すとき（BELOW）とマスの横に出すとき（SIDE）、
 * カードの下の段（挑戦中の読解の知らせ）が入ったときに足す分（FOOTER）。トラックの下に空きを足さないと、現在地へ送ってもカードが下のタブの裏に残る
 */
export const NEXT_CARD_BELOW_SPACE = 176

/**
 * マスの横のカードは見出しが 2 行に折れると約 193px になり、トラックの下端から 65px はみ出す。そのときも次のユニットの見出しとの間が空く高さにする
 */
export const NEXT_CARD_SIDE_SPACE = 80

export const NEXT_CARD_FOOTER_SPACE = 110

const SWING_MIN_WIDTH = 100

const SWING_RANGE = 260

const NEXT_CARD_LEFT_THRESHOLD = 20

const SCROLL_ANCHOR_RATIO = 0.4

const REWARD_LUMI_STAND = { x: 24, y: 6 }

const REWARD_CAGE_POINT = { x: 22, y: -12 }

/**
 * マスの横のずれ（振れ幅）を、ボードの幅に合わせて縮める倍率（0〜1）を返す。buildTileLeft の CSS の式と同じ値にする
 */
export const calculateSwing = (boardWidth: number): number =>
  Math.max(0, Math.min(1, (boardWidth - SWING_MIN_WIDTH) / SWING_RANGE))

/**
 * マスの、中央からの横のずれ（px）を返す。TILE_OFFSETS を繰り返して使い、ユニットが変わるたびに左右を反転する
 */
export const resolveTileOffset = (tileIndex: number, unitIndex: number): number => {
  const offset = TILE_OFFSETS[tileIndex % TILE_OFFSETS.length]
  return unitIndex % 2 === 0 ? offset : -offset
}

/**
 * ユニットのトラックの中での、マス（tileIndex）の縦の位置（px）を返す
 */
export const calculateTileTop = (tileIndex: number): number => TRACK_PADDING_TOP + tileIndex * TILE_SPACING

/**
 * マスの数から、ユニットのトラックの高さ（上下の余白を含む px）を返す
 */
export const calculateTrackHeight = (tileCount: number): number =>
  TRACK_PADDING_TOP + Math.max(0, tileCount - 1) * TILE_SPACING + TRACK_PADDING_BOTTOM

/**
 * マスの横の位置（CSS の left）を、コンテナの幅の単位（cqw）の式で作る。ずれ（offset）は calculateSwing と同じ倍率で縮む
 */
export const buildTileLeft = (offset: number): string =>
  // JS で幅を測ってから並べると、サーバーで描いた HTML の位置と違い、読み込みの後にずれる
  `calc(50% + ${offset} * min(1px, (100cqw - ${SWING_MIN_WIDTH}px) / ${SWING_RANGE}))`

/**
 * ルミが立つ点（足の位置）の横の位置（CSS の left）を、マスのずれ（offset）と、マスの中心から足までの横の差（standX）から作る
 */
export const buildLumiStandLeft = (offset: number, standX: number): string => `calc(${buildTileLeft(offset)} + ${standX}px)`

/**
 * マスの横の位置を、buildTileLeft の 50% を 50cqw にした CSS の式で作る
 */
export const buildTileX = (offset: number): string =>
  // 疑似要素の中では % がその要素の幅になるので、50cqw にしてカードの三角の中でも同じ値にする
  `calc(50cqw + ${offset} * min(1px, (100cqw - ${SWING_MIN_WIDTH}px) / ${SWING_RANGE}))`

/**
 * ユニットのマスの位置（横の中心 x と縦の位置 y）を、測ったボードの幅から CSS と同じ式で求める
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
  // SVG の道の座標は cqw で書けないので、CSS の式を測った幅で計算する
  Array.from({ length: tileCount }, (_, tileIndex) => ({
    x: Math.round(boardWidth / 2 + resolveTileOffset(tileIndex, unitIndex) * calculateSwing(boardWidth)),
    y: calculateTileTop(tileIndex),
  }))

/**
 * 前のマスの下端から次のマスの上端へ、進む向きに膨らむ弧の SVG の path を作る
 */
export const buildConnectorPath = (from: TilePoint, to: TilePoint): string => {
  const controlX = (from.x + to.x) / 2 + (to.x > from.x ? 26 : -26)
  const controlY = (from.y + to.y) / 2
  return `M${from.x} ${from.y + 34} Q${controlX} ${controlY} ${to.x} ${to.y - 36}`
}

/**
 * 次の 1 マスのカードがあるトラックの下に足す空き（CSS の式）を作る。カードのはみ出し（CSS 変数）から、カードより後ろのマスの分を引き、0 未満にはしない
 */
export const buildNextCardTrackMargin = (tilesAfterCard: number): string =>
  // はみ出しは置き場所（マスの下か横か）と下の段の有無で変わり、どちらも CSS で決まるので、トラックの CSS 変数で受ける
  `max(0px, calc(var(--next-card-space) + var(--next-card-footer-space) - ${tilesAfterCard * TILE_SPACING}px))`

/**
 * 次の 1 マスのカードを、マスの左に出すかを返す。中央より右のマスは、画面の端で切れないようカードを左に出す
 */
export const isNextCardOnLeft = (offset: number): boolean => offset > NEXT_CARD_LEFT_THRESHOLD

/**
 * 報酬のマスの蛍籠を置く側を決める。籠は外側（画面の端の側）に置き、境目を次の 1 マスのカードと同じにして、カードがいつも籠と反対側に出るようにする
 */
export const resolveCageSide = (offset: number): CageSide => (isNextCardOnLeft(offset) ? "right" : "left")

/**
 * マスの上でルミが立つ位置（マスの中心からのずれ）を決める。ふつうのマスは LUMI_LIFT だけ奥に、報酬のマスは籠に重ならないよう籠の内側の手前に立たせる
 */
export const resolveLumiStand = ({ isReward, offset }: { isReward: boolean, offset: number }): TilePoint => {
  if (!isReward) return { x: 0, y: -LUMI_LIFT }
  return { x: resolveCageSide(offset) === "left" ? REWARD_LUMI_STAND.x : -REWARD_LUMI_STAND.x, y: REWARD_LUMI_STAND.y }
}

/**
 * ユニットの中で最も大きい下への跳びの縦の移動。足の位置がほかのマスより下にある報酬のマスへの跳び
 */
export const HIGHEST_JUMP_DY = TILE_SPACING + resolveLumiStand({ isReward: true, offset: 0 }).y - resolveLumiStand({ isReward: false, offset: 0 }).y

/**
 * 報酬のマスの中心から、蛍籠を置く位置へのずれを返す。籠を置く側（resolveCageSide）で左右を変える
 */
export const resolveCagePoint = (offset: number): TilePoint => ({
  x: resolveCageSide(offset) === "left" ? -REWARD_CAGE_POINT.x : REWARD_CAGE_POINT.x,
  y: REWARD_CAGE_POINT.y,
})

/**
 * ボードで現在地へ送るとき、カードの下に空ける高さを返す。下のタブの高さ（marginBottom）と、画面の下に重ねた知らせがカードと横に重なるなら
 * 知らせの上端から画面の下端までの高さの、大きいほうに gap を足す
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
 * 画面の下に重ねた知らせがカードを隠すかを決める。知らせがカードと横に重なり、カードの下端から gap 下までが知らせの上端より下に出るときに true を返す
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

/**
 * 2 つの横の範囲（left〜right）が重なるかを返す。端が接するだけなら重ならないとする
 */
const isOverlappingHorizontally = (a: HorizontalSpan, b: HorizontalSpan): boolean => a.left < b.right && a.right > b.left

/**
 * ボードで、現在地のマスとカードを見せるスクロールの位置を返す。現在地のマスを画面の上から SCROLL_ANCHOR_RATIO の高さに、カードの下端を画面（下のタブの上）に入れる位置にし、
 * 全部は入らないときは、カードの主要ボタン（action）の上端（上のバーと縮めた帯 actionTopInset に隠さない）> 主要ボタンの下端（下のタブと知らせ bottomInset に隠さない）>
 * ルミの頭（lumiTop。上のバー topInset に隠さない）> カードの下端 > マスの高さの順に優先する。
 * マスとカードがもう画面に入っていてもマスをその高さまで送るが、今の位置がもうその位置か、それより下なら動かさない（null）。ルミの頭（長いページから戻ったとき）か主要ボタンが上に隠れているときだけは戻す。
 * 送った位置でユニットの帯（unitHeader）が上で途中から切れるなら、帯を丸ごと隠して縮めた帯（stickyBand）を出す位置まで送る。
 * 隠すとルミの頭が隠れるとき・ページの終わり（maxScrollY）まで送っても隠れないときは帯が丸ごと見える位置まで戻し、
 * 戻すとカード（入らないときは主要ボタン）が下に出るときは切れたままにする。
 * 縮めた帯を出す位置で、帯の下端がカードの主要ボタンより上の字の行（headingLines）を途中で横切るなら、行を帯の下に全部出す位置か帯の裏に全部入れる位置の近いほうへずらす。
 * 出す位置は主要ボタンの下端を bottomInset の上に残し、ユニットの帯を隠したままにできるときだけ、入れる位置は主要ボタンの上端・ルミの頭・ページの終わりの限りを越えないときだけ使う
 */
export const calculateScrollTarget = ({
  action,
  actionTopInset,
  bottomInset,
  cardBottom,
  elementTop,
  headingLines,
  lumiTop,
  maxScrollY = Number.POSITIVE_INFINITY,
  scrollY,
  stickyBand,
  topInset,
  unitHeader,
  viewportHeight,
}: {
  action: VerticalSpan
  actionTopInset: number
  bottomInset: number
  cardBottom: number
  elementTop: number
  headingLines?: VerticalSpan[]
  lumiTop?: number
  maxScrollY?: number
  scrollY: number
  stickyBand?: VerticalSpan
  topInset: number
  unitHeader?: VerticalSpan
  viewportHeight: number
}): number | null => {
  /**
   * 画面の中の位置 bottom を、画面の下端（下のタブの上）に合わせるスクロールの位置を返す
   */
  const calculateTargetShowing = (bottom: number): number => scrollY + bottom - (viewportHeight - bottomInset)
  const tileTarget = scrollY + elementTop - viewportHeight * SCROLL_ANCHOR_RATIO
  // ルミの頭は、ジャンプの演出があるとき（lumiTop を渡したとき）だけ見る。演出ではカードが跳び終える先のマスにあり、
  // 跳ぶ前のルミとカードの両方が 375px の画面に入らないことがあるため
  const lumiLimit = lumiTop === undefined ? Number.POSITIVE_INFINITY : scrollY + lumiTop - topInset
  const cardTarget = calculateTargetShowing(cardBottom)
  const actionTarget = calculateTargetShowing(action.bottom)
  const actionTopLimit = scrollY + action.top - actionTopInset
  const preferred = Math.min(Math.max(tileTarget, cardTarget, scrollY), lumiLimit)
  // 低い画面で下の知らせが高いと、主要ボタンが上の帯と知らせの間に入りきらない。閉じられない帯の裏には入れず、閉じられる知らせを主要ボタンに重ねる
  const target = Math.min(Math.max(preferred, actionTarget), actionTopLimit)
  const snapped = stickyBand && unitHeader
    ? snapToUnitHeader({ bottomLimit: Math.max(actionTarget, Math.min(cardTarget, target)), hideLimit: Math.min(lumiLimit, maxScrollY), scrollY, stickyBand, target, unitHeader })
    : target
  const aligned = stickyBand && unitHeader && headingLines
    ? alignLinesToStickyBand({ hideLimit: Math.min(actionTopLimit, lumiLimit, maxScrollY), lines: headingLines, scrollY, showLimit: actionTarget, stickyBand, target: snapped, unitHeader })
    : snapped
  const rounded = Math.round(aligned)
  return rounded === Math.round(scrollY) ? null : rounded
}

/**
 * スクロールの位置 target でユニットの帯（unitHeader）が上で途中から切れるなら、位置を直して返す。帯を丸ごと隠す位置が hideLimit 以下ならそこへ送り、
 * そうでなければ帯が丸ごと見える位置が bottomLimit 以上ならそこへ戻し、どちらもだめなら target のまま
 */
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
  const hiddenTarget = calculateUnitHeaderHiddenTarget({ scrollY, stickyBand, unitHeader })
  // 帯の位置は小数なので、見せる側は切り捨てて、丸めた後も帯の上端が境目を越えないようにする
  const shownTarget = Math.floor(scrollY + unitHeader.top - stickyBand.top)
  const isUnitHeaderCut = target > shownTarget && target < hiddenTarget
  if (!isUnitHeaderCut) return target
  if (hiddenTarget <= hideLimit) return hiddenTarget
  return shownTarget >= bottomLimit ? shownTarget : target
}

/**
 * ユニットの帯（unitHeader）が縮めた帯（stickyBand）の下端より上に丸ごと隠れ、縮めた帯が出るスクロールの位置のうち、いちばん上の位置を整数に切り上げて返す
 */
const calculateUnitHeaderHiddenTarget = ({
  scrollY,
  stickyBand,
  unitHeader,
}: {
  scrollY: number
  stickyBand: VerticalSpan
  unitHeader: VerticalSpan
}): number =>
  // 帯の位置は小数なので切り上げ、丸めた後も帯の下端が縮めた帯の下端より下に残らないようにする
  Math.ceil(scrollY + unitHeader.bottom - stickyBand.bottom)

/**
 * スクロールの位置 target で縮めた帯（stickyBand）が出ていて、帯の下端が字の行（lines）を途中で横切るなら、行を帯の下に全部出す位置と帯の裏に全部入れる位置のうち、
 * target に近いほうを返す。出す位置は showLimit 以上でユニットの帯（unitHeader）を隠したままの位置、入れる位置は hideLimit 以下の位置だけを使い、
 * どちらも使えないときと、target で縮めた帯が出ないときは target のまま
 */
const alignLinesToStickyBand = ({
  hideLimit,
  lines,
  scrollY,
  showLimit,
  stickyBand,
  target,
  unitHeader,
}: {
  hideLimit: number
  lines: VerticalSpan[]
  scrollY: number
  showLimit: number
  stickyBand: VerticalSpan
  target: number
  unitHeader: VerticalSpan
}): number => {
  const unitHeaderHiddenTarget = calculateUnitHeaderHiddenTarget({ scrollY, stickyBand, unitHeader })
  if (target < unitHeaderHiddenTarget) return target
  // 帯の下端は、スクロールの位置が行を帯の下に全部出す位置（shownTarget）と帯の裏に全部入れる位置（hiddenTarget）の間にあるときだけ、その行を横切る。
  // 行は上から重ならずに並ぶので、横切る行の上端か下端に帯の下端を合わせれば、ほかの行も横切らない。
  // 行の位置は小数なので、出す側は切り捨て、入れる側は切り上げて、丸めた後も帯の下端が行を横切らないようにする
  const cutLine = lines
    .map(line => ({ hiddenTarget: Math.ceil(scrollY + line.bottom - stickyBand.bottom), shownTarget: Math.floor(scrollY + line.top - stickyBand.bottom) }))
    .find(line => target > line.shownTarget && target < line.hiddenTarget)
  if (cutLine === undefined) return target
  const canShow = cutLine.shownTarget >= Math.max(showLimit, unitHeaderHiddenTarget)
  const canHide = cutLine.hiddenTarget <= hideLimit
  if (canShow && (!canHide || target - cutLine.shownTarget <= cutLine.hiddenTarget - target)) return cutLine.shownTarget
  return canHide ? cutLine.hiddenTarget : target
}

/**
 * 籠が開くと、屋根と光の粒が籠の上にこの高さまで出る
 */
const CAGE_OPEN_OVERFLOW = 48

/**
 * span が見える範囲（visible）に収まっているかを判定する
 */
export const isSpanInside = (span: VerticalSpan, visible: VerticalSpan): boolean => span.top >= visible.top && span.bottom <= visible.bottom

/**
 * 1 歩で塗るマス（tile。まとめて塗るマスを含めた範囲）と、ユニットを終える歩なら籠（cage）が開くところと、跳ぶ歩ならルミが着くマス（jump.landing）と跳ぶ間の頭の最高点（jump.apex）を
 * 見せるスクロールの位置を返す。マスと籠と着くマスが見える範囲（visible。上下のバーと縮めた帯を除いた画面）に入り、頭が apex.allowedTop より下にあれば null。
 * 入っていなければ、マスと籠（isCageOpening なら籠の上に出る開く動きも）と跳ぶところを合わせた範囲を見える範囲の中ほどに置く。入りきらなければ、頭と塗るマスと籠を見せたまま着くマスをできるだけ見せ、
 * それも入らなければ塗るマスと籠だけを中ほどに置き、それも入りきらなければ下端をそろえて籠の側を見せる。位置は 0〜maxScrollY に収め、収めた結果が今の位置と同じなら null
 */
export const calculateStepRevealTarget = ({
  cage,
  isCageOpening,
  jump,
  maxScrollY,
  scrollY,
  tile,
  visible,
}: {
  cage: VerticalSpan | null
  /**
   * 籠が開く動きをするか（動きを減らす設定では開く動きをしない）
   */
  isCageOpening: boolean
  jump?: { apex?: { allowedTop: number, top: number }, landing: VerticalSpan }
  maxScrollY: number
  scrollY: number
  tile: VerticalSpan
  visible: VerticalSpan
}): number | null => {
  const apex = jump?.apex
  const isJumpInside = jump === undefined || (isSpanInside(jump.landing, visible) && (apex === undefined || apex.top >= apex.allowedTop))
  if (isSpanInside(tile, visible) && (cage === null || isSpanInside(cage, visible)) && isJumpInside) return null
  const stepTop = cage === null ? tile.top : Math.min(cage.top - (isCageOpening ? CAGE_OPEN_OVERFLOW : 0), tile.top)
  const stepBottom = cage === null ? tile.bottom : Math.max(cage.bottom, tile.bottom)
  // それぞれの範囲の下端を見せるのに要る最小の送り（min）と、上端を見せたままにできる最大の送り（max）
  const stepShiftRange = { max: stepTop - visible.top, min: stepBottom - visible.bottom }
  const headShiftRange = { max: Math.min(stepShiftRange.max, apex === undefined ? Number.POSITIVE_INFINITY : apex.top - apex.allowedTop), min: stepShiftRange.min }
  const jumpShiftRange = jump === undefined
    ? null
    : { max: Math.min(headShiftRange.max, jump.landing.top - visible.top), min: Math.max(headShiftRange.min, jump.landing.bottom - visible.bottom) }
  const shift = jumpShiftRange !== null && jumpShiftRange.min <= jumpShiftRange.max
    ? (jumpShiftRange.min + jumpShiftRange.max) / 2
    : jumpShiftRange !== null && headShiftRange.min <= headShiftRange.max
      ? Math.min(Math.max(jumpShiftRange.min, headShiftRange.min), headShiftRange.max)
      : stepShiftRange.min <= stepShiftRange.max ? (stepShiftRange.min + stepShiftRange.max) / 2 : stepShiftRange.min
  const target = Math.round(Math.min(Math.max(scrollY + shift, 0), maxScrollY))
  return target === Math.round(scrollY) ? null : target
}

/**
 * 縮めた帯に出すユニットのキーを返す。帯の下端が縮めた帯の下端（revealBottom）より上に出て、まだ終わりが縮めた帯より下にあるユニット。
 * 帯が見えている間と、ユニットを通り過ぎて次のユニットの帯がまだ見えている間は null
 */
export const findStuckUnitKey = (
  units: { bottom: number, headerBottom: number, key: string }[],
  revealBottom: number,
): string | null => units.find(unit => unit.headerBottom <= revealBottom && unit.bottom > revealBottom)?.key ?? null
