import { TodayPanelSkeletonSlot } from "@/components/features/home/TodayPanelSkeletonSlot"
import { TILE_SIZE_CLASS } from "@/components/features/path/PathTile"
import { LOADING_WAIT_LUMI_SIZE, LoadingWait } from "@/components/ui/LoadingWait"
import { Panel } from "@/components/ui/Panel"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"
import {
  buildTileLeft,
  calculateTileTop,
  calculateTrackHeight,
  LUMI_LIFT,
  PATH_LUMI_HEAD_HEIGHT,
  PATH_LUMI_SIZE,
  resolveTileOffset,
} from "@/features/path/path-layout"

const SKELETON_TILE_COUNT = 5

const ROW_SKELETON_CLASS = "flex min-h-14 items-center justify-between border-t border-line py-1.5"

/**
 * 待ちのルミは 1 つめのマスに立つルミの場所に出す。ボードのルミより大きいので、中心をそろえるよう大きさの差の半分だけ上げる
 */
const WAIT_LUMI_INSET = (LOADING_WAIT_LUMI_SIZE - PATH_LUMI_SIZE) / 2

const WAIT_LUMI_TOP = calculateTileTop(0) - LUMI_LIFT - PATH_LUMI_HEAD_HEIGHT - WAIT_LUMI_INSET

/**
 * ホームを読み込む間に出す骨組み。今日の記録のパネルと、ユニットの見出し・SKELETON_TILE_COUNT 個のマスの形を灰色で並べ、1 つめのマスの上に待ちのルミと文を出す
 * （1024px 未満は本文の上に札で重ねる）。「ボードに戻る」で開いたときは、1024px 未満で今日の記録のパネルを外す
 */
export default function HomeLoading() {
  return (
    <main className="relative mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
      <LoadingStatus />
      {/* 1024px 未満は今日の記録がボードの上にあり、1 つめのマスがファーストビューの下端（640px 未満は下のタブのすぐ上）に来るので、ルミは本文の上に札で重ねる。
          「ボードに戻る」で今日の記録を外したときも、どの骨組みでも待ちの出し方が同じになるよう札のままにする */}
      <LoadingWait className="lg:hidden" placement="card" position="upper" variant="lumi" />
      <TodayPanelSkeletonSlot>
        <Panel as="div" className="self-start lg:col-start-2 lg:row-start-1" variant="slab">
          <Skeleton className="h-[26px] w-28" />
          <div className="mt-3">
            {[0, 1].map(row => (
              <div key={row} className={ROW_SKELETON_CLASS}>
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
            {[2, 3].map(row => (
              <div key={row} className={`${ROW_SKELETON_CLASS} max-lg:hidden`}>
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
            <div className="flex min-h-11 items-center border-t border-line lg:hidden">
              <Skeleton className="h-4 w-40" />
            </div>
          </div>
        </Panel>
      </TodayPanelSkeletonSlot>
      <div className="mx-auto w-full max-w-[480px] lg:col-start-1 lg:row-start-1">
        <Skeleton className="h-[203px] w-full sm:h-[180px]" radius="card" />
        <div className="@container relative" style={{ height: calculateTrackHeight(SKELETON_TILE_COUNT) }}>
          {Array.from({ length: SKELETON_TILE_COUNT }, (_, tileIndex) => (
            <div
              key={tileIndex}
              className={`absolute ${TILE_SIZE_CLASS} ${tileIndex === 0 ? "loading-wait-yield max-lg:animate-none" : ""}`}
              style={{ left: buildTileLeft(resolveTileOffset(tileIndex, 0)), top: calculateTileTop(tileIndex) }}
            >
              <Skeleton className="size-full" radius="xl" />
            </div>
          ))}
          <div className="absolute h-40 w-60 -translate-x-1/2" style={{ left: buildTileLeft(resolveTileOffset(0, 0)), top: WAIT_LUMI_TOP }}>
            {/* ルミと文がこの場所に出るのは 1024px 以上だけなので、1024px 未満ではルミの丸と 1 つめのマスを退けない */}
            <div className="loading-wait-yield flex justify-center max-lg:animate-none" style={{ paddingTop: WAIT_LUMI_INSET }}>
              <div style={{ height: PATH_LUMI_SIZE, width: PATH_LUMI_SIZE }}>
                <Skeleton className="size-full" radius="full" />
              </div>
            </div>
            <LoadingWait className="max-lg:hidden" placement="spot" position="top" variant="lumi" />
          </div>
        </div>
      </div>
    </main>
  )
}
