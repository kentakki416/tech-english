import type { GetVocabularySessionResponse } from "@repo/api-schema"

import { describeCardSource } from "@/features/vocabulary/vocabulary-session"
import { defineClassNames } from "@/libs/class-names"

import { CardMeaning } from "./CardMeaning"
import { InkText } from "./InkText"
import { type PronunciationControls, SentenceSoundButton, WordSoundButton } from "./PronunciationButtons"
import { SentenceText } from "./SentenceText"

export type VocabularyCard = GetVocabularySessionResponse["cards"][number]

/**
 * カードの表と裏の中身を並べる箱の余白。上の余白は、見出しがリングの穴（640px 以上で上から 44px まで）に掛からないよう 44px 以上にし、
 * 高さ 500px 以下では 44px まで詰める
 */
const CARD_FACE_CLASS = defineClassNames("flex h-full flex-col px-6 pt-12 pb-5 sm:px-10 short-window:pt-11")

/**
 * 束の後ろの 2 枚。手前のカードと合わせて 3 枚に見えるよう、1 枚ごとに下へずらし、横にも少しずらして傾ける。
 * 奥ほど紙を濃くし、上の縁に明るい線を入れて、重なりの境目を見せる
 */
const STACK_LAYERS = [
  { className: "bg-[linear-gradient(180deg,#e7dbc3,#dccfb4)]", transform: "translate(-7px, 22px) rotate(-2.2deg)" },
  { className: "bg-[linear-gradient(180deg,#efe4ce,#e4d7bd)]", transform: "translate(5px, 11px) rotate(1.4deg)" },
]

/**
 * 単語帳のリングを通す穴（パンチで開けた穴から、後ろの暗い画面が見える）
 */
function PunchHole() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute top-4 left-4 grid size-6 place-items-center rounded-full bg-paper-deep shadow-[inset_0_1px_1px_rgb(255_255_255/0.6),0_0_0_1px_rgb(120_90_40/0.12)] sm:top-5 sm:left-5"
    >
      <span className="block size-3.5 rounded-full bg-canvas shadow-[inset_0_2px_3px_rgb(0_0_0/0.8)]" />
    </span>
  )
}

/**
 * 単語カードの紙の 1 枚（表と裏で共通の地）を、読書灯が上から当たっているように上ほど明るくして描き、リングの穴と children を載せる。
 * tone で表と裏の紙の色を分ける。position（relative / absolute）は付けないので、className で渡す
 */
export function PaperSheet({ children, className = "", tone = "front" }: { children: React.ReactNode, className?: string, tone?: "back" | "front" }) {
  return (
    <div
      className={`overflow-hidden rounded-xl text-ink shadow-[0_18px_40px_-12px_rgb(0_0_0/0.7),0_2px_0_rgb(0_0_0/0.25)] ${
        tone === "front"
          ? "bg-[linear-gradient(180deg,#f7eedc_0%,var(--color-paper)_45%,var(--color-paper-deep)_100%)]"
          : "bg-[linear-gradient(180deg,#f1e6d0_0%,var(--color-paper-deep)_100%)]"
      } ${className}`}
    >
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-xl shadow-[inset_0_0_0_1px_rgb(255_255_255/0.35),inset_0_-24px_40px_-24px_rgb(120_90_40/0.25)]" />
      <PunchHole />
      {children}
    </div>
  )
}

/**
 * カードの語句と、原形（語句と違うときだけ）・品詞を出し、pronunciation があれば単語の発音のボタンを添える。lg は表の大きな中央寄せ、sm は裏の小さな見出し
 */
function WordHeading({ card, pronunciation, size }: { card: VocabularyCard, pronunciation?: PronunciationControls, size: "lg" | "sm" }) {
  const wordButton = pronunciation && (
    <WordSoundButton controls={pronunciation} isReady={card.pronunciation.word_url !== null} lemma={card.lemma} size={size} />
  )
  return (
    <div className={size === "lg" ? "flex flex-wrap items-center justify-center gap-2 text-center max-sm:short-window:gap-y-1" : `flex flex-wrap gap-x-2 ${pronunciation ? "items-center" : "items-baseline"}`}>
      {size === "lg" ? (
        // 640px 未満はこの箱を外し（contents）、語句に 1 行の幅を全部使わせて、発音のボタンを次の行の原形・品詞の前に回す。
        // ボタンと左の空きに挟むと、320px で 10 字ほどの 1 語が語の途中で折れるため
        <div className="contents sm:flex sm:min-w-0 sm:basis-full sm:items-center sm:justify-center sm:gap-2">
          {/* 640px 以上は、左にボタンと同じ幅の空きを置いて語句を中央に保つ（長い語句はボタンの左で語の間で折り返す） */}
          {pronunciation && <span aria-hidden className="hidden w-9 shrink-0 sm:block" />}
          {/* 360px 未満は行の幅が 280px を切るので字を 26px にし、30px で 257px になる microframework のような幅の広い 1 語も 1 行に入れる */}
          <p className="min-w-0 basis-full font-reading text-[30px] leading-tight font-semibold break-words text-ink max-[360px]:text-[26px] sm:basis-auto sm:text-[34px]">
            {card.surface}
          </p>
          {wordButton}
        </div>
      ) : (
        <p className="flex items-center gap-1 font-reading text-[17px] font-semibold text-ink">
          {card.surface}
          {wordButton}
        </p>
      )}
      {/* 表の大きな見出しは、640px 未満で中身が無いときに出さない（出すと、同じ行の発音のボタンが間の 8px の半分〈4px〉だけ中央から左へ寄る） */}
      <p className={`flex items-center gap-2 text-ink-muted ${size === "lg" ? "justify-center text-sm max-sm:empty:hidden" : "text-xs"}`}>
        {card.lemma !== card.surface.toLowerCase() && <span className="font-reading">{card.lemma}</span>}
        {card.part_of_speech && (
          <span className="rounded-full border border-ink-faint/60 px-2 py-px text-[11px] text-ink-muted">{card.part_of_speech}</span>
        )}
      </p>
    </div>
  )
}

