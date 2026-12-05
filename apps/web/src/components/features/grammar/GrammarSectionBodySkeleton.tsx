import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

/**
 * 本文の取得を待つ間。読み込み後の最初の見出し・段落・例文のカードと同じ間と行の高さにする
 */
export function GrammarSectionBodySkeleton() {
  return (
    <div>
      <LoadingStatus />
      <div className="mt-10 flex h-[30px] items-center">
        <Skeleton isOnPaper className="h-5 w-3/5" />
      </div>
      <div className="mt-4 text-base">
        {["w-full", "w-full", "w-full", "w-2/3"].map((width, index) => (
          <div key={index} className="flex h-[1.9em] items-center">
            <Skeleton isOnPaper className={`h-3.5 ${width}`} />
          </div>
        ))}
      </div>
      <div className="my-6 rounded-control border border-paper-edge p-4 sm:px-5">
        <Skeleton isOnPaper className="h-6 w-28" />
        <Skeleton isOnPaper className="mt-4 h-5 w-4/5" />
        <Skeleton isOnPaper className="mt-4 h-4 w-3/5" />
      </div>
    </div>
  )
}
