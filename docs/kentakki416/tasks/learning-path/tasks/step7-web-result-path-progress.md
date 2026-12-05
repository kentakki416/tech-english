# step7: 結果・ふりかえりにルミの反応と連続日数を出す（M2-7）

読解の結果画面と単語帳のふりかえりに、ルミの反応（正答に合わせて喜ぶ・励ます）と、その日の最初の学習なら「連続 N 日目」を足す。仕様は [README の「完了の画面」](../README.md#完了の画面)。

O16 で、ボードは文法の章の 1 本道になり、読解と単語はボードのマスを埋めなくなった（`relaunch/decisions.md` の D68・D69）。そのため、この step の画面には「マスを進めました」も主要ボタン「ボードに戻る」も出さない（D69 (5)・D71 (3)）。マスの進みを出すのは文法の節の完了の区画（M3-5）と章末テストの結果（M3-6）で、その部品（`PathProgressNote`・`BOARD_HREF`）は M3-5 が作る。この step は、M3-5・M3-6 も使うルミの反応（`LumiReaction`・`resolveResultReaction`）と連続日数の行（`StreakNote`）を作る。

並びは分析の提言の「結果 → 得た XP（step4）→ 連続日数」。値は api の `rewards`（step1）と正答数を描くだけで、連続日数・その日の最初かは web で判定しない（R5）。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [画面の状態](#画面の状態)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象画面・ファイル

### 画面（Next.js Route）

| Route | コンポーネント | 変わること |
| --- | --- | --- |
| `/attempts/[id]/result` | `ResultScreen`（Client） | 点数の横にルミの反応、XP の下に連続日数の行（その日の最初だけ） |
| `/vocabulary/session`（ふりかえり） | `SessionReview`（Client） | ルミの反応、XP の下に連続日数の行、「覚えた」「まだ」の数の形 |

### 呼び出す API

新しい呼び出しは無い。step4 までに取っている値を使う。

| メソッド / パス | 使う値 | 経路 |
| --- | --- | --- |
| `GET /api/attempt/:id` | `rewards.streak`・`correct_count`・`question_count` | Server Component（`attemptApi.getDetail`） |
| `POST /api/vocabulary/review` | 1 枚ごとの `rewards.streak` | Server Action（`reviewVocabularyCardAction`。step4 で `rewards` を返す） |

`rewards.path.completed_tiles` は読解と単語では常に空の配列（D69 (6)）なので、この step では使わない。

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/features/result/result-reaction.ts`（新規） | ルミの反応・連続日数の文 |
| `apps/web/src/features/vocabulary/session-rewards.ts` | 1 回分の連続日数をまとめる関数を足す |
| `apps/web/src/components/ui/Lumi.tsx` | M1-15 がマージ済みなら変えない（`celebrate`・`cheer`・`oops` の 3D の WebP と、48px 以下の SVG が入っている）。M1-15 より先なら、ポーズ `celebrate`・`cheer`・`oops` を今の形（SVG）で足し、M1-15 が WebP に替える |
| `apps/web/test/components/ui/Lumi.test.tsx` | ポーズの一覧に、`Lumi.tsx` に足したポーズ（`celebrate`・`cheer`・`oops`）を足す |
| `apps/web/public/characters/lumi/` | M1-15 より先にこの step を出すときだけ、試作の SVG（`celebrate`・`cheer`・`oops`）を置く |
| `apps/web/src/components/features/learning-reward/LumiReaction.tsx`（新規） | ルミと 1 行の文 |
| `apps/web/src/components/features/learning-reward/StreakNote.tsx`（新規） | 「連続 N 日目」と明かりの点 |
| `apps/web/src/components/features/attempt/ResultScreen.tsx` | ルミ・連続日数の行 |
| `apps/web/src/components/features/vocabulary/SessionReview.tsx` | ルミ・連続日数の行・「覚えた」「まだ」の数 |
| `apps/web/src/app/attempts/[id]/result/loading.tsx` | 骨組みにルミの場所を足す |
| `apps/web/test/features/result/result-reaction.test.ts`（新規）・`apps/web/test/features/vocabulary/session-rewards.test.ts` | テスト |
| `docs/screenshots/web-result-reaction/` | before / after と画面録画（D4） |

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| 結果画面のルミ | [character.md の「画面と場面の対応」](../../../relaunch/design/character.md#画面と場面の対応) | 全問正解 `celebrate`、半分以上 `cheer`、半分未満 `oops`（責めない文と組む）。単語帳の終わり `cheer`。絵は 3D のモデルから書き出した WebP（O12。表示は 96px） |
| 完了の後の流れ | [recommendations.md の「完了からジャンプまでの流れ」](../../../relaunch/analysis/recommendations.md#完了からジャンプまでの流れ) | 結果 → XP → 連続日数（その日の最初の 1 回だけ、短く）。読解と単語ではボードに戻る流れは無い（O16） |
| 連続日数の印 | [screens.md の「全画面に共通すること」](../../../relaunch/design/screens.md#全画面に共通すること) | 炎を使わず、黄緑の明かりの点（D7） |
| 問題を解いた後の画面（O15 (4)） | デザイナの「問題を解いた後に出る画面」（Duolingo のレッスンの完了のように、得たもの・次の行動・キャラクターの反応） | 着手の時点でデザイナの案ができていれば、ルミと連続日数の置き場所と大きさはそれに合わせる（この step の純関数と部品は変わらない）。できていなければこの設計書のとおりに作り、案ができたら直す step を起こす |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step4（M2-4） | `XpReward`、`CardAnswer.rewards`、`session-rewards.ts` の `SessionAnswerRewards`、`ResultScreen` の XP の区画 | 前提 |
| step1（M2-1） | `rewards.streak`（`current`・`is_first_of_day`） | 前提（マージ済み） |
| M1-12b（D62 (2)） | ふりかえりの主要ボタンを 640px 未満で画面の下に張り付かせる形 | 前提。M1-12b より先に M2-4 が入れば、M2-4 が同じ直しを含める（D62 (2)）。どちらかの後なので、この step はボタンの位置を変えない |
| M1-14・M1-15 | `celebrate`・`cheer`・`oops` の 3D の WebP と `resolveLumiSrc(pose, size)` | M1-15 の後が望ましい。先なら試作の SVG で出し、M1-15 で 3D の絵に替わる（`Lumi` の中だけの変更で、この step のコードは変わらない）。M1-14・M1-15 は O15（ルミの作り方）が決まるまで止まっている |

ボード（M2-5）とジャンプ（M2-6）には依存しない（O16 で読解と単語はボードのマスを埋めない）。

## 処理フロー

```mermaid
flowchart TB
    rewards["rewards（api）"] --> first{"streak.is_first_of_day"}
    first -- はい --> streak["StreakNote：連続 N 日目（明かりの点）"]
    first -- いいえ --> none["連続日数の行を出さない"]
    score["正答数 / 設問数"] --> reaction["resolveResultReaction<br/>celebrate / cheer / oops と文"]
    session["ふりかえり"] --> sessionReaction["SESSION_REACTION（cheer）"]
    session --> sum["summarizeSessionStreak<br/>最後の答えの連続日数と、どれかがその日の最初だったか"]
    sum --> first
```

### 処理の流れ

1. 結果画面：`resolveResultReaction` で正答からルミのポーズと文を決め、点数の横に出す
2. step4 の `XpReward` の下に、`rewards.streak.is_first_of_day` なら `StreakNote` を置く。そうでなければ何も出さない
3. 主要ボタンと副ボタンは今のまま（結果は「次の問題を解く」が主要。M4-2 で「次の記事を選ぶ」に変える。D69 (5)）
4. ふりかえり：ルミは `SESSION_REACTION`（`cheer`「今日の単語を進めました」）。`summarizeSessionStreak` で 1 回分の連続日数（最後の答えの値と、どれかの答えがその日の最初だったか）を求め、その日の最初なら `StreakNote` を出す
5. ふりかえりの「覚えた」「まだ」の数を 2 つの別の塊にする（D62 (6)）

## 画面の状態

### 読解の結果画面

| 状態 | ルミ | 連続日数の行 | 主要ボタン | 副ボタン |
| --- | --- | --- | --- | --- |
| 全問正解・その日の最初 | `celebrate`「全問正解です」 | 「連続 5 日目」「今日の学習を記録しました」 | 次の問題を解く（今のまま） | もう一度解く（PC は「ホームへ」も。今のまま） |
| 半分以上・その日 2 回目 | `cheer`「よく読めました」 | 出さない | 同上 | 同上 |
| 半分未満 | `oops`「根拠の文を見直してみましょう」 | その日の最初なら出す | 同上 | 同上 |

### 単語帳のふりかえり

| 状態 | ルミ | 連続日数の行 | 主要ボタン | 副ボタン |
| --- | --- | --- | --- | --- |
| その日の最初 | `cheer`「今日の単語を進めました」 | 「連続 5 日目」 | もう 1 回（今のまま） | 単語帳のトップへ |
| その日 2 回目以降 | `cheer`「今日の単語を進めました」 | 出さない | もう 1 回 | 単語帳のトップへ |
| 保存中 | `cheer` | 出さない（保存が終われば出す） | もう 1 回（今のまま「保存しています…」で押せない） | 単語帳のトップへ |

## 設計方針

- **判定は api の値だけで行う**。その日の最初かは `rewards.streak.is_first_of_day`、連続日数は `rewards.streak.current`。結果画面を開き直しても api が同じ値を返す（README の「報酬のレスポンス」）ので、表示も変わらない（R5）
- **ボードのマスは出さない**（O16・D69 (5)）。読解の提出と単語帳の答えはマスを埋めないので、「マスを進めました」と「ボードに戻る」は出さない。主要ボタンは今のまま 1 つ（C1）
- **ルミの反応は正答の割合で決める**（character.md）。全問正解 `celebrate`、半分以上 `cheer`、半分未満 `oops`。文は責めない言葉にする（「不正解」「WRONG」を使わない。B5）。表情に意味があるので `alt` を付ける（M1-8 の「飾りのときは空」の例外）
- **ルミの絵は 3D のモデルから書き出した WebP**（O12。M1-14・M1-15）。表示は 96px なので WebP（`-240.webp`）になる。M1-15 より先にこの step を出すときだけ、`Lumi` のポーズ `celebrate`・`cheer`・`oops` を足して試作の SVG を `public/characters/lumi/` に置く（M1-15 が WebP に替える）。O15 でルミを 2D のベクターにすると決まったら、`Lumi` の中だけが変わる
- **動きは必須**（D44）：ルミの反応は、出るときに下から小さく浮き上がって止まる（`motion-safe:animate-card-rise`、M1-2 のトークン）。連続日数の明かりの点は灯る（`motion-safe:animate-lamp-on`）。静止画だけでは完了にしない。reduced motion では最初から止まった状態で出す
- **連続日数はその日の最初の学習だけ**出す（分析の提言の「1 日 1 回は中くらい、毎回は小さく」）。2 回目以降の完了で毎回出すと、すぐに飛ばされる表示になる
- **`StreakNote` は M3-5・M3-6 と M2-10 も使う**部品にする。文法の節の完了の区画では、M3-5 が作る `PathProgressNote`（マスの進み）の下に同じ行を出す。救済と節目（M2-10）はこの部品に行を足す
- **ふりかえりのボタンの位置は変えない**。M1-12b（または M2-4）で 640px 未満の主要ボタンは画面の下に張り付いているので、ルミと連続日数の行を足しても 375×667 のファーストビューに主要ボタンが入る（C1。確かめるだけ）
- **ふりかえりの「覚えた」「まだ」は 2 つの塊にする**（D62 (6)）。今は「6 覚えた / 4 まだ」が分数（「6 / 4」）に読めるので、数とラベルの組を 2 つの枠に分け、間に区切りの記号を置かない。中黒（・）でも並べない（B5）
- ルミは完了の画面だけに出し、解答中・カードをめくっている間には出さない（B8）
- 結果画面の骨組み（M1-9 の `loading.tsx`）に、ルミの場所（点数の行の右に 96px）を足す（C10）。連続日数の行は出ない日もあるので骨組みに箱を置かない（1 行で、出るときは XP の区画の中に入り、下の区画を押し下げない）

## 対応内容

### `apps/web/src/features/result/result-reaction.ts`（新規）

```ts
import type { LumiPose } from "@/components/ui/Lumi"

export type LumiReactionContent = {
  alt: string
  message: string
  pose: LumiPose
}

export const SESSION_REACTION: LumiReactionContent = {
  alt: "単語を進めて両腕を上げて喜ぶルミ",
  message: "今日の単語を進めました",
  pose: "cheer",
}

export const resolveResultReaction = ({
  correctCount,
  questionCount,
}: {
  correctCount: number
  questionCount: number
}): LumiReactionContent => {
  if (questionCount > 0 && correctCount === questionCount) {
    return { alt: "全問正解して跳ねて喜ぶルミ", message: "全問正解です", pose: "celebrate" }
  }
  if (correctCount * 2 >= questionCount) {
    return { alt: "よく読めて両腕を上げて喜ぶルミ", message: "よく読めました", pose: "cheer" }
  }
  return { alt: "頭に手を当てて考えるルミ", message: "根拠の文を見直してみましょう", pose: "oops" }
}

export const describeStreakDay = (current: number): string => `連続 ${current} 日目`
```

### `apps/web/src/features/vocabulary/session-rewards.ts`

step4 のファイルに足す。

```ts
export type SessionStreak = {
  current: number
  isFirstOfDay: boolean
}

export const summarizeSessionStreak = (answers: readonly SessionAnswerRewards[]): SessionStreak | null => {
  const streaks = answers.flatMap(answer => (answer.rewards ? [answer.rewards.streak] : []))
  const latest = streaks.at(-1)
  if (!latest) return null
  return { current: latest.current, isFirstOfDay: streaks.some(streak => streak.is_first_of_day) }
}
```

### `apps/web/src/components/ui/Lumi.tsx`

M1-15 がマージ済みなら変えない（3D の WebP の `celebrate`・`cheer`・`oops` と、表示の大きさで SVG と WebP を選ぶ `resolveLumiSrc(pose, size)` が入っている）。M1-15 より先にこの step を出すときだけ、次のとおり今の形（SVG）でポーズを足す（キーはアルファベット順。ほかの step が `sleepy` などを足していれば、後からマージする方が並べ直す）。

```tsx
export type LumiPose = "celebrate" | "cheer" | "idle" | "oops" | "read" | "think"

const LUMI_SRC: Record<LumiPose, string> = {
  celebrate: "/characters/lumi/lumi-celebrate.svg",
  cheer: "/characters/lumi/lumi-cheer.svg",
  idle: "/characters/lumi/lumi-idle.svg",
  oops: "/characters/lumi/lumi-oops.svg",
  read: "/characters/lumi/lumi-read.svg",
  think: "/characters/lumi/lumi-think.svg",
}
```

試作の SVG を置くとき（M1-15 より先のときだけ。`id` をポーズごとに変える）：

```bash
for pose in celebrate cheer oops; do
  git show "origin/kentakki416:docs/kentakki416/relaunch/design/prototypes/character/lumi-$pose.svg" > "apps/web/public/characters/lumi/lumi-$pose.svg"
  perl -pi -e "s/id=\"title\"/id=\"lumi-$pose-title\"/; s/aria-labelledby=\"title\"/aria-labelledby=\"lumi-$pose-title\"/" "apps/web/public/characters/lumi/lumi-$pose.svg"
done
```

### `apps/web/src/components/features/learning-reward/LumiReaction.tsx`（新規）

```tsx
import { Lumi } from "@/components/ui/Lumi"
import type { LumiReactionContent } from "@/features/result/result-reaction"

export function LumiReaction({ className = "", reaction, size }: { className?: string, reaction: LumiReactionContent, size: number }) {
  return (
    <div className={`flex flex-col items-center gap-2 text-center ${className}`}>
      <Lumi alt={reaction.alt} className="motion-safe:animate-card-rise" pose={reaction.pose} size={size} />
      <p className="text-sm font-semibold text-fg">{reaction.message}</p>
    </div>
  )
}
```

### `apps/web/src/components/features/learning-reward/StreakNote.tsx`（新規）

```tsx
import { describeStreakDay } from "@/features/result/result-reaction"

export function StreakNote({ days }: { days: number }) {
  return (
    <p className="flex items-center gap-2 text-sm text-fg">
      <span aria-hidden className="size-2.5 rounded-full bg-primary shadow-glow-primary-sm motion-safe:animate-lamp-on" />
      <span className="font-display text-base font-extrabold tabular-nums">{describeStreakDay(days)}</span>
      <span className="text-xs text-fg-muted">今日の学習を記録しました</span>
    </p>
  )
}
```

### `apps/web/src/components/features/attempt/ResultScreen.tsx`

```tsx
import { LumiReaction } from "@/components/features/learning-reward/LumiReaction"
import { StreakNote } from "@/components/features/learning-reward/StreakNote"
import { resolveResultReaction } from "@/features/result/result-reaction"
```

```tsx
  const reaction = resolveResultReaction({ correctCount: result.correct_count, questionCount: result.question_count })
  const streakDays = result.rewards.streak.is_first_of_day ? result.rewards.streak.current : null
```

点数の区画（`ScoreSquares` から「問正解」まで）を、左に点数・右にルミの 2 列にする。

```tsx
            <div className="flex items-start justify-between gap-4">
              <div>
                <ScoreSquares animate results={results} size="lg" />
                <p className="mt-4 flex items-baseline gap-2">
                  <span className="text-[34px] leading-none font-semibold tracking-tight text-fg tabular-nums">
                    {result.correct_count} / {result.question_count}
                  </span>
                  <span className="text-sm text-fg-muted">問正解</span>
                </p>
              </div>
              <LumiReaction className="w-32 shrink-0" reaction={reaction} size={96} />
            </div>
```

step4 の XP の区画の中、`XpReward` の下に足す。

```tsx
          {streakDays !== null && (
            <div className="mt-4 border-t border-line pt-4">
              <StreakNote days={streakDays} />
            </div>
          )}
```

上部バー（PC）と下に固定のバー（スマホ）のボタンは変えない。

### `apps/web/src/components/features/vocabulary/SessionReview.tsx`

```tsx
import { LumiReaction } from "@/components/features/learning-reward/LumiReaction"
import { StreakNote } from "@/components/features/learning-reward/StreakNote"
import { SESSION_REACTION } from "@/features/result/result-reaction"
import { summarizeSessionStreak, summarizeSessionXp } from "@/features/vocabulary/session-rewards"
```

```tsx
  const streak = isSaving ? null : summarizeSessionStreak(answers)
  const streakDays = streak?.isFirstOfDay ? streak.current : null
```

「覚えた」「まだ」の数を 2 つの枠にする（今は 1 行の中で「覚えた 6 / 4 まだ」と並び、分数に読める）。色は今のまま（覚えたは `primary`、まだは `fg`）。

```tsx
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-card border border-line bg-surface px-4 py-3 text-center">
          <dt className="text-sm text-fg-muted">覚えた</dt>
          <dd className="mt-1 text-4xl font-semibold text-primary tabular-nums">{rememberedCount}</dd>
        </div>
        <div className="rounded-card border border-line bg-surface px-4 py-3 text-center">
          <dt className="text-sm text-fg-muted">まだ</dt>
          <dd className="mt-1 text-4xl font-semibold text-fg tabular-nums">{answers.length - rememberedCount}</dd>
        </div>
      </dl>
      <LumiReaction className="mt-6" reaction={SESSION_REACTION} size={96} />
```

step4 の `XpReward` の `Panel` の中、`XpReward` の下に足す。

```tsx
        {streakDays !== null && (
          <div className="mt-5 border-t border-line pt-5">
            <StreakNote days={streakDays} />
          </div>
        )}
```

ボタン（「もう 1 回」「単語帳のトップへ」）は M1-12b（または M2-4）の形のまま変えない。

### `apps/web/src/app/attempts/[id]/result/loading.tsx`

M1-9 の骨組みの点数の箱を、右にルミの場所（`size-24` と 1 行）を持つ 2 列にする。

```tsx
        <div className="flex items-start justify-between gap-4">
          <div>
            <Skeleton className="h-6 w-40" />
            <Skeleton className="mt-4 h-9 w-28" />
          </div>
          <div className="flex w-32 flex-col items-center gap-2">
            <Skeleton className="size-24 rounded-full" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
```

## 動作確認

### テスト

#### `apps/web/test/features/result/result-reaction.test.ts`（新規）

```ts
import { describeStreakDay, resolveResultReaction } from "@/features/result/result-reaction"

describe("resolveResultReaction", () => {
  describe("正常系", () => {
    it("全問正解は celebrate", () => {
      expect(resolveResultReaction({ correctCount: 4, questionCount: 4 })).toEqual(expect.objectContaining({ message: "全問正解です", pose: "celebrate" }))
    })

    it("ちょうど半分と半分より上は cheer", () => {
      expect(resolveResultReaction({ correctCount: 2, questionCount: 4 }).pose).toBe("cheer")
      expect(resolveResultReaction({ correctCount: 3, questionCount: 4 }).pose).toBe("cheer")
      expect(resolveResultReaction({ correctCount: 3, questionCount: 5 }).pose).toBe("cheer")
    })

    it("半分未満は oops で、責めない文", () => {
      const reaction = resolveResultReaction({ correctCount: 1, questionCount: 4 })
      expect(reaction.pose).toBe("oops")
      expect(reaction.message).not.toMatch(/不正解|WRONG/)
    })

    it("どの反応にも代替テキストがある", () => {
      for (const correctCount of [0, 2, 4]) {
        expect(resolveResultReaction({ correctCount, questionCount: 4 }).alt).not.toBe("")
      }
    })
  })

  describe("異常系", () => {
    it("0 問正解は oops", () => {
      expect(resolveResultReaction({ correctCount: 0, questionCount: 4 }).pose).toBe("oops")
    })

    it("設問が 0 問なら全問正解とは言わない", () => {
      expect(resolveResultReaction({ correctCount: 0, questionCount: 0 }).pose).toBe("cheer")
    })
  })
})

describe("describeStreakDay", () => {
  describe("正常系", () => {
    it("数字と単位の間に半角スペース", () => {
      expect(describeStreakDay(5)).toBe("連続 5 日目")
    })
  })
})
```

#### `apps/web/test/features/vocabulary/session-rewards.test.ts`（足す）

step4 の答えの作り方を、`streak` も受けるように直してから足す。

```ts
const buildAnswer = ({ isFirstOfDay = false, streak = 3 }: { isFirstOfDay?: boolean, streak?: number }) => ({
  rewards: {
    path: { completed_tiles: [] },
    streak: { current: streak, is_first_of_day: isFirstOfDay },
    xp: { breakdown: [{ amount: 1, count: 1, kind: "vocabulary_review" as const }], earned: 1 },
  },
})

describe("summarizeSessionStreak", () => {
  describe("正常系", () => {
    it("最後の答えの連続日数と、どれかがその日の最初だったか", () => {
      expect(summarizeSessionStreak([buildAnswer({ isFirstOfDay: true, streak: 5 }), buildAnswer({ streak: 5 })])).toEqual({ current: 5, isFirstOfDay: true })
    })

    it("その日 2 回目の 1 回分なら isFirstOfDay は false", () => {
      expect(summarizeSessionStreak([buildAnswer({ streak: 5 }), buildAnswer({ streak: 5 })])).toEqual({ current: 5, isFirstOfDay: false })
    })
  })

  describe("異常系", () => {
    it("保存できた答えが無ければ null", () => {
      expect(summarizeSessionStreak([{ rewards: null }])).toBeNull()
      expect(summarizeSessionStreak([])).toBeNull()
    })
  })
})
```

### コマンド

```bash
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
```

- `verify-web-page` skill で結果画面（全問正解・半分以上・半分未満）とふりかえりを開き、`/sign-in` に飛ばされていない・コンソールの error が 0 件・主要ボタンが 1 つであること（D1）

before / after を `docs/screenshots/web-result-reaction/{before,after}-{番号}-{状態}-{1280,375}.png` に撮る。

画面録画（品質ゲートの D4・D44）：**本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で**、01（全問正解・その日の最初）と 04（ふりかえり・その日の最初）を、通常と reduced motion（OS の「視差効果を減らす」）の両方、375px と 1280px で録画し（mp4 / webm / GIF）、`docs/screenshots/web-result-reaction/` に置く。ルミ（3D の絵）が浮き上がって出るところと、連続日数の明かりの点が灯るところを入れる。**相互レビューのエンジニアとディレクタも、自分でアプリを起動して録画して確かめる**（作者の録画を見るだけでは不可）。

| 番号 | 状態 | 作り方 |
| --- | --- | --- |
| 01 | 結果・全問正解・その日の最初 | alice（下の「準備」の後）。問題を全問正解で提出 |
| 02 | 結果・半分以上・その日 2 回目 | 01 の直後に別の問題を 2/4 で提出 |
| 03 | 結果・半分未満 | 1/4 で提出 |
| 04 | ふりかえり・その日の最初 | 準備の後に、単語帳の 1 回分を答える |
| 05 | ふりかえり・その日 2 回目 | 04 の後にもう 1 回分を答える |

### D3 のシナリオ

準備：alice の今日の記録を昨日に動かし、「その日の最初」を作る（戻し方は下）。

```sql
UPDATE reading_attempts SET study_date = study_date - 1 WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local') AND study_date = CURRENT_DATE RETURNING id;
UPDATE vocabulary_reviews SET study_date = study_date - 1 WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local') AND study_date = CURRENT_DATE RETURNING id;
```

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（読解・その日の最初） | alice。準備の後 | 問題を全問正解で提出 | ルミ `celebrate`「全問正解です」、「連続 N 日目」。「マスを進めました」と「ボードに戻る」は出ない。主要ボタンは今のまま「次の問題を解く」の 1 つ |
| 正常（読解・半分以上・2 回目） | 上の直後 | 別の問題を 2/4 で提出 | ルミ `cheer`「よく読めました」、連続日数の行は出ない |
| 正常（読解・半分未満） | 上の直後 | 1/4 で提出 | ルミ `oops`「根拠の文を見直してみましょう」。責める文言が無い |
| 正常（ふりかえり・その日の最初） | alice。準備の後（単語の復習がある） | 単語帳の 1 回分を最後まで答える | ルミ `cheer`「今日の単語を進めました」、「連続 N 日目」。「覚えた」「まだ」が 2 つの枠で、分数に読めない |
| 境界（その日 2 回目） | 上の後 | もう 1 回分 | 連続日数の行が出ない |
| 境界（開き直し） | 正常の 1 つめの結果画面 | 再読み込み | 同じ表示（ルミ・連続日数）。api が同じ報酬を返す |
| 境界（ファーストビュー） | ふりかえり、まだの単語が 10 個 | 375×667 で開く | 主要ボタン「もう 1 回」がスクロールせずに押せる（C1。M1-12b の張り付き） |
| エラー（保存の失敗） | 開発ツールで最後のカードの Server Action を止める | ふりかえり | 「保存できなかったカードが 1 枚あります」の帯。連続日数の行は、保存できた答えのどれかがその日の最初なら出る |
| 境界（reduced motion） | 01 の状態 | OS の「視差効果を減らす」をオン | ルミは浮き上がらずに出て、明かりの点が最初から灯った状態（動かない）。画面録画 |

データの戻し方：準備で昨日に動かした行は、控えた `id` に `SET study_date = study_date + 1` で戻す。確認で足した提出と答えは、自分の worktree の dev DB を作り直して消す。

参考のサービスとの比較（C-2 の「結果・完了」）：

| 観点 | 参考 | この step での判定の目安 |
| --- | --- | --- |
| ★ 得たもの（スコア・XP・時間）が最初に分かる | Duolingo のレッスンの完了、TryHackMe のルームの完了 | 点数・XP（step4）の後に、その日の最初なら連続日数が続く |
| ★ 次の行動が 1 つ（主要ボタン）に決まっている | 同上（Duolingo は「続ける」の 1 つ） | 主要ボタンは今のまま 1 つ（結果は「次の問題を解く」、ふりかえりは「もう 1 回」） |
| 解説・間違いに戻れる | HTB Academy の答え合わせ | 設問ごとの解説は今のまま |
| キャラクターの反応が結果に合っている | Duolingo の完了の画面のキャラクター | 全問正解・半分以上・半分未満でポーズと文が変わる（スクリーンショット 01〜03） |

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 全問正解・半分以上・半分未満・0 問と、単語帳の 1 回分の終わりで、ルミの反応と文が仕様どおり。その日の最初の学習とそうでないときで「連続 N 日目」が出る・出ない | D3 の「正常」と「境界（その日 2 回目）」、スクリーンショット 01〜05 |
| 「マスを進めました」と「ボードに戻る」を出していない（O16・D69 (5)） | スクリーンショット 01〜05 |
| ★ 主要ボタンが 1 つで、375×667 と 1280×800 のファーストビューに入る（C1） | スクリーンショットと D3 の「境界（ファーストビュー）」 |
| ふりかえりの「覚えた」と「まだ」の数を 2 つの別の塊（数とラベルの組）にし、分数（「6 / 4」）に読めない形にする。中黒（・）で並べない（B5。D62） | ふりかえりのスクリーンショット（375px・1280px）と読み上げの文 |
| ★ ルミの反応に代替テキストがある。責める文言が無い（B5） | スクリーンショット 01〜03、`result-reaction.test.ts` |
| ★ ルミ・XP を解答中・カードをめくっている間に出していない（B8） | 解答画面と 1 回分の途中のスクリーンショット |
| ★ 表示の計算の純関数の全部の分岐にテストがある（E6） | `result-reaction.test.ts`・`session-rewards.test.ts` |
| ★ 読み込み後にレイアウトがずれない（C10） | 結果画面の Lighthouse の CLS 0.1 以下 |
| **ルミの出方と明かりの点の灯り方は必須の動きで、静止画だけでは完了にしない**（D44）。**本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で、通常と reduced motion の両方・375px と 1280px の画面録画を PR に載せる**（D4）。相互レビューのエンジニアとディレクタも自分で起動して録画して確かめた | 画面録画と、PR 本文の「相互レビューの記録」・ディレクタの判定 |

## 次の step での利用

- **M3-5（文法の節の完了）**: 節の完了の区画で `LumiReaction`・`StreakNote`・`LumiReactionContent` を使い、マスの進み（`PathProgressNote`）と「ボードに戻る」（`BOARD_HREF`）は M3-5 が作る（D71 (3)）
- **M3-6（章末テスト）**: 結果で `LumiReaction`・`StreakNote` と、M3-5 の `PathProgressNote` を使う
- **step10（M2-10 救済と節目）**: `StreakNote` に、救済が効いた日・救済が増えたことの 1 行を足す。`summarizeSessionStreak` に救済と節目の値を足す。結果とふりかえりに節目のお祝いを重ねる
- **M4-2（読解の一覧）**: 結果の主要ボタンを「次の記事を選ぶ」（`/passages`）に変える（D69 (5)）
- **ポーズの素材**: 3D のモデルから M1-14 で書き出す（O15 で作り方が決まってから）。M1-15 で `Lumi` が WebP に替わると、この step の画面も 3D の絵になる（この step のコードは変わらない）
