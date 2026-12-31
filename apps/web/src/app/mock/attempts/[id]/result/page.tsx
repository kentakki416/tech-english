import { MOCK_RESULT } from "@/libs/mock-data"

import { MockStatePanel } from "../../../_components/MockStatePanel"

import { ResultScreen } from "./ResultScreen"

const STATES = [
  { key: "normal", label: "時間内" },
  { key: "overtime", label: "時間超過" },
]

/**
 * 結果・解説の画面のモック。?state= で時間内か時間超過の結果を表示し、状態を切り替える札を出す
 */
export default async function MockResultPage({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const { state } = await searchParams
  const currentState = STATES.find(item => item.key === state)?.key ?? "normal"
  return (
    <>
      <ResultScreen key={currentState} elapsedSeconds={currentState === "overtime" ? 402 : MOCK_RESULT.elapsedSeconds} />
      <MockStatePanel basePath="/mock/attempts/42/result" current={currentState} states={STATES} />
    </>
  )
}
