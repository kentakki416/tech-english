# step11: 4 択の部品を読解の解答に使う（M3-11）

統括の決定 D23 (1)「解答の選択肢の既定の状態（2px の `line-strong` の枠と厚み）は、文法の確認問題のために M3-5 で作る 4 択の部品を読解の解答にも使って入れる」を行う。読解の解答の画面（`/attempts/[id]`）の設問の選択肢を、M3-5 の `components/ui/ChoiceOption.tsx` に置き換える。既定の選択肢が「押せるキーキャップ」の見た目（2px の枠と 3px の厚み）になり、選択中の見た目とフォーカスの輪が文法の確認問題とそろう。

ロードマップに足す案の step（README の未決 1）。web だけの小さな PR。結果の画面（`ResultScreen` の `ChoiceRow`）は D20 の ✓ / ✕ の作りのまま変えない。mobile には触らない。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
- [使う API](#使う-api)
- [依存](#依存)
- [画面の構成](#画面の構成)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象画面・ファイル

### 画面（Next.js Route）

| URL | ファイル | この step で変わること |
| --- | --- | --- |
| `/attempts/[id]` | `SolvingScreen`（Client）→ `QuestionPanel`（PC の右の欄とスマホの下のシート `QuestionSheet` の両方） | 設問の選択肢が `ChoiceOption` になる |
| `/attempts/[id]/result` | `ResultScreen` | 変えない（確かめるだけ） |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/components/features/attempt/QuestionPanel.tsx` | 選択肢の `<button>` と記号の箱を `ChoiceOption` に置き換え、ファイルの中の `CHOICE_LETTERS` を消す |
| `apps/web/test/components/features/attempt/QuestionPanel.test.tsx`（新規） | 選択肢の役割・押した設問と番号・選択中・和訳 |
| `docs/screenshots/web-choice-option-reading/` | before / after（解答の PC とスマホのシート、選んだ状態と選んでいない状態、和訳を出した状態） |

変えないもの：`SolvingScreen.tsx`（`onChoose` と `useAttemptShortcuts` の `1`〜`4`）、`ResultScreen.tsx`、`app/mock/attempts/[id]/SolvingScreen.tsx`（デザインのモックの写し）、`QuestionPanel` の設問の番号のタブと前後の設問のボタン（D28 (2)・D29 (1) の小さな PR で輪と押せる範囲をそろえる）。

## 使う API

使わない（API・スキーマは変えない）。選択肢の文・和訳は今の `AttemptQuestion`（`choices`・`choices_ja`）のまま。

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M3-5 | `components/ui/ChoiceOption.tsx`（`state`・`lang`・`translation`・`onSelect`） | 前提 |
| M1-3 | `defineClassNames`・部品の一覧 | 前提（`ChoiceOption` は M3-5 で部品の一覧に載っている） |
| D28 (2) の PR | 設問の番号のタブ・前後のボタンの輪を `outline` にそろえる | 無くてもよい。この step はタブとボタンに触らない |

## 画面の構成

| 区画 | 今 | この step の後 |
| --- | --- | --- |
| 選択肢（選んでいない） | 1px の `line` の枠、地なし、ホバーで `line-strong` と `raised` | `ChoiceOption` の既定：2px の `line-strong` の枠・`raised` の地・下 3px の `line-strong` の厚み、ホバーで `overlay`。高さ 56px 以上 |
| 選択肢（選んだ） | 1px の `select` の枠・`select-wash`・下 3px の `select-deep` の影 | `ChoiceOption` の選択中：2px の `select` の枠・`select-wash`・3px の `select-deep` の厚み（見た目はほぼ同じで枠が太くなる） |
| 記号の箱（A〜D） | 24px、選んだら `select` で塗る | 28px、選んだら `select` で塗り `on-select` の文字（同じ規則） |
| 選択肢の和訳 | 「全文訳」・設問の「訳」で、英文の下に `fg-muted` | 同じ（`translation` に渡す） |
| フォーカス | `ring-2 ring-focus/60` | `outline` 2px の `focus`・3px の隙間（ボタンの部品と同じ。D26 (4)） |
| 押したとき | 変化なし | 3px 沈み、厚みが 0（`prefers-reduced-motion` では沈まない） |

幅ごと：PC の右の欄（420px）とスマホの下のシートで、選択肢は幅いっぱい。厚みの 3px の分だけ選択肢の間が広がるので、`space-y-2.5` のまま見た目の間隔を確かめる（詰まって見えたら `space-y-3`）。

キーボード：今のまま。`1`〜`4` で選ぶ（`useAttemptShortcuts`）、`Tab` で選択肢に移り `Enter` / `Space` で選ぶ、`J` / `K` で設問を移る。

## 処理フロー

```mermaid
flowchart LR
    keys["1〜4 のキー<br/>（useAttemptShortcuts）"] --> choose["onChoose(questionId, choiceIndex)<br/>（SolvingScreen。今のまま）"]
    click["ChoiceOption を押す"] --> choose
    choose --> answers["answers の state と<br/>選択肢の音（今のまま）"]
    answers --> panel["QuestionPanel"]
    panel --> option["ChoiceOption<br/>state = 選んだら selected、ほかは default"]
```

### 処理の流れ

1. `QuestionPanel` は今と同じく `answers[question.id]` で選んだ選択肢を知る
2. 選択肢ごとに `ChoiceOption` を描き、選んだものは `selected`、ほかは `default`。押すと今と同じ `onChoose(question.id, choiceIndex)`
3. 和訳を出しているとき（`isTranslated` かつ `choices_ja` がある）は `translation` に選択肢の和訳を渡す
4. 選択肢の文は英文なので `lang="en"`（Literata。今の `font-reading` と同じ）

## 設計方針

- **見た目を変えるのは選択肢だけ**。設問の番号のタブ・前後の設問のボタン・上部バーは、D28 (2)・D29 (1) の PR の範囲なので触らない（PR の差分を小さく保ち、before / after を選択肢の変化だけにする）
- **結果の画面は変えない**。`ResultScreen` の `ChoiceRow` は D20 の ✓ /「正解」/「あなたの回答」を持つ小さな行で、解説と並べて読む。`ChoiceOption` の押せない表示（`correct`・`wrong`・`muted`）に置き換えると行が高くなり、結果の画面の 1 画面に入る設問の数が減る。結果の画面を作り直すときに置き換えるかを決める（この step ではしない）
- **振る舞いを変えない**。`onChoose`・`1`〜`4`・選択肢の音・和訳の出し方・提出の流れは今のまま。`aria-pressed` も今と同じく選んだ選択肢だけ true
- **フォーカスの輪は部品のもの**。今の `outline-none` と `ring` は消える（D26 (4)：Tailwind v4 の `outline-none` は `focus-visible:outline-2` の輪まで消すので、部品は `outline` で輪を出す）
- 選択肢の記号の並び（A〜D）は `ChoiceOption` が持つ。`QuestionPanel` の `CHOICE_LETTERS` は使わなくなるので消す（`ResultScreen` の同じ名前の定数は残す）
- mobile の解答の画面（React Native）は別の作りなので触らない

## 対応内容

### `apps/web/src/components/features/attempt/QuestionPanel.tsx`

選択肢の `<ul>` を次のように置き換える。import に `ChoiceOption` を足し、`CHOICE_LETTERS` を消す。

```tsx
import type { AttemptQuestion } from "@repo/api-schema"

import { ChoiceOption } from "@/components/ui/ChoiceOption"
import { Keycap } from "@/components/ui/Keycap"

import { QuestionTranslationToggle } from "./QuestionTranslationToggle"
```

```tsx
<ul className="mt-5 space-y-2.5">
  {question.choices.map((choice, choiceIndex) => (
    <li key={choiceIndex}>
      <ChoiceOption
        index={choiceIndex}
        lang="en"
        state={answers[question.id] === choiceIndex ? "selected" : "default"}
        translation={isTranslated && question.choices_ja !== null ? question.choices_ja[choiceIndex] ?? null : null}
        onSelect={() => onChoose(question.id, choiceIndex)}
      >
        {choice}
      </ChoiceOption>
    </li>
  ))}
</ul>
```

- 選択肢の文の大きさは、今の `text-[15.5px]` から `ChoiceOption` の英文の 16px になる（0.5px 大きくなる）。読解の選択肢だけ小さくする props は足さない（部品の大きさを 1 つに保つ）
- `ChoiceOption` の `translation` は `string | null` なので、`choices_ja` の要素が無いときは null を渡す

## 動作確認

### テスト

#### `apps/web/test/components/features/attempt/QuestionPanel.test.tsx`（新規）

```tsx
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import type { AttemptQuestion } from "@repo/api-schema"

import { QuestionPanel } from "@/components/features/attempt/QuestionPanel"

const QUESTION = {
  id: 11,
  choices: ["It retries the request.", "It drops the request.", "It logs the error.", "It stops the server."],
  choices_ja: ["リクエストをやり直す", "リクエストを捨てる", "エラーを記録する", "サーバーを止める"],
  prompt: "What does the client do when the token expires?",
  prompt_ja: "トークンの期限が切れたとき、クライアントは何をするか。",
} as AttemptQuestion

const renderPanel = (overrides: Partial<Parameters<typeof QuestionPanel>[0]> = {}) => {
  const onChoose = vi.fn()
  render(
    <QuestionPanel
      answers={{}}
      currentIndex={0}
      questions={[QUESTION]}
      translatedQuestionIds={new Set()}
      onChoose={onChoose}
      onMove={vi.fn()}
      onToggleTranslation={vi.fn()}
      {...overrides}
    />,
  )
  return { onChoose }
}

describe("QuestionPanel", () => {
  describe("正常系", () => {
    it("選択肢を押すと設問の ID と選択肢の番号で onChoose を呼ぶ", async () => {
      const { onChoose } = renderPanel()
      await userEvent.click(screen.getByRole("button", { name: /It logs the error\./ }))
      expect(onChoose).toHaveBeenCalledWith(11, 2)
    })

    it("選んだ選択肢だけが押された状態になる", () => {
      renderPanel({ answers: { 11: 1 } })
      expect(screen.getByRole("button", { name: /It drops the request\./ })).toHaveAttribute("aria-pressed", "true")
      expect(screen.getByRole("button", { name: /It retries the request\./ })).toHaveAttribute("aria-pressed", "false")
    })

    it("和訳を出しているときは選択肢の和訳を出す", () => {
      renderPanel({ translatedQuestionIds: new Set([11]) })
      expect(screen.getByText("エラーを記録する")).toBeInTheDocument()
    })
  })

  describe("異常系", () => {
    it("和訳を出していないときは選択肢の和訳を出さない", () => {
      renderPanel()
      expect(screen.queryByText("エラーを記録する")).not.toBeInTheDocument()
    })
  })
})
```

`AttemptQuestion` の必須の項目が増えていれば、型の足りない項目を fixture に足す（`as` で隠さない）。

### コマンド

```bash
pnpm --filter "web^..." build
pnpm --filter web test test/components/features/attempt/QuestionPanel test/components/ui/ChoiceOption
pnpm --filter web typecheck
pnpm lint:fix
```

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（マウス） | alice、seed の公開中の問題 | `/passages` から問題を始め、選択肢を押し、別の選択肢に選び直し、提出 | 選んでいない選択肢は 2px の枠と厚みのキーキャップ、選んだものは藤色。押すと沈む。選択肢の音は今のまま。提出・結果の画面は今のまま |
| 正常（キーボード） | alice | `1`〜`4` で選び、`J` / `K` で設問を移り、`Tab` で選択肢に移って `Enter` で選ぶ | 今と同じく選べる。`Tab` で選択肢に移ると `outline` の輪が 3px 離れて見える |
| 正常（和訳） | alice | 「全文訳」をオン、または設問の「訳」を押す | 選択肢の英文の下に和訳 |
| スマホ | alice、375×667 | 下のシートで選ぶ | 選択肢が幅いっぱいで横にはみ出さない。厚みの分で選択肢の間が詰まって見えない |
| reduced motion | alice | OS の「視差効果を減らす」をオンにして選ぶ | 沈む動きが無く、色だけ変わる |
| 境界（結果） | alice | 提出した後の `/attempts/[id]/result` | 変わっていない（✓「正解」/「あなたの回答」の行のまま） |

スクリーンショット（`docs/screenshots/web-choice-option-reading/`）：解答の画面の PC（1280px）とスマホのシート（375px）で、選んでいない・選んだ・和訳を出した状態の before / after。結果の画面は after だけ（変わっていないことの確かめ）。参考のサービスとの比較表は、画面を作り直す PR ではないので「該当なし（部品の置き換え）」と書く。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| ★ 読解の解答の選択肢が `ChoiceOption` になり、既定は 2px の `line-strong` の枠と厚み（D23 (1)） | before / after のスクリーンショット |
| ★ `1`〜`4`・`J` / `K`・選択肢の音・和訳・提出の振る舞いが変わらない | D3・`QuestionPanel.test.tsx` |
| ★ フォーカスの輪が見え、選んだ状態は色と `aria-pressed` の両方で分かる（C6・C7） | D3 の「キーボード」 |
| ★ 結果の画面が変わらない | D3 の「結果」 |
| ★ mobile の型チェックが通る | `pnpm typecheck` |
| 375×667 の解答で、設問と 4 つの選択肢が、設問のシートの中でスクロールせずに見える。見えないなら選択肢の余白・文字の大きさを詰める（M1 の時点の監査の G5。Duolingo の 1 画面に入る作りに劣っていた。D62） | 375×667 のスクリーンショット（設問の文が長いもの・選択肢が長いものの 2 つ） |

## 次の step での利用

- 結果の画面（`ResultScreen` の `ChoiceRow`）を `ChoiceOption` の押せない表示にそろえるかは、読解の結果を作り直すとき（M4 以降）に決める
- デザインのモック（`app/mock/attempts/[id]/SolvingScreen.tsx`）の写しの選択肢は、モックを片付けるとき（M7-2）に一緒に扱う