/**
 * 単語カードの表を出す。語句・原形・品詞と発音のボタン、例文（あれば）と例文の発音のボタン、出どころ（記事の題名か例文の出典）を並べ、初めて出る単語には「新しい単語」の印を付ける
 */
export function PaperCardFront({ card, pronunciation }: { card: VocabularyCard, pronunciation?: PronunciationControls }) {
  const source = describeCardSource(card)
  return (
    <div className={CARD_FACE_CLASS}>
      {card.stage === null && (
        <span className="absolute top-4 right-4 rotate-2 rounded border border-ink-primary/50 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-ink-primary sm:top-5 sm:right-5">
          新しい単語
        </span>
      )}
      {/* 高さ 500px 以下で 640px 未満の画面は、原形・品詞の行に発音のボタン（36px）が入って中身が 16px 高くなり、4 行の例文の最後の行が張り付く答えの段に隠れる。
          見出しと例文の間と、見出しの中の行の間（WordHeading）を 4px ずつ詰め、ボタンを 28px にして（WordSoundButton）16px を戻す */}
      <div className="flex flex-1 flex-col justify-center gap-6 short-window:gap-3 max-sm:short-window:gap-2">
        <WordHeading card={card} pronunciation={pronunciation} size="lg" />
        {card.sentence && (
          <div className="space-y-2">
            <SentenceText
              className="text-center text-[15px] text-ink-muted sm:text-base"
              isPlaying={pronunciation?.playing === "sentence"}
              sentence={card.sentence}
            />
            {pronunciation && card.pronunciation.sentence && <SentenceSoundButton align="center" controls={pronunciation} />}
          </div>
        )}
      </div>
      {source && <p className="mt-4 truncate text-center short-window:mt-2 font-reading text-xs text-ink-faint italic">— <InkText text={source} /></p>}
    </div>
  )
}

/**
 * 単語カードの裏を出す。小さな見出しの語句と例文、意味と補足と意味の出どころ（CardMeaning）を並べる
 */
export function PaperCardBack({ card, pronunciation }: { card: VocabularyCard, pronunciation?: PronunciationControls }) {
  return (
    <div className={CARD_FACE_CLASS}>
      <WordHeading card={card} pronunciation={pronunciation} size="sm" />
      {/* 高さ 500px 以下は例文を 1 行で切る（全文と語句の印は表で読める） */}
      {card.sentence && (
        <SentenceText
          isGlowInset
          className="mt-1.5 line-clamp-2 text-[13px] text-ink-faint short-window:line-clamp-1"
          isPlaying={pronunciation?.playing === "sentence"}
          sentence={card.sentence}
        />
      )}
      {pronunciation && card.sentence && card.pronunciation.sentence && (
        <div className="mt-1 short-window:mt-0.5"><SentenceSoundButton align="start" controls={pronunciation} /></div>
      )}
      <div className="my-4 border-t border-dashed border-ink-faint/50 short-window:my-2.5" />
      <CardMeaning word={card} />
    </div>
  )
}

/**
 * 手前のカードの後ろに、束に見える紙を残りの枚数（count）だけ、2 枚まで重ねて出す（残り 1 枚なら 1 枚、0 枚なら出さない）
 */
export function CardStackBehind({ count }: { count: number }) {
  const layers = STACK_LAYERS.slice(STACK_LAYERS.length - Math.min(Math.max(count, 0), STACK_LAYERS.length))
  return (
    <>
      {layers.map(layer => (
        <span
          key={layer.transform}
          aria-hidden
          className={`absolute inset-0 rounded-xl shadow-[inset_0_1px_0_rgb(255_255_255/0.45),0_14px_28px_-14px_rgb(0_0_0/0.85),0_2px_0_rgb(0_0_0/0.25)] ${layer.className}`}
          style={{ transform: layer.transform }}
        />
      ))}
    </>
  )
}
