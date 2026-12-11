import { MockStatePanel } from "../../_components/MockStatePanel"

import { type SolvingMockState, SolvingScreen } from "./SolvingScreen"

const STATES: { key: SolvingMockState, label: string }[] = [
  { key: "normal", label: "通常" },
  { key: "warning", label: "残り 20% 未満" },
  { key: "overtime", label: "時間超過" },
  { key: "paused", label: "一時停止" },
  { key: "confirm", label: "提出確認" },
  { key: "reading", label: "読み上げ中" },
  { key: "audio_pending", label: "音声の準備中" },
]

/**
 * 問題を解く画面のモックの頁。?state= のモックの状態で解く画面を表示し、状態を切り替える札を出す
 */
export default async function MockAttemptPage({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const { state } = await searchParams
  const currentState = STATES.find(item => item.key === state)?.key ?? "normal"
  return (
    <>
      <SolvingScreen initialState={currentState} key={currentState} />
      <MockStatePanel basePath="/mock/attempts/42" current={currentState} states={STATES} />
    </>
  )
}
