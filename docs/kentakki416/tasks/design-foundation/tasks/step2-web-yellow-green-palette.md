# step2: 黄緑のパレットに差し替える（M1-2）

web の色のトークンの値を、琥珀からデザイナの黄緑のパレット（[design-system.md](../../../relaunch/design/design-system.md)）に差し替える。M1-1（#161）で名前は役割の名前（`primary` など）になっているので、主な変更は `globals.css` の値。加えて、M1-1 で値を変えずに残した手直し（選んだ状態・注意・難易度・`<mark>` の枠・入力欄のフォーカス・RGB の直書き・admin のプレビュー）をここで行う。

この step の最初のコミット（c1）は、M1-3（step3）が branch を切る起点になる。c1 で `globals.css` と、M1-3 も触る 6 ファイルの分を済ませて push する（[README の「M1-2 と M1-3 の分け方」](../README.md#m1-2-と-m1-3-の分け方)）。M1-3 はこの step のマージの後にマージする。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
  - [c1 に入れるもの](#c1-に入れるもの)
  - [c1 の後に入れるもの](#c1-の後に入れるもの)
- [動作確認](#動作確認)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象画面・ファイル

### 画面

web の全画面（ログイン・マイページ・問題一覧・開始確認・解答・結果・学習履歴・単語帳のトップ・単語帳の 1 回分・設定・アカウント削除・404）と、admin の問題の確認画面（`/passages/[id]`）のプレビュー。

### 呼び出す API

なし（見た目だけの変更）。

### 変えるファイル

| ファイル | 内容 | コミット |
| --- | --- | --- |
| `apps/web/src/app/globals.css` | `@theme` をデザインシステムのものに置き換え、足すトークンを入れる。キーフレームの光を `color-mix` に。背景 | c1 |
| `apps/web/src/app/layout.tsx` | Rubik を足す（preload しない） | c1（preload は後） |
| `apps/web/src/components/features/learning-record/GoalForm.tsx` | 入力欄の枠とフォーカス | c1 |
| `apps/web/src/components/features/user/DeleteAccountForm.tsx` | 入力欄の枠 | c1 |
| `apps/web/src/components/features/vocabulary/SessionReview.tsx` | 覚えたマスの光 | c1 |
| `apps/web/src/components/features/vocabulary/VocabularySummaryPanel.tsx` | 主要ボタンの光を消す | c1 |
| `apps/web/src/components/features/attempt/SolvingScreen.tsx` | 残り時間の棒の注意の色 | c1 |
| `apps/web/src/components/features/attempt/ResultScreen.tsx` | 正誤の記号の文字、不正解のマスの形 | c1 |
| `apps/web/src/components/features/attempt/QuestionPanel.tsx` | 選んだ選択肢と回答済みの印を `select` に | 後 |
| `apps/web/src/components/features/attempt/TimerReadout.tsx` | 注意の色と、色以外の印（数字の前の「残りわずか」と読み上げ） | 後 |
| `apps/web/src/components/features/attempt/SolvingScreen.tsx` | PC の下の帯の状態の点と文字を、残り時間の段階ごとに（注意の間は `warning` と「残りわずか」） | 後 |
| `apps/web/src/components/features/attempt/ResultScreen.tsx` | 選択肢の ✓「正解」・✕「あなたの回答」の記号 | 後 |
| `apps/web/src/components/features/passage/PassageFilters.tsx` | 「未挑戦のみ」のトグルの枠を `line-control` に | 後 |
| `apps/web/src/components/features/passage/DifficultyMeter.tsx` | 難易度ごとの色 | 後 |
| `apps/web/src/components/features/passage/PassageReader.tsx` | `<mark>` の枠を `ring-primary` | 後 |
| `apps/web/src/components/features/learning-record/TimezoneSelect.tsx` | 入力欄の枠とフォーカス | 後 |
| `apps/web/src/components/ui/ScoreSquares.tsx` | 不正解を枠だけに | 後 |
| `apps/web/test/components/features/attempt/TimerReadout.test.tsx` | 残り時間の段階の境目と、注意の文字・読み上げのテスト（新規） | 後 |
| `apps/web/src/components/ui/Wordmark.tsx`・`learning-record/StudyCalendar.tsx`・`learning-record/StreakPanel.tsx`・`vocabulary/PronunciationButtons.tsx`・`vocabulary/SentenceText.tsx` | 直書きの RGB をトークンに | 後 |
| `apps/web/src/app/mock/_components/{Wordmark,StudyCalendar,PronunciationButtons,VocabularySessionParts,PaperCard}.tsx`・`app/mock/home/page.tsx`・`app/mock/vocabulary/page.tsx` | 直書きの RGB をトークンに（本番と同じ置き換え） | 後 |
| `apps/admin/src/components/features/passage/PassagePreview.tsx`・`PassageReview.tsx`・`apps/admin/src/app/(dashboard)/mock/passages/[id]/PassagePreview.tsx`・`PassageReview.tsx` | web の旧トークンを写した直書きを新しい値に。`PassageReview.tsx` の凡例の見本を藍の地に載せる | 後 |
| `apps/mobile/src/const/design-theme.ts` | 冒頭のコメントの 1 行（[未決 11](../README.md#未決事項)） | 後 |
| `docs/screenshots/web-yellow-green-palette/` | before / after | 後 |

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| 色の見本・部品・選択肢の 4 状態・バッジ | `docs/kentakki416/relaunch/design/prototypes/index.html`（`kentakki416` ブランチ。ブラウザで開く） | トークンの値、選択肢の選んだ状態（藤色の枠・地・厚み・記号）、難易度の札の色、ヒートマップ |
| 全体 | `prototypes/screenshots/index-desktop.png`・`index-mobile.png` | 面の藍・背景の光 |

`apps/web/src/app/mock/` のモックは旧い琥珀のデザインなので、色の参考にしない（RGB の直書きを直すだけ）。

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M1-1（#161、マージ済み） | 役割の名前のトークン | 前提 |
| デザインシステムの値（M0-2） | design-system.md の「@theme に貼る CSS」 | 前提。オーナーのモックの承認は待たない（[未決 1](../README.md#未決事項)） |

## 処理フロー

```mermaid
flowchart TD
    before["main で before を撮る<br/>（ブランチを切る前）"] --> branch["feat/web-yellow-green-palette を切る"]
    branch --> c1["c1：globals.css・layout.tsx<br/>重なる 6 ファイルの分"]
    c1 --> push["push して M1-3 の担当に知らせる"]
    push --> fixes["手直し：select・warning・level・mark・入力欄・正誤の形"]
    fixes --> rgb["直書きの RGB（本番 7・mock 7）"]
    rgb --> admin["admin のプレビュー 4 ファイル"]
    admin --> grep{"完了条件の grep が<br/>何も返さない"}
    grep -- いいえ --> rgb
    grep -- はい --> check["トークンの値の diff・コントラスト比・色覚の見え方"]
    check --> after["after を撮る・PR"]
```

### 処理の流れ

1. main で before のスクリーンショットを撮る（[動作確認](#動作確認) の画面の一覧。M1-1 の撮り方と同じ名前）
2. `globals.css` の `@theme inline` と `@theme` を design-system.md の「@theme に貼る CSS」に置き換え、足すトークン（`on-select`・`on-correct`・`on-wrong`・`shadow-glow-primary-sm`・`shadow-glow-primary-md`）を入れ、`--shadow-glow-primary` とキーフレームの光を `color-mix` で書く。`.app-backdrop::before` をデザインシステムの背景に替える
3. `layout.tsx` に Rubik を足す
4. 重なる 6 ファイルの色のクラスを直し、ここまでを c1 としてコミットして push する
5. 選んだ状態（`QuestionPanel.tsx`）・注意（`TimerReadout.tsx`・`SolvingScreen.tsx` の状態の点と文字）・難易度（`DifficultyMeter.tsx`）・`<mark>`（`PassageReader.tsx`）・入力欄とトグル（`TimezoneSelect.tsx`・`PassageFilters.tsx`）・正誤の形と記号（`ScoreSquares.tsx`・`ResultScreen.tsx` の ✓ / ✕）を直す
6. 本番と `/mock` の直書きの RGB を、足したトークンに置き換える
7. admin のプレビューの直書きの値を新しい値にする
8. 完了条件の grep・トークンの値の diff を流し、何も返さない（diff は足した 3 つだけ）ことを確かめる（返れば 6・7 に戻る）
9. コントラスト比の表と色覚の見え方を確かめ、after を撮って PR を出す

## 設計方針

- **値の正本は design-system.md**。`@theme` はそこから貼り、この step で値を作らない。足すトークンは、品質ゲートの C3（差分に `#` の色の直書きを入れない）を守るために試作の直書きに名前を付けるものだけ。足したものはデザイナに design-system.md の表へ写してもらう
- **光は `color-mix(in srgb, var(--color-primary) x%, transparent)` で書く**。M1-1 では RGB の直書きが改名から漏れた。次に主色を変えるとき `--color-primary` の 1 か所で済むようにする。デザインシステムの CSS の `rgb(203 233 84 / x)` の光（`--shadow-glow-primary`・`highlight-glow`・`highlight-glow-inset`）もこの形に書き換える。`--color-primary-wash` と `--color-marker` は色のトークンそのものなので、デザインシステムの値（`rgb(...)`）のまま
- **選んだ状態は `select`（藤色）**。黄緑は「進んだ」、青緑は「正しい」、藤色は「選んだ」と分ける（design-system の「正解の緑と主色の黄緑を紛れさせない」）。回答済みの設問の印（設問の番号の下の点）も「答えを選んだ」なので `select` にする
- **残り時間の注意は `warning`（琥珀）**。黄緑のままだと「よい状態」に見えるため。文字（`TimerReadout`）と上の棒（`SolvingScreen` の `PROGRESS_LINE_CLASS`）と、PC の下の帯の状態の点（`STATUS_DOT_CLASS`）の 3 つ。点も超過で朱に変わる「残り時間の段階の印」なので同じに扱う
- **残り時間の注意を色だけで伝えない**。2 型の色覚では主色と `warning` の色差が 0.051 で見分けられない（design-system の色覚の表）。数字の前の文字を「残り」から「残りわずか」に変え（`PHASE_LABEL`）、下の帯の状態の文字も「残りわずか」にする（`STATUS_LABEL`）。タイマーは毎秒読み上げないよう `aria-live="off"` なので、残りわずかになったことだけを `role="status"` の見えない文で 1 回知らせる。段階ごとの色と文字は `Record<TimerPhase, string>` で持ち、段階を足したときに型エラーで漏れに気づけるようにする
- **`<mark>` の枠は `ring-primary`、入力欄のフォーカスは `focus` の系統**（D13）。入力欄は design-system の「枠が `primary`、外に `primary-wash`」ではなく D13 に合わせ、枠 `focus`・外に `focus` の 15% の輪にする。あわせて入力欄の枠を `line-control`（2px）にし、部品の境目の 3:1（C6）を満たす（今の `line-strong` は `surface` の上で 1.86:1）。問題一覧の「未挑戦のみ」のトグルの枠も同じ理由で `line-control` にする（`line-strong` は `canvas` の上で 2.01:1。design-system もトグルの枠を `line-control` としている）
- **不正解のマスは枠だけ**（`ScoreSquares` と結果の設問の一覧のマス）。色に加えて形でも正誤を分ける。正誤の記号（A〜D の箱）の文字は `on-correct` / `on-wrong`（今の `text-canvas` は、新しい明るい青緑・朱の上で読みにくくなる）
- **結果の選択肢に ✓ / ✕ を添える**。design-system の「正解は ✓ と『正解』、不正解は ✕ と『あなたの回答』」のとおり。2 型の色覚では正解と不正解の色差が 0.142 まで縮むので、文字に加えて記号でも分ける。自分の回答が正解のときは ✓「正解」と「あなたの回答」（✕ は付けない）。記号は試作と同じ SVG を `aria-hidden` で置き、読み上げは文字に任せる
- **主要ボタンの光（`VocabularySummaryPanel` の「はじめる」）は消す**。design-system はボタンを光らせず、厚み（M1-3）で押せる物に見せる。M1-3 がこの要素を `ButtonLink` に置き換えるので、c1 で消しておけば M1-3 と同じ行で conflict しない
- **Rubik は preload しない**（`preload: false`）。この step ではまだ `font-display` を使う所が無く、preload すると本文の書体と帯域を取り合う。本番ビルドの Lighthouse（モバイル、3 回の中央値）で、preload すると最大の要素の表示が main より 0.3〜0.5 秒遅れ、Performance が 1〜2 点下がった。preload しなければ main と同じ水準。数字の書体は最初の描画に要らず、`display: swap` で後から差し替わればよい
- **ロゴは形を変えず、色と光をトークンにするだけ**（[未決 10](../README.md#未決事項)）
- **admin のプレビューは `#f3b24c` だけでなく、web の面と文字の値を写した直書きもそろえる**。プレビューは「ユーザーにどう見えるか」を公開の前に確かめる画面なので、面の色がずれると目的が崩れる（[README の対応表](../README.md#デザインシステムの表に足すトークン)）。プレビューの外の白いカードにある凡例の見本は、黄緑が白の上で 1.37:1 になり見えないので、プレビューと同じ藍（`#111221`）の小さな地に載せる
- `/mock` のボタンや色の組み合わせは直さない（旧いデザインのモック）。RGB の直書きだけを本番と同じに置き換え、色が消えないようにする

## 対応内容

### c1 に入れるもの

#### `apps/web/src/app/globals.css`

1 行目の `@import "tailwindcss";` から `@theme { ... }` の終わりまでを、design-system.md の [「@theme に貼る CSS」](../../../relaunch/design/design-system.md#theme-に貼る-css) の 1 つめのコードブロックで置き換え、次の差分を当てる。

`--color-select-wash` の次の行に足す。

```css
  --color-on-select: #15163a;
```

`--color-correct-wash` の次の行に足す。

```css
  --color-on-correct: #062a24;
```

`--color-wrong-wash` の次の行に足す。

```css
  --color-on-wrong: #2a0b08;
```

`--shadow-glow-primary` の行を、次の 3 行にする。

```css
  --shadow-glow-primary: 0 0 30px 2px color-mix(in srgb, var(--color-primary) 28%, transparent);
  --shadow-glow-primary-sm: 0 0 10px color-mix(in srgb, var(--color-primary) 60%, transparent);
  --shadow-glow-primary-md: 0 0 18px color-mix(in srgb, var(--color-primary) 80%, transparent);
```

`highlight-glow` と `highlight-glow-inset` のキーフレームを、次にする。

```css
  @keyframes highlight-glow {
    0%,
    100% {
      box-shadow: 0 0 0 0 transparent;
    }
    50% {
      box-shadow: 0 0 12px 2px color-mix(in srgb, var(--color-primary) 55%, transparent);
    }
  }

  @keyframes highlight-glow-inset {
    0%,
    100% {
      box-shadow: inset 0 0 0 0 transparent;
    }
    50% {
      box-shadow: inset 0 0 6px 2px color-mix(in srgb, var(--color-primary) 75%, transparent);
    }
  }
```

`.app-backdrop::before` の `background-image` を、design-system.md の「@theme に貼る CSS」の 2 つめのコードブロック（背景）にする。`.app-backdrop` の上のコメントの 3・4 を「3. ホタルの光：上の中央から落ちる primary の淡い光と、白のスポットライト」「4. 夜の色：右下に藍、左下に藤色のにじみ」に直す（コメントの規約は coding-style skill で見直す）。`::after`（星とドット）は変えない。

#### `apps/web/src/app/layout.tsx`

```tsx
import { IBM_Plex_Mono, IBM_Plex_Sans_JP, Literata, Rubik } from "next/font/google"

const rubik = Rubik({
  display: "swap",
  preload: false,
  subsets: ["latin"],
  variable: "--font-rubik",
  weight: ["700", "800", "900"],
})
```

`preload: false` は c1 の後に足した（理由は設計方針）。

```tsx
      <body
        className={`${literata.variable} ${plexSansJp.variable} ${plexMono.variable} ${rubik.variable} app-backdrop min-h-dvh bg-canvas font-ui text-fg antialiased [color-scheme:dark] selection:bg-primary/30`}
      >
```

#### `GoalForm.tsx`

```tsx
const inputClass = "rounded-lg border-2 border-line-control bg-canvas px-3 py-2 text-sm text-fg outline-none placeholder:text-fg-faint focus:border-focus focus:ring-4 focus:ring-focus/15"
```

#### `DeleteAccountForm.tsx`

確認の入力欄の `className` を次にする（フォーカスは危険の操作なので `wrong` のまま）。

```tsx
          className="mt-3 w-full rounded-lg border-2 border-line-control bg-canvas px-3 py-2.5 font-code text-sm text-fg outline-none focus:border-wrong focus:ring-4 focus:ring-wrong/15"
```

#### `SessionReview.tsx`

```tsx
                ? "bg-primary shadow-glow-primary-sm motion-safe:animate-lamp-on"
```

#### `VocabularySummaryPanel.tsx`

「はじめる」のリンクの `className` から `shadow-[0_0_24px_-6px_rgb(243_178_76/0.7)]` を消す。

```tsx
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-on-primary hover:bg-primary-bright"
```

#### `SolvingScreen.tsx`

```tsx
const PROGRESS_LINE_CLASS: Record<TimerPhase, string> = {
  normal: "bg-primary/70",
  overtime: "w-full bg-wrong",
  warning: "bg-warning",
}
```

#### `ResultScreen.tsx`

選択肢の記号（今の 64 行目付近）。

```tsx
          isCorrectChoice ? "bg-correct text-on-correct" : isUserChoice ? "bg-wrong text-on-wrong" : "border border-line-strong text-fg-faint"
```

設問の一覧の正誤のマス（今の 369 行目付近）。

```tsx
                    <span className={`size-2.5 shrink-0 rounded-[2px] ${question.is_correct ? "bg-correct" : "border border-wrong"}`} />
```

### c1 の後に入れるもの

#### `QuestionPanel.tsx`

```tsx
              <span aria-hidden className={`absolute bottom-1 size-1 rounded-full ${isAnswered ? "bg-select" : "bg-transparent"}`} />
```

```tsx
                    isSelected ? "border-select bg-select-wash shadow-[0_3px_0_var(--color-select-deep)]" : "border-line hover:border-line-strong hover:bg-raised"
```

```tsx
                      isSelected ? "border-select bg-select text-on-select" : "border-line-strong text-fg-muted"
```

#### `TimerReadout.tsx`

```tsx
const PHASE_TEXT_CLASS: Record<TimerPhase, string> = {
  normal: "text-fg",
  overtime: "text-wrong",
  warning: "text-warning",
}

const PHASE_LABEL: Record<TimerPhase, string> = {
  normal: "残り",
  overtime: "超過",
  warning: "残りわずか",
}
```

数字の前の文字を `PHASE_LABEL[phase]` にし、タイマー（`role="timer"`）の隣に、残りわずかになったことを 1 回だけ読み上げる見えない文を置く。

```tsx
      <span className="sr-only" role="status">{phase === "warning" ? "残り時間がわずかです" : ""}</span>
```

#### `SolvingScreen.tsx`（c1 の後）

PC の下の帯の状態の点と文字を、`PROGRESS_LINE_CLASS` と同じく段階ごとの表から引く（M1-3 が触る 19 行目付近・466 行目付近とは重ならない）。

```tsx
const STATUS_DOT_CLASS: Record<TimerPhase, string> = {
  normal: "bg-primary",
  overtime: "bg-wrong",
  warning: "bg-warning",
}

const STATUS_LABEL: Record<TimerPhase, string> = {
  normal: "読解中",
  overtime: "時間超過",
  warning: "残りわずか",
}
```

```tsx
  const statusLabel = isExpired ? "期限切れ" : isPaused ? "一時停止中" : STATUS_LABEL[timerPhase]
```

```tsx
            <span aria-hidden className={`size-1.5 rounded-full ${isPaused || isExpired ? "bg-fg-faint" : STATUS_DOT_CLASS[timerPhase]}`} />
```

#### `ResultScreen.tsx`（c1 の後）

選択肢の右の「正解」「あなたの回答」に記号を添える（試作の SVG。`CheckIcon` / `CrossIcon` として同じファイルに置く）。

```tsx
        {isCorrectChoice && (
          <span className="inline-flex items-center gap-1 text-correct">
            <CheckIcon />
            正解
          </span>
        )}
        {isUserChoice && (
          <span className={`inline-flex items-center gap-1 ${isCorrectChoice ? "text-correct" : "text-wrong"}`}>
            {!isCorrectChoice && <CrossIcon />}
            あなたの回答
          </span>
        )}
```

#### `PassageFilters.tsx`

「未挑戦のみ」のトグルの溝の `ring-1 ring-line-strong` を `ring-1 ring-line-control` にする。

#### `DifficultyMeter.tsx`

```tsx
import { DIFFICULTY_LABELS, DIFFICULTY_ORDER, type PassageDifficulty } from "./labels"

const LEVEL_BAR_CLASS: Record<PassageDifficulty, string> = {
  1: "bg-level-easy",
  2: "bg-level-normal",
  3: "bg-level-hard",
}

export function DifficultyMeter({ level, showLabel = true }: { level: PassageDifficulty, showLabel?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-fg-muted">
      <span aria-hidden className="flex items-end gap-0.5">
        {DIFFICULTY_ORDER.map(step => (
          <span
            className={`w-1 rounded-sm ${step <= level ? LEVEL_BAR_CLASS[level] : "bg-line-strong"}`}
            key={step}
            style={{ height: `${6 + step * 3}px` }}
          />
        ))}
      </span>
      {showLabel ? DIFFICULTY_LABELS[level] : <span className="sr-only">{DIFFICULTY_LABELS[level]}</span>}
    </span>
  )
}
```

#### `PassageReader.tsx`

```tsx
      <mark className="rounded-sm bg-primary/20 px-0.5 text-fg ring-1 ring-primary/50">
```

#### `TimezoneSelect.tsx`

```tsx
const inputClass = "rounded-lg border-2 border-line-control bg-canvas px-3 py-2 text-sm text-fg outline-none focus:border-focus focus:ring-4 focus:ring-focus/15 disabled:opacity-70"
```

#### `ScoreSquares.tsx`

```tsx
            result === null ? "bg-heat-0" : result ? "bg-correct" : "border-[1.5px] border-wrong"
```

#### 直書きの RGB（本番）

| ファイル | 置き換え後 |
| --- | --- |
| `components/ui/Wordmark.tsx` | `className="size-3 rounded-[3px] bg-primary shadow-glow-primary-sm transition-shadow group-hover:shadow-glow-primary-md"` |
| `learning-record/StudyCalendar.tsx` | `"shadow-glow-primary-sm motion-safe:animate-lamp-on [animation-delay:400ms]"` |
| `learning-record/StreakPanel.tsx` | `"shadow-glow-primary-sm"` |
| `vocabulary/PronunciationButtons.tsx` | `"bg-primary/20 text-ink-primary inset-ring inset-ring-ink-primary/35"` |
| `vocabulary/SentenceText.tsx` | `bg-[linear-gradient(transparent_12%,var(--color-marker)_12%,var(--color-marker)_92%,transparent_92%)]`（`rgb(243_178_76/0.55)` の勾配と置き換える） |

#### 直書きの RGB（`/mock`）

本番と同じ置き換えを、同じ形の行に当てる。

| ファイル | 本番の対応 |
| --- | --- |
| `app/mock/_components/Wordmark.tsx` | `components/ui/Wordmark.tsx` |
| `app/mock/_components/StudyCalendar.tsx` | `learning-record/StudyCalendar.tsx` |
| `app/mock/home/page.tsx` | `learning-record/StreakPanel.tsx` |
| `app/mock/_components/VocabularySessionParts.tsx` | `vocabulary/SessionReview.tsx` |
| `app/mock/vocabulary/page.tsx` | `vocabulary/VocabularySummaryPanel.tsx`（光を消す） |
| `app/mock/_components/PronunciationButtons.tsx` | `vocabulary/PronunciationButtons.tsx` |
| `app/mock/_components/PaperCard.tsx` | `vocabulary/SentenceText.tsx` |

#### admin のプレビュー

4 ファイルの直書きを、[README の対応表](../README.md#デザインシステムの表に足すトークン) のとおりに置き換える。不透明度の修飾（`/50`・`/10`・`/25`・`/80`・`/30`・`/60`）はそのまま残す。

```bash
for f in \
  apps/admin/src/components/features/passage/PassagePreview.tsx \
  apps/admin/src/components/features/passage/PassageReview.tsx \
  "apps/admin/src/app/(dashboard)/mock/passages/[id]/PassagePreview.tsx" \
  "apps/admin/src/app/(dashboard)/mock/passages/[id]/PassageReview.tsx"; do
  perl -pi -e 's/#f3b24c/#cbe954/g; s/#12161f/#111221/g; s/#181d28/#191a2a/g; s/#29303f/#2d2f3f/g; s/#3a4356/#44465b/g; s/#647086/#8b8da3/g; s/#949db1/#adb0c3/g; s/#dde2ea/#e8e9f2/g; s/#f08c8c/#f17264/g' "$f"
done
```

`PassageReview.tsx`（本番と `/mock` の 2 ファイル）の凡例の 3 つの見本を、`<span className="flex rounded bg-[#111221] p-1">` で包む。

#### `apps/mobile/src/const/design-theme.ts`

冒頭のコメントの「web の `globals.css` の @theme と同じ値」を「web の `globals.css` の @theme の琥珀のテーマのときの値（web は黄緑に変えた。mobile の作業を始めるときにそろえる）」に直す。値は変えない（[未決 11](../README.md#未決事項) で見送りになったら外す）。

## 動作確認

```bash
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter admin typecheck
pnpm --filter web test
pnpm --filter web build
```

- `pnpm lint` の `tailwindcss/no-custom-classname` の警告（D14 の後は error）が 0 件。足したクラス（`shadow-glow-primary-sm`・`text-on-select`・`inset-ring-ink-primary/35` など）がテーマから読めている
- `verify-web-page` skill で下の画面を開き、`/sign-in` に飛ばされていない・コンソールの error が 0 件・見出しとボタンが出ていること（D1）

before / after を `docs/screenshots/web-yellow-green-palette/{before,after}-{番号}-{画面}-{1280,375}.png` に撮る（M1-1 の `web-color-token-roles` と同じ番号と名前にそろえる）。

| 番号 | 画面 | 状態 |
| --- | --- | --- |
| 01 | `/sign-in` | ログアウトして開く |
| 02 | `/`（マイページ） | alice（1 問以上解いた） |
| 02b | `/`（マイページ） | bob（記録なし） |
| 03 | `/passages` | 難易度とタグを 1 つずつ選び、Tab で行にフォーカス |
| 04 | `/passages/[id]` | 開始確認（難易度の棒） |
| 05 | `/attempts/[id]` | 選択肢を 1 つ選び、単語の意味を開いた状態 |
| 05b | `/attempts/[id]` | 残り 20% 以下（注意の色） |
| 06 | `/attempts/[id]/result` | 正解と不正解が混ざった結果、根拠のハイライトを開いた状態 |
| 07 | `/vocabulary` | カードあり |
| 07b | `/vocabulary/session` | 裏（1 文の蛍光ペン）と発音の再生中 |
| 08 | `/settings` | 目標の入力欄にフォーカス |
| 09 | 存在しない URL | 404 |
| 10 | admin の `/passages/[id]` | 和訳を出し、設問の根拠を開いた状態 |

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常 | alice、seed のまま | 問題を解いて提出し、結果・マイページ・単語帳を開く | 主要ボタン・進捗・カレンダーの段階が黄緑。選んだ選択肢は藤色。正解は青緑の塗り、不正解は朱の枠。結果の選択肢に ✓「正解」・✕「あなたの回答」 |
| 空 | bob、何もしない | `/`・`/vocabulary` を開く | 記録なしの案内と空の単語帳が新しい色で出る |
| エラー | alice | 存在しない URL、挑戦の期限切れ（`reading_attempts` テーブルの `started_at` カラムを 25 時間前にする） | 404 と期限切れの表示が新しい色で崩れない |
| 境界 | alice | 解答中の `reading_attempts` テーブルの `time_limit_seconds` カラムを 10 にして開く | 残り 20% 以下でタイマーの文字・上の棒・PC の下の帯の状態の点が琥珀（`warning`）になり、数字の前と状態の文字が「残りわずか」になる（読み上げは「残り時間がわずかです」）。超過で朱と「超過」 |
| 境界 | alice | Tab で主要な操作を順に移る | フォーカスの輪が明るい黄緑（`focus`）で、黄緑のボタンの上でも見える |
| admin | admin@dev.local | admin で公開前の問題を開き、和訳と根拠を出す | プレビューの面・文字・ハイライトが web の解答画面と同じ色 |

データの戻し方：`time_limit_seconds` と `started_at` を変えた挑戦は、元の値を控えておいて `UPDATE` で戻す（または `pnpm --filter api db:seed:sample-passages` で問題の状態を初期値に戻す）。

## 完了条件

ロードマップの完了条件に、この設計で足した条件（★）を並べる。

| 完了条件 | 確かめ方 |
| --- | --- |
| トークンの値が M0-2（design-system.md）の表と一致する | 下の diff が、足した 3 つ（`on-select`・`on-correct`・`on-wrong`）の行だけを返す |
| 直書きの琥珀が残っていない | `grep -rnE "243[_ ,]+178[_ ,]+76\|148[_ ,]+96[_ ,]+15\|#f3b24c\|#ffca72" apps/web/src apps/admin/src` が何も返さない |
| ★ admin のプレビューに旧い面と文字の値が残っていない | `grep -rnE "#12161f\|#181d28\|#29303f\|#3a4356\|#647086\|#949db1\|#dde2ea\|#f08c8c" apps/admin/src/components/features/passage "apps/admin/src/app/(dashboard)/mock/passages"` が何も返さない |
| 差し色・正解・不正解の 3 つが色覚の型（1 型・2 型）でも区別でき、正誤と残り時間の注意に色以外の印がある | Chrome の開発ツールの Rendering の「Emulate vision deficiencies」（Protanopia・Deuteranopia）で、結果の画面と主要ボタンを撮って PR に載せる |
| 文字のコントラスト比の表（主要な組み合わせ）を PR に載せ、すべて基準を満たす | design-system.md の表に、足した組（`on-select` / `select`、`on-correct` / `correct`、`on-wrong` / `wrong`、`warning` / `canvas`・`raised`、`level-*` / その 10% の地（D19。`surface` と、一覧の行のホバーの `raised` の上）、入力欄とトグルの `line-control` / `canvas`）を足して計算する |
| 全画面の before / after | 上の 13 組を 1280px と 375px で |
| ★ 差分に `#` の色の直書きと `amber` が無い（C3） | 品質ゲートの C3 のコマンド |
| ★ HTB Academy と並べて「同じサービスに見えない」 | 一覧と解答の画面を HTB Academy の公開ページと同じ大きさで並べたスクリーンショットをディレクタに見せる（design-system の「確かめ方」） |

```bash
git fetch origin kentakki416
extract_colors() { sed -n '/^@theme {/,/^}/p' | grep -oE -- '--color-[a-z0-9-]+: [^;]+' | sort; }
diff <(extract_colors < apps/web/src/app/globals.css) \
  <(git show origin/kentakki416:docs/kentakki416/relaunch/design/design-system.md | extract_colors)
```

## 次の step での利用

- **step3（M1-3 共通の部品）**: c1 で入ったトークン（`primary-deep`・`overlay`・`line-control`・`on-wrong`・`level-*`・`rounded-control`・`rounded-card`・`shadow-card`・`ease-out-soft`・`font-display`）で部品を書く。c1 から branch を切り、この step のマージの後にマージする
- **step5（M1-5 ナビ）**: `shadow-glow-primary-sm`（連続学習日数の明かりの点）・`font-display`（日数の数字）
- **step8（M1-8 ルミ）**: `animate-bob`（待機の揺れ）
- **M2-5・M2-6**: c1 で入るマスの色（`tile-*`）・角丸（`rounded-tile`）・動き（`ring-pulse`・`tile-light`・`ease-back`・`ease-travel`）をそのまま使う
- **意図的に残したもの**: `/mock` の旧いデザイン（ボタン・色の組み合わせ）、チップ・セグメントの見た目（M1-3 で部品を作り、画面の置き換えは M4-2 など）、mobile の色の値
