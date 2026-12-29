import { LoadingWait } from "@/components/ui/LoadingWait"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

/**
 * 進捗を読み込む間に出す骨組み。見出し・学習カレンダー・設問の種類別の正答率・連続日数と節目のバッジの棚と目標のパネルの形を灰色で並べ、待ちのルミを出す
 */
export default function ProgressLoading() {
  return (
    <main className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <LoadingStatus />
      <LoadingWait placement="card" position="upper" variant="lumi" />
      <Skeleton className="h-7 w-16" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-10">
          <Skeleton className="h-80 w-full lg:h-[301px]" radius="xl" />
          <div className="border-t border-line pt-8">
            <Skeleton className="h-44 w-full" radius="xl" />
          </div>
        </div>
        <div className="order-first divide-y divide-line self-start rounded-xl border border-line bg-surface lg:order-none">
          <div className="h-[157px] p-5">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="mt-2 h-9 w-20" />
            <Skeleton className="mt-3 h-6 w-full" />
          </div>
          <div className="h-[173px] p-5">
            <Skeleton className="h-5 w-24" />
            <div className="mt-4 grid grid-cols-4 justify-items-center gap-1.5">
              {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="size-15" radius="full" />)}
            </div>
          </div>
          <div className="h-[122px] p-5">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-2/3" />
          </div>
          <div className="h-[131px] p-5">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-2/3" />
          </div>
        </div>
      </div>
    </main>
  )
}
