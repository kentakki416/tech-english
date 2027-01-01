import { LoadingWait } from "@/components/ui/LoadingWait"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

/**
 * 学習履歴を読み込む間に出す骨組み。見出しと説明、日ごとの見出しと挑戦の行の形を灰色で並べ、待ちのルミを出す
 */
export default function HistoryLoading() {
  return (
    <main className="relative mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <LoadingStatus />
      <LoadingWait placement="card" position="upper" variant="lumi" />
      <Skeleton className="h-7 w-24" />
      <Skeleton className="mt-1 h-5 w-72 max-w-full" />
      <div className="mt-8 space-y-8">
        {[0, 1].map(group => (
          <div key={group}>
            <Skeleton className="h-5 w-32" />
            <ul className="@container mt-2 divide-y divide-line border-y border-line">
              {[0, 1, 2].map(row => (
                <li key={row} className="flex h-[72px] items-center px-1 @xl:h-[52px]">
                  <Skeleton className="h-5 w-full" />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </main>
  )
}
