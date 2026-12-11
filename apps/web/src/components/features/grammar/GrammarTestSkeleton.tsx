import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

import { GrammarTestIntroFrame } from "./GrammarTestIntro"
import { GrammarTestTopBar } from "./GrammarTestTopBar"

/**
 * 自分の結果を読み込む間に、章末テストの始める前の画面を出す。上のバーと章の名前・問題の数・所要時間は描き、自分の結果の行と始めるボタンは骨組みにする
 */
export function GrammarTestSkeleton({
  chapterHref,
  chapterLabel,
  exerciseCount,
  minutes,
}: {
  chapterHref: string
  chapterLabel: string
  exerciseCount: number
  minutes: number
}) {
  return (
    <>
      <GrammarTestTopBar answering={null} chapterHref={chapterHref} exerciseCount={exerciseCount} isResult={false} title={`${chapterLabel} 章末テスト`} />
      <main className="mx-auto max-w-[720px] px-4 py-6 sm:px-6 sm:py-8">
        {/**
          * 章の名前・問題の数・所要時間は目次から描けるので、骨組みにしない
          */}
        <GrammarTestIntroFrame chapterLabel={chapterLabel} exerciseCount={exerciseCount} minutes={minutes}>
          <LoadingStatus />
          <div className="mt-5 flex h-5 items-center border-t border-line pt-4 box-content">
            <Skeleton className="h-3.5 w-40" />
          </div>
          <div className="mt-6 flex">
            <Skeleton className="mb-[5px] h-[54px] w-full sm:w-36" radius="control" />
          </div>
        </GrammarTestIntroFrame>
      </main>
    </>
  )
}
