import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

/**
 * 確認問題の区画の骨組み。読み込んだ後の最初の 4 択の問題（見出し・XP の案内・進み具合・問い・文・選択肢 4 つ・答える）と、
 * 完了のボタンと理由の行と同じ高さにする。640px 未満は文が 2 行に折り返し、答えるの横の理由が下の行に回る分を足す
 */
export function GrammarExerciseSkeleton() {
  return (
    <div className="mt-8">
      <LoadingStatus />
      <div className="rounded-card border border-line bg-surface p-5 shadow-card">
        <div className="flex h-7 items-center justify-between">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-5 w-12" />
        </div>
        <Skeleton className="mt-1 h-5 w-56" />
        <Skeleton className="mt-3 h-2 w-full" radius="full" />
        <div className="mt-5">
          <Skeleton className="h-[22px] w-28" />
          <Skeleton className="mt-2 h-6 w-3/4" />
        </div>
        <div className="mt-4">
          <Skeleton className="h-14 w-full sm:h-7" />
          <div className="mt-5 space-y-2.5">
            {[0, 1, 2, 3].map(index => <Skeleton key={index} className="h-14 w-full" radius="control" />)}
          </div>
        </div>
        <Skeleton className="mt-5 h-[49px] w-full sm:w-28" radius="control" />
        <Skeleton className="mt-2 h-5 w-40 sm:hidden" />
      </div>
      <Skeleton className="mt-6 h-[60px] w-full sm:w-48" radius="control" />
      <Skeleton className="mt-2 h-5 w-48" />
    </div>
  )
}
