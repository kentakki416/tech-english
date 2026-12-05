import { LoadingWait } from "@/components/ui/LoadingWait"
import { Panel } from "@/components/ui/Panel"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

export default function HomeLoading() {
  return (
    <main className="relative mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
      <LoadingStatus />
      {/**
        * 1024px 未満はボードの場所がファーストビューの下にあるので、ルミは本文の上に札で重ねる
        */}
      <LoadingWait className="lg:hidden" placement="card" position="upper" variant="lumi" />
      <Panel as="div" className="self-start lg:col-start-2 lg:row-start-1">
        <Skeleton className="h-7 w-48" />
        <div className="mt-4 pb-[5px]">
          <Skeleton className="h-[54px] w-full" radius="control" />
        </div>
        <Skeleton className="mx-auto mt-2 h-4 w-40" />
        <div className="mt-4">
          {[0, 1, 2].map(row => (
            <div key={row} className="flex min-h-14 items-center justify-between border-t border-line py-1.5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
        </div>
      </Panel>
      <Panel as="div" className="relative flex min-h-80 flex-col items-center justify-center gap-4 lg:col-start-1 lg:row-start-1">
        {/**
          * ルミがこの場所に出るのは 1024px 以上だけなので、1024px 未満では骨組みを退けない
          */}
        <div className="loading-wait-yield flex max-w-full flex-col items-center gap-4 max-lg:animate-none">
          <Skeleton className="size-24" radius="full" />
          <Skeleton className="h-5 w-56" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
        <LoadingWait className="max-lg:hidden" placement="spot" variant="lumi" />
      </Panel>
    </main>
  )
}
