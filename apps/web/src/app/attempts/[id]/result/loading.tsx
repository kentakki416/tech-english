import { LoadingWait } from "@/components/ui/LoadingWait"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

/**
 * 挑戦の結果を読み込む間に出す骨組み。上のバー、本文、完了の区画・結果の数・設問の行・下のボタンの形を灰色で並べ、
 * 完了の区画のルミの場所に「結果を読み込んでいます」の待ちのルミを出す
 */
export default function ResultLoading() {
  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      <LoadingStatus />
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-3 sm:px-4">
        <Skeleton className="ml-2 h-5 w-20" />
        <div className="ml-auto hidden items-start gap-2 lg:flex">
          <Skeleton className="h-[34px] w-20" radius="control" />
          <Skeleton className="mb-1 h-[34px] w-28" radius="control" />
          <Skeleton className="mb-1 h-[34px] w-32" radius="control" />
        </div>
      </div>
      {/* 骨組みは画面より低いことがあるので、余った高さを下に回し、結果の列を上のバーのすぐ下に置く（column-reverse は余りを上に回すため） */}
      <div className="flex flex-1 flex-col-reverse justify-end lg:grid lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_480px]">
        <div className="border-t border-line pt-8 pr-5 pb-5 pl-1 sm:px-6 lg:border-t-0 lg:px-10">
          <div className="mx-auto max-w-3xl space-y-3 pl-11 sm:pl-14">
            <Skeleton className="mb-6 h-4 w-80 max-w-full" />
            {[0, 1, 2, 3, 4, 5, 6, 7].map(line => <Skeleton key={line} className="h-5 w-full" />)}
          </div>
        </div>
        <div className="bg-surface lg:border-l lg:border-line">
          <div className="border-b border-line px-5 pt-6 pb-6 sm:px-6">
            {/*
              * 幅 360px 以上で高さ 500px を超える窓では、完了の区画のルミの丸・見出し（26px、行の高さ 1.25）・一言（14px）と同じ高さを取る。
              * 狭い窓・低い窓では、完了の区画はルミを見出しの横に小さく置くので、この骨組みの方が高い。連続日数の行は出ない日もあるので取らない。
              * 待ちのルミは、読み込み後にルミが出るこの場所に出す
              */}
            <div className="relative">
              <div className="loading-wait-yield">
                <Skeleton className="mx-auto size-28 sm:size-32" radius="full" />
                <div className="mt-3 flex h-[32.5px] items-center justify-center">
                  <Skeleton className="h-6 w-40" />
                </div>
                <div className="mt-1 flex h-5 items-center justify-center">
                  <Skeleton className="h-3.5 w-64 max-w-full" />
                </div>
              </div>
              <LoadingWait label="結果を読み込んでいます" placement="spot" variant="lumi" />
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
              {[0, 1, 2].map(card => <Skeleton key={card} className="h-[93px]" radius="card" />)}
            </div>
            <div className="mt-3 flex h-[1lh] items-center justify-center text-xs">
              <Skeleton className="h-3 w-56 max-w-full" />
            </div>
            <div className="mt-5 grid grid-cols-2 gap-x-6 border-t border-line pt-4 text-xs">
              <div>
                <div className="flex h-[1lh] items-center">
                  <Skeleton className="h-3 w-12" />
                </div>
                <div className="mt-1">
                  <div className="flex h-5 items-center">
                    <Skeleton className="h-3.5 w-20" />
                  </div>
                  <div className="flex h-[1lh] items-center">
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
              </div>
              <div>
                <div className="flex h-[1lh] items-center">
                  <Skeleton className="h-3 w-20" />
                </div>
                {/* アシストの使用は 1 つの文で、375px では 3 行、1024px 以上の右の列では 2 行に折り返す（数が 3 桁でも同じ。640〜1023px は 1 行になることがあるが、差は 3px） */}
                <div className="mt-1 leading-relaxed">
                  {[0, 1, 2].map(line => (
                    <div key={line} className={`flex h-[1lh] items-center ${line === 2 ? "sm:hidden" : ""}`}>
                      <Skeleton className="h-3 w-full max-w-40" />
                    </div>
                  ))}
                </div>
              </div>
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
      <div className="sticky bottom-0 z-10 flex gap-2 border-t border-transparent bg-canvas/95 px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden">
        <Skeleton className="mb-[5px] h-11 flex-1" radius="control" />
        <Skeleton className="mb-[5px] h-11 flex-1" radius="control" />
      </div>
    </div>
  )
}
