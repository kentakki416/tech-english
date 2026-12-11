import { useLocalSearchParams, useRouter } from "expo-router"

import MemoForm from "@/components/features/memo/MemoForm"
import { memoApi } from "@/features/memo/memo.api"
import { useMemoStore } from "@/features/memo/memo.store"

/**
 * メモの編集画面。ID のメモをフォームに入れて表示し、保存を押すとタイトルと本文を書き換えて前の画面に戻る
 */
export default function MemoEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const memo = useMemoStore((state) => state.memos.find((storedMemo) => String(storedMemo.id) === id))

  const router = useRouter()

  const updateStoreMemo = useMemoStore((state) => state.updateStoreMemo)

  /**
   * メモのタイトルと本文を api で書き換えて store に入れ、前の画面に戻る。失敗したらエラーを alert で出す
   */
  const updateMemo = async (title: string, body: string) => {
    try {
      const updatedMemo = await memoApi.update(memo!.id, title, body)
      updateStoreMemo(updatedMemo)
      router.back()
    } catch (err) {
      alert(err)
    }
  }

  return (
    <MemoForm memo={memo} onSave={updateMemo} />
  )
}