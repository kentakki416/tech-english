import { Button } from "@/components/ui/Button"

/**
 * 一時停止中に本文と設問を透かさずに覆い隠し、「再開する」ボタンを表示する。ボタンを押すと onResume を呼ぶ
 */
export function PauseOverlay({ onResume }: { onResume: () => void }) {
  return (
    /**
     * 開いたままの単語のカード（z-50）も隠れるよう、カードより上に重ねる
     */
    <div className="absolute inset-0 z-55 grid place-items-center bg-canvas px-6">
      <div className="max-w-sm text-center">
        <span aria-hidden className="mx-auto block size-4 rounded-[4px] border border-line-strong bg-heat-0" />
        <h2 className="mt-5 text-lg font-semibold text-fg">一時停止中</h2>
        <p className="mt-2 text-sm leading-relaxed text-fg-muted">本文と設問を隠しています。再開するとタイマーが動きます。</p>
        <Button autoFocus className="mt-6" onClick={onResume}>再開する</Button>
      </div>
    </div>
  )
}
