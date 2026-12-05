import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

export default function ResultLoading() {
  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      <LoadingStatus />
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-3 sm:px-4">
        <Skeleton className="ml-2 h-5 w-20" />
        <div className="ml-auto hidden items-start gap-2 lg:flex">
          <Skeleton className="h-[34px] w-20" radius="control" />
          <Skeleton className="mb-[3px] h-[34px] w-28" radius="control" />
          <Skeleton className="mb-[3px] h-[34px] w-32" radius="control" />
        </div>
      </div>
      <div className="flex flex-1 flex-col-reverse lg:grid lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_480px]">
        <div className="border-t border-line pt-8 pr-5 pb-5 pl-1 sm:px-6 lg:border-t-0 lg:px-10">
          <div className="mx-auto max-w-3xl space-y-3 pl-11 sm:pl-14">
            <Skeleton className="mb-6 h-4 w-80 max-w-full" />
            {[0, 1, 2, 3, 4, 5, 6, 7].map(line => <Skeleton key={line} className="h-5 w-full" />)}
          </div>
        </div>
        <div className="bg-surface lg:border-l lg:border-line">
          <div className="border-b border-line px-5 pt-7 pb-6 sm:px-6">
            <div className="flex gap-2">
              {[0, 1, 2, 3].map(square => <Skeleton key={square} className="size-9" />)}
            </div>
            <Skeleton className="mt-4 h-[34px] w-36" />
            <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 text-sm">
              <div className="col-span-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="mt-1 h-7 w-40" />
                <Skeleton className="mt-2 h-1.5 w-full" radius="full" />
              </div>
              {[2, 4].map(lineCount => (
                <div key={lineCount}>
                  <Skeleton className="h-4 w-16" />
                  <div className="mt-1">
                    {Array.from({ length: lineCount }, (_, line) => (
                      <div key={line} className="flex h-[1lh] items-center">
                        <Skeleton className="h-3.5 w-24" />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="divide-y divide-line border-b border-line">
            {[0, 1, 2, 3].map(question => (
              <div key={question} className="px-5 py-4 sm:px-6">
                <Skeleton className="h-5 w-40" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="sticky bottom-0 z-10 flex gap-2 border-t border-line bg-surface/95 p-3 lg:hidden">
        <Skeleton className="mb-1 h-11 flex-1" radius="control" />
        <Skeleton className="mb-1 h-11 flex-1" radius="control" />
      </div>
    </div>
  )
}
