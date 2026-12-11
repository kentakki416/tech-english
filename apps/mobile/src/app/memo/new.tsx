import { useRouter } from "expo-router"

import MemoForm from "@/components/features/memo/MemoForm"
import { memoApi } from "@/features/memo/memo.api"
import { useMemoStore } from "@/features/memo/memo.store"

/**
 * メモの新規作成の画面。空のフォームを表示し、保存を押すとメモを作って前の画面に戻る
 */
export default function MemoNewScreen() {
  const router = useRouter()
  const addStoreMemo = useMemoStore((state) => state.addStoreMemo)

  /**
   * タイトルと本文でメモを api で作って store に足し、前の画面に戻る。失敗したらエラーを alert で出す
   */
  const createMemo = async (title: string, body: string) => {
    try {
      const memo = await memoApi.create(title, body)
      addStoreMemo(memo)
      router.back()
    } catch (err) {
      alert(err)
    }
  }

  return (
    <MemoForm onSave={createMemo} />
  )
}
