import { BottomActionBar } from "@/components/features/navigation/BottomActionBar"
import { LoadingWait } from "@/components/ui/LoadingWait"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

/**
 * 開始確認の数の表の 1 マス（項目名と値）の骨組みを灰色で表示する
 */
function StatCellSkeleton({ className }: { className: string }) {
  return (
    <div className={`px-6 py-4 sm:px-5 ${className}`}>
      <Skeleton className="h-4 w-12" />
      <Skeleton className="mt-1 h-7 w-16" />
    </div>
  )
}

/**
 * 問題の開始確認を読み込む間に出す骨組み。戻るリンク・出典と題・数の表・説明・開始のボタンの形を灰色で並べ、待ちの明かりを出す
 */
export default function PassageStartLoading() {
  return (
    <main className="mx-auto max-w-xl px-4 py-10 sm:py-16">
      <LoadingStatus />
      <div className="py-0.5">
        <Skeleton className="h-5 w-24" />
      </div>
      <div className="relative mt-6 rounded-xl border border-line bg-surface">
        <LoadingWait placement="card" variant="lights" />
        <div className="px-6 pt-6 pb-5 sm:px-8 sm:pt-8">
          <div className="py-1">
            <Skeleton className="h-4 w-36" />
          </div>
          <Skeleton className="mt-3 h-[70px] w-4/5 sm:h-[35px]" />
        </div>
        {/**
          * 罫線は読み込み後の数の表と同じ所に引く（罫線の 1px も高さに入るため）
          */}
        <div className="grid grid-cols-2 border-y border-line sm:grid-cols-4">
          <StatCellSkeleton className="border-r border-line" />
          <StatCellSkeleton className="sm:border-r sm:border-line" />
          <StatCellSkeleton className="border-t border-r border-line sm:border-t-0" />
          <StatCellSkeleton className="border-t border-line sm:border-t-0" />
        </div>
        <ul className="space-y-1.5 px-6 py-6 text-sm leading-relaxed sm:px-8">
          {[0, 1, 2].map(line => (
            <li key={line} className="flex h-[2lh] flex-col justify-around sm:h-[1lh]">
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-3/5 sm:hidden" />
            </li>
          ))}
        </ul>
        {/**
          * 640px 未満で、読み込みの瞬間に主要ボタンが画面の下から飛んでこないよう、読み込み後と同じ張り付く区画に置く
          */}
        <BottomActionBar className="px-6 pb-6 sm:px-8">
          <Skeleton className="mb-[5px] h-[54px] w-full" radius="control" />
        </BottomActionBar>
      </div>
    </main>
  )
}
