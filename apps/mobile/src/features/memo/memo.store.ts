import { create } from "zustand"

import { Memo } from "./memo.entity"

type MemoState = {
  memos: Memo[]
  isLoading: boolean
  /**
   * メモを一覧の最後に足す
   */
  addStoreMemo: (memo: Memo) => void
  /**
   * ID のメモを一覧から外す
   */
  deleteStoreMemo: (id: string) => void
  /**
   * 読み込み中かを置き換える
   */
  setStoreIsLoading: (isLoading: boolean) => void
  /**
   * メモの一覧を置き換える
   */
  setStoreMemos: (memos: Memo[]) => void
  /**
   * 一覧の中の、同じ ID のメモを置き換える
   */
  updateStoreMemo: (memo: Memo) => void
}

/**
 * メモの一覧と、読み込み中かを持つ store
 */
export const useMemoStore = create<MemoState>((set) => ({
  isLoading: false,
  memos: [],
  addStoreMemo: (memo) => set((state) => ({ memos: [...state.memos, memo] })),
  deleteStoreMemo: (id) => set((state) => ({
    memos: state.memos.filter((storedMemo) => storedMemo.id !== id),
  })),
  setStoreIsLoading: (isLoading) => set({ isLoading }),
  setStoreMemos: (memos) => set({ memos }),
  updateStoreMemo: (memo) => set((state) => ({
    memos: state.memos.map((storedMemo) => (storedMemo.id === memo.id ? memo : storedMemo)),
  })),
}))
