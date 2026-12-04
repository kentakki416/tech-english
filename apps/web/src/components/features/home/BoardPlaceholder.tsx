import { Lumi } from "@/components/ui/Lumi"
import { Panel } from "@/components/ui/Panel"

export function BoardPlaceholder({ className = "" }: { className?: string }) {
  return (
    <Panel className={`flex min-h-80 flex-col items-center justify-center gap-4 text-center ${className}`}>
      <Lumi isFloating pose="idle" size={96} />
      <h2 className="text-base font-semibold text-fg">ここに学習パスのボードが出ます</h2>
      <p className="max-w-sm text-sm leading-relaxed text-balance text-fg-muted [word-break:auto-phrase]">ボードができるまでは、おすすめの 1 問を解いて進めましょう。</p>
    </Panel>
  )
}
