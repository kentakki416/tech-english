import type { AttemptBlock, AttemptGlossaryEntry } from "@repo/api-schema"

import type { DictionaryLookupResult } from "@/components/features/passage/use-dictionary-lookup"

/**
 * API を呼ばずに描画するための固定値で、解答画面と同じ形（API のレスポンスの型）にしてある。
 * セグメントは api の分割（apps/api/src/lib/segment-passage.ts）が返すものと同じ。
 * 本文の英文はデモ用に書いたもので、実在の文書の引用ではない。
 */

export const DEMO_BLOCKS: AttemptBlock[] = [
  {
    lang: null,
    paragraph_number: null,
    segments: [
      { can_look_up: true, kind: "word", text: "Synchronizing" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "with" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "Effects" },
    ],
    text: "Synchronizing with Effects",
    translation_ja: "エフェクトによる同期",
    type: "heading",
  },
  {
    lang: null,
    paragraph_number: 1,
    segments: [
      { can_look_up: false, kind: "word", text: "When" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "you" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "do" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "need" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "an" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "Effect" },
      { kind: "punct", text: "," },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "React" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "runs" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "it" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "after" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "every" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "render" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "by" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "default" },
      { kind: "punct", text: "." },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "In" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "most" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "cases" },
      { kind: "punct", text: "," },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "that" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "is" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "more" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "often" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "than" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "necessary" },
      { kind: "punct", text: "." },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "You" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "can" },
      { kind: "space", text: " " },
      { can_look_up: true, glossary_entry_id: 6, kind: "word", text: "opt out of" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "re-running" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "it" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "by" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "specifying" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "a" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "dependency" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "array" },
      { kind: "punct", text: "," },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "which" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "tells" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "React" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "to" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "skip" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "the" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "Effect" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "unless" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "one" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "of" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "the" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "listed" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "values" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "has" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "changed" },
      { kind: "punct", text: "." },
      { kind: "space", text: " " },
      { can_look_up: true, glossary_entry_id: 7, kind: "word", text: "Under the hood" },
      { kind: "punct", text: "," },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "React" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "compares" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "each" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "dependency" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "with" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "its" },
      { kind: "space", text: " " },
      { can_look_up: false, kind: "word", text: "previous" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "value" },
      { kind: "space", text: " " },
      { can_look_up: true, kind: "word", text: "using" },
      { kind: "space", text: " " },
      { kind: "code", text: "Object.is" },
      { kind: "punct", text: "." },
    ],
    text: "When you do need an Effect, React runs it after every render by default. In most cases, that is more often than necessary. You can opt out of re-running it by specifying a dependency array, which tells React to skip the Effect unless one of the listed values has changed. Under the hood, React compares each dependency with its previous value using `Object.is`.",
    translation_ja: "エフェクトが本当に必要な場合、React はデフォルトで毎回のレンダー後にそれを実行します。ほとんどの場合、それは必要以上に頻繁です。依存配列を指定すると再実行をやめられます。依存配列は、列挙した値のどれかが変わらない限りエフェクトをスキップするよう React に伝えます。内部では、React は各依存値を前回の値と `Object.is` で比較しています。",
    type: "paragraph",
  },
]

/**
 * 本文中の位置は DEMO_BLOCKS のセグメントの glossary_entry_id で示す
 */
export const DEMO_GLOSSARY: AttemptGlossaryEntry[] = [
  {
    id: 6,
    lemma: "opt out of",
    meaning_ja: "〜をやめる、（既定の動作を）無効にする",
    note_ja: "対になるのは opt in（自分で選んで有効にする）。",
    part_of_speech: "熟語",
    surface: "opt out of",
  },
  {
    id: 7,
    lemma: "under the hood",
    meaning_ja: "内部では、仕組みとしては",
    note_ja: "車のボンネット（hood）の下、つまり外から見えない内部の仕組みのこと。",
    part_of_speech: "熟語",
    surface: "Under the hood",
  },
]

/**
 * 英和辞書（EJDict-hand 相当）の抜粋。用語集に無い単語をクリックしたときに引く
 */
const DEMO_DICTIONARY: Record<string, string> = {
  api: "アプリケーション・プログラミング・インターフェース",
  browser: "閲覧者 / （インターネットの）ブラウザ",
  cleanup: "大掃除、一掃",
  component: "構成要素、成分",
  connection: "結合、接続、関係",
  dependency: "依存、従属、依存しているもの",
  disconnect: "（…から）…を切り離す、…の接続を断つ",
  escape: "（…から）逃げる、脱出する / 逃亡、脱出",
  handler: "（…を）扱う人、処理するもの",
  hatch: "（船の）昇降口、ハッチ / （床・天井などの）開口部",
  intend: "（…する）つもりである、…を意図する",
  interaction: "相互作用、相互の影響",
  mistake: "誤り、間違い / …を間違える",
  mount: "（…に）登る / …を据え付ける、取り付ける",
  render: "（…を）…にする / …を表現する、描写する",
  synchronize: "同時に起こる / （…と）…を同期させる",
  widget: "（名前のわからない）小さな装置、部品",
}

/**
 * 単語を手元の英和辞書の抜粋（DEMO_DICTIONARY）で引き、見つかった見出し語と意味を返す。
 * 小文字にして所有格の 's を外した語、語尾の規則（-ies・-es・-s・-ed・-ing など）を外した語の順に試し、どれも無ければ null を返す
 */
export const lookUpDemoDictionary = async (word: string): Promise<DictionaryLookupResult | null> => {
  const normalizedWord = word.toLowerCase().replace(/['’]s$/, "")
  const candidates = [
    normalizedWord,
    normalizedWord.replace(/ies$/, "y"),
    normalizedWord.replace(/es$/, ""),
    normalizedWord.replace(/s$/, ""),
    normalizedWord.replace(/ed$/, ""),
    normalizedWord.replace(/ed$/, "e"),
    normalizedWord.replace(/ing$/, ""),
    normalizedWord.replace(/ing$/, "e"),
    normalizedWord.replace(/d$/, ""),
  ]
  /**
   * ログイン前は api を呼べないので、手元の抜粋で引く
   */
  const headword = candidates.find(candidate => DEMO_DICTIONARY[candidate])
  /**
   * 抜粋は語義を 1〜2 個に絞ってあるので、短い意味は全文のままにする
   */
  return headword ? { headword, meaningJa: DEMO_DICTIONARY[headword], shortMeaningJa: DEMO_DICTIONARY[headword] } : null
}
