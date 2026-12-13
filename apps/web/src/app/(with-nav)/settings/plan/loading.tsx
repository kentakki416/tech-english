import { LoadingWait } from "@/components/ui/LoadingWait"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

/**
 * プランの頁を読み込む間に出す骨組み。見出し、今のプランの区画、比較の表、申し込みの文の形を灰色で並べ、待ちの明かりの点を出す
 */
export default function PlanLoading() {
  return (
    <main className="relative mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
      <LoadingStatus />
      {/**
        * 設定の頁にはキャラクターを出さないので、ルミではなく明かりの点で待つ
        */}
      <LoadingWait placement="card" position="upper" variant="lights" />
      <Skeleton className="h-7 w-20" />
      <div className="mt-8 space-y-10">
        <Skeleton className="h-[126px] w-full" radius="card" />
        <div>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="mt-1 mb-4 h-5 w-64 max-w-full" />
          <Skeleton className="h-[150px] w-full" radius="card" />
        </div>
        <div>
          <Skeleton className="h-6 w-24" />
          <Skeleton className="mt-1 h-10 w-full" />
        </div>
      </div>
    </main>
  )
}
