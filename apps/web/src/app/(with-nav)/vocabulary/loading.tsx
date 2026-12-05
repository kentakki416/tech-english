import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

function CountStatSkeleton() {
  return (
    <div>
      <Skeleton className="h-4 w-14" />
      <Skeleton className="mt-1 h-8 w-12" />
    </div>
  )
}

export default function VocabularyLoading() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <LoadingStatus />
      <Skeleton className="h-7 w-20" />
      <Skeleton className="mt-1 h-5 w-80 max-w-full" />
      <div className="mt-8 grid items-center gap-8 rounded-xl border border-line bg-surface px-6 py-7 sm:grid-cols-[minmax(0,1fr)_minmax(0,320px)] sm:px-8">
        <div>
          <Skeleton className="h-5 w-16" />
          <div className="mt-3 flex gap-8">
            <CountStatSkeleton />
            <CountStatSkeleton />
          </div>
          <div className="mt-6 pb-1">
            <Skeleton className="h-11 w-44" radius="control" />
          </div>
          <Skeleton className="mt-3 h-8 w-full sm:h-4" />
        </div>
        <div className="mx-auto w-full max-w-[260px] pt-2 pb-7 sm:max-w-[320px]">
          <Skeleton className="h-[164px] w-full sm:h-[200px]" radius="card" />
        </div>
      </div>
      <div className="mt-8 grid gap-6 border-t border-line pt-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-12">
        <div className="flex gap-8">
          <CountStatSkeleton />
          <CountStatSkeleton />
        </div>
        <div>
          <Skeleton className="h-4 w-20" />
          <Skeleton className="mt-2 h-5 w-full" />
          <Skeleton className="mt-1 h-4 w-72 max-w-full" />
        </div>
      </div>
    </main>
  )
}
