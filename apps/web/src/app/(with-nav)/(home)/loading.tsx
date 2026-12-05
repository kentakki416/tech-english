import { LoadingWait } from "@/components/ui/LoadingWait"
import { Panel } from "@/components/ui/Panel"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"
import { buildTileLeft, calculateTileTop, calculateTrackHeight, LUMI_LIFT, resolveTileOffset } from "@/features/path/path-layout"

const SKELETON_TILE_COUNT = 5

const ROW_SKELETON_CLASS = "flex min-h-14 items-center justify-between border-t border-line py-1.5"

/**
 * 待ちのルミ（96px）は、1 つめのマスに立つルミの場所に出す。上端は、ボードのルミ（84px）の頭の位置から大きさの差の分だけ上げる
 */
const WAIT_LUMI_TOP = calculateTileTop(0) - LUMI_LIFT - 77 - 6

export default function HomeLoading() {
  return (
    <main className="relative mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
      <LoadingStatus />
      {/**
        * 1024px 未満は 1 つめのマスがファーストビューの下端（下のタブのすぐ上）に来るので、ルミは本文の上に札で重ねる
        */}
      <LoadingWait className="lg:hidden" placement="card" position="upper" variant="lumi" />
      <Panel as="div" className="self-start lg:col-start-2 lg:row-start-1">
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
      <div className="mx-auto w-full max-w-[480px] lg:col-start-1 lg:row-start-1">
        <Skeleton className="h-[203px] w-full sm:h-[180px]" radius="card" />
        <div className="@container relative" style={{ height: calculateTrackHeight(SKELETON_TILE_COUNT) }}>
          {Array.from({ length: SKELETON_TILE_COUNT }, (_, tileIndex) => (
            <div
              key={tileIndex}
              className={`absolute mt-[-33px] ml-[-39px] ${tileIndex === 0 ? "loading-wait-yield max-lg:animate-none" : ""}`}
              style={{ left: buildTileLeft(resolveTileOffset(tileIndex, 0)), top: calculateTileTop(tileIndex) }}
            >
              <Skeleton className="h-[66px] w-[78px]" radius="xl" />
            </div>
          ))}
          <div className="absolute h-40 w-60 -translate-x-1/2" style={{ left: buildTileLeft(resolveTileOffset(0, 0)), top: WAIT_LUMI_TOP }}>
            {/**
              * ルミと文がこの場所に出るのは 1024px 以上だけなので、1024px 未満ではルミの丸と 1 つめのマスを退けない
              */}
            <div className="loading-wait-yield flex justify-center pt-1.5 max-lg:animate-none">
              <Skeleton className="size-[84px]" radius="full" />
            </div>
            <LoadingWait className="max-lg:hidden" placement="spot" position="top" variant="lumi" />
          </div>
        </div>
      </div>
    </main>
  )
}
