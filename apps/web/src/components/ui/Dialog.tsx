/**
 * 背面を暗くぼかし、画面の中央にモーダルの対話の枠を出して children を入れる。名前は labelledBy の id の要素から取る。
 * 背面を操作できなくする（inert）ことと、閉じる操作（Esc・ボタン）は持たない
 */
export function Dialog({ children, labelledBy }: { children: React.ReactNode, labelledBy: string }) {
  return (
    <div aria-modal aria-labelledby={labelledBy} className="fixed inset-0 z-60 grid place-items-center bg-black/60 p-4 backdrop-blur-sm" role="dialog">
      <div className="w-full max-w-md rounded-xl border border-line-strong bg-raised p-6 shadow-2xl">{children}</div>
    </div>
  )
}
