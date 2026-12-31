"use client"

import { useEffect, useState } from "react"

/**
 * 背面を暗くぼかし、画面の中央にモーダルの対話の枠を出して children を入れる。名前は labelledBy の id の要素から取る。
 * 閉じたときにフォーカスが body に落ちていたら、開く前にフォーカスのあった要素へ、文書に残っていてフォーカスを置けるときだけ戻す。
 * 背面を操作できなくする（inert）ことと、閉じる操作（Esc・ボタン）は持たない
 */
export function Dialog({ children, labelledBy }: { children: React.ReactNode, labelledBy: string }) {
  // children の autoFocus と effect は、この部品の effect より先にフォーカスを中へ移すので、effect ではなく最初に描くときに読む
  const [previouslyFocusedElement] = useState(() => (typeof document === "undefined" ? null : document.activeElement))

  // 使う側が背面を inert にしていても戻せるよう、inert を外す DOM の書き換えの後に走る useEffect の後片付けで戻す
  // （useLayoutEffect の後片付けは書き換えより前に走り、inert の中の要素には focus() が効かない）
  useEffect(() => () => {
    // フォーカスのあった中の要素ごと消えると body に落ちる。body でない（ほかの所へ移された・StrictMode の effect のやり直しで中に残っている）ときは奪わない
    if (document.activeElement !== document.body) return
    // focus() は、文書から外れた要素とフォーカスを置けない要素（inert の中・disabled）では何もしない
    if (previouslyFocusedElement instanceof HTMLElement) previouslyFocusedElement.focus()
  }, [previouslyFocusedElement])

  return (
    <div aria-modal aria-labelledby={labelledBy} className="fixed inset-0 z-60 grid place-items-center bg-black/60 p-4 backdrop-blur-sm" role="dialog">
      <div className="w-full max-w-md rounded-xl border border-line-strong bg-raised p-6 shadow-2xl">{children}</div>
    </div>
  )
}
