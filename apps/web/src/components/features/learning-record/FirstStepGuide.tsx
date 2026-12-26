import { ButtonLink } from "@/components/ui/Button"

/**
 * まだ何も学んでいない人に、ホームのボードを最初のマスから進めることと、学ぶとカレンダーに色が付くことを伝え、ホームへ進むボタンを出す
 */
export function FirstStepGuide() {
  return (
    <section className="mt-8 rounded-xl border border-line bg-surface px-6 py-8 sm:px-8">
      <h2 className="text-lg font-semibold text-balance text-fg [word-break:auto-phrase]">最初のマスから始めましょう</h2>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-fg-muted [word-break:auto-phrase]">
        ホームのボードを最初のマスから進めます。学ぶと、カレンダーに色が付きます。
      </p>
      <div className="mt-5"><ButtonLink className="w-full sm:w-auto" href="/">ホームで最初のマスから始める</ButtonLink></div>
    </section>
  )
}
