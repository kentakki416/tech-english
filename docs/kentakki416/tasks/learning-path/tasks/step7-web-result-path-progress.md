# step7: 結果・ふりかえりにパスの完了を出す（M2-7）

> **O16 による変更（2026-12-05）**：読解の結果と単語帳のふりかえりではマスが埋まらないので、「マスを進めました」と主要ボタン「ボードに戻る」を出さない。出すのはルミの反応と、その日の最初の学習なら連続 N 日目だけ。`PathProgressNote` のマスの部分と `BOARD_HREF` は M3-5 が作る。依存から M2-5 を外す（`relaunch/decisions.md` の D69 (5)・D71 (3)）。M0-6 で書き直すまで D68〜D71 を正とする。

完了の画面からボードへ戻る流れを作る。読解の結果画面と単語帳のふりかえりに、ルミの反応（正答に合わせて喜ぶ・励ます）、「マスを 1 つ進めました」とマスの名前、その日の最初の学習なら「連続 N 日目」を足し、この活動でマスが埋まったときは主要ボタンを「ボードに戻る」にする。ボードに戻るとホームでジャンプの演出（step6）が出る。仕様は [README の「完了の画面」](../README.md#完了の画面)。

並びは分析の提言の「結果 → 得た XP（step4）→ 連続日数 → ボードに戻る」。値は api の `rewards`（step1・step2）を描くだけで、マスが埋まったか・連続日数は web で判定しない（R5）。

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
| `/attempts/[id]/result` | `ResultScreen`（Client） | 点数の横にルミの反応、XP の下にマスの完了と連続日数、上部バー（PC）と下に固定のバー（スマホ）の主要ボタン |
| `/vocabulary/session`（ふりかえり） | `SessionReview`（Client） | ルミの反応、マスの完了と連続日数、主要ボタン、ボタンの位置 |

### 呼び出す API

新しい呼び出しは無い。step4 までに取っている値を使う。

| メソッド / パス | 使う値 | 経路 |
| --- | --- | --- |
| `GET /api/attempt/:id` | `rewards.path.completed_tiles`・`rewards.streak`・`correct_count`・`question_count` | Server Component（`attemptApi.getDetail`） |
| `POST /api/vocabulary/review` | 1 枚ごとの `rewards.path.completed_tiles`・`rewards.streak` | Server Action（`reviewVocabularyCardAction`。step4 で `rewards` を返す） |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/features/result/result-reaction.ts`（新規） | ルミの反応・マスの完了の文・連続日数の文・主要ボタン |
| `apps/web/src/features/vocabulary/session-rewards.ts` | 1 回分の中で埋まったマスと連続日数をまとめる関数を足す |
| `apps/web/src/components/ui/Lumi.tsx` | M1-15 がマージ済みなら変えない（`celebrate`・`cheer`・`oops` の 3D の WebP と、48px 以下の SVG が入っている）。M1-15 より先なら、ポーズ `celebrate`・`cheer`・`oops` を今の形（SVG）で足し、M1-15 が WebP に替える |
| `apps/web/test/components/ui/Lumi.test.tsx` | ポーズの一覧に、`Lumi.tsx` に足したポーズ（`celebrate`・`cheer`・`oops`）を足す |
| `apps/web/public/characters/lumi/` | M1-15 より先にこの step を出すときだけ、試作の SVG（`celebrate`・`cheer`・`oops`）を置く |
| `apps/web/src/components/features/learning-reward/LumiReaction.tsx`（新規） | ルミと 1 行の文 |
| `apps/web/src/components/features/learning-reward/PathProgressNote.tsx`（新規） | 「マスを 1 つ進めました」と「連続 N 日目」 |
| `apps/web/src/components/features/attempt/ResultScreen.tsx` | ルミ・マスと連続日数の区画・主要ボタン |
| `apps/web/src/components/features/vocabulary/SessionReview.tsx` | ルミ・マスと連続日数・主要ボタン・ボタンの位置 |
| `apps/web/src/app/attempts/[id]/result/loading.tsx` | 骨組みにルミの場所とマスの区画の箱を足す |
| `apps/web/test/features/result/result-reaction.test.ts`（新規）・`apps/web/test/features/vocabulary/session-rewards.test.ts` | テスト |
| `docs/screenshots/web-result-path-progress/` | before / after と画面録画（D4） |

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| 結果画面のルミ | [character.md の「画面と場面の対応」](../../../relaunch/design/character.md#画面と場面の対応) | 全問正解 `celebrate`、半分以上 `cheer`、半分未満 `oops`（責めない文と組む）。単語帳の終わり `cheer`。絵は 3D のモデルから書き出した WebP（O12。160〜200px） |
| 完了の後の流れ | [recommendations.md の「完了からジャンプまでの流れ」](../../../relaunch/analysis/recommendations.md#完了からジャンプまでの流れ) | 結果 → XP → 連続日数（その日の最初の 1 回だけ、短く）→「ボードに戻る」 |
| 連続日数の印 | [screens.md の「全画面に共通すること」](../../../relaunch/design/screens.md#全画面に共通すること) | 炎を使わず、黄緑の明かりの点（D7） |
| マス | [learning-path-motion.md の「マスの形」](../../../relaunch/design/learning-path-motion.md#マスの形) | 完了したマスの小さな印（黄緑のキーキャップ + ✓）を「マスを 1 つ進めました」の頭に置く |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step4（M2-4） | `XpReward`、`CardAnswer.rewards`、`session-rewards.ts`、`ResultScreen` の `xpTotal` | 前提 |
| step5（M2-5） | ホームのボード（「ボードに戻る」の行き先 `/` にボードがある） | 前提 |
| step2（M2-2） | `rewards.path.completed_tiles`（提出・答えで埋まったマスの配列。今日の分が 0 枚の単語のマスを続けて埋めると 2 つ以上になる。D34） | 前提 |
| step1（M2-1） | `rewards.streak`（`current`・`is_first_of_day`） | 前提 |
| step6（M2-6） | ジャンプの演出 | 無くてもよい（並行）。無いときは「ボードに戻る」でボードに戻り、マスの色が変わっているだけ |
| M1-14・M1-15 | `celebrate`・`cheer`・`oops` の 3D の WebP と `resolveLumiSrc(pose, size)` | M1-15 の後が望ましい。先なら試作の SVG で出し、M1-15 で 3D の絵に替わる（`Lumi` の中だけの変更で、この step のコードは変わらない） |

## 処理フロー

```mermaid
flowchart TB
    rewards["rewards（api）"] --> tile{"path.completed_tiles<br/>が空でない"}
    tile -- はい --> note["PathProgressNote：マスを N つ進めました<br/>（ユニットを終えたらユニットを完了しました）"]
    tile -- はい --> board["主要ボタン：ボードに戻る（/）"]
    tile -- いいえ --> keep["主要ボタン：今のまま<br/>結果は「次の問題を解く」、ふりかえりは「もう 1 回」"]
    rewards --> first{"streak.is_first_of_day"}
    first -- はい --> streak["連続 N 日目（明かりの点）"]
    first -- いいえ --> none["連続日数の行を出さない"]
    score["正答数 / 設問数"] --> reaction["resolveResultReaction<br/>celebrate / cheer / oops と文"]
```

### 処理の流れ

1. 結果画面：`resolveResultReaction` で正答からルミのポーズと文を決め、点数の横に出す
2. step4 の `XpReward` の下に、`PathProgressNote` を置く。`rewards.path.completed_tiles` が空でなければ `describeCompletedTiles` の文、`rewards.streak.is_first_of_day` なら `describeStreakDay` の文を出す。どちらも無ければ区画ごと出さない
3. `resolveResultActions` で主要ボタンと副ボタンを決め、上部バー（PC）と下に固定のバー（スマホ）に並べる
4. ふりかえり：`findSessionCompletedTiles` で 1 回分の答えで埋まったマスをすべて（答えの順）、`summarizeSessionStreak` で連続日数（最後の答えの値と、どれかの答えがその日の最初だったか）を求める
5. ルミは `cheer` と「今日の単語を進めました」。マスが埋まっていれば主要ボタンを「ボードに戻る」、そうでなければ今の「もう 1 回」

## 画面の状態

### 読解の結果画面

| 状態 | ルミ | マスと連続日数の区画 | 主要ボタン | 副ボタン |
| --- | --- | --- | --- | --- |
| 全問正解・マスを埋めた・その日の最初 | `celebrate`「全問正解です」 | 「マスを 1 つ進めました」「準備運動の『読解を 1 問』を終えました。ボードに戻ると、次のマスへ進みます」、「連続 5 日目」 | ボードに戻る | もう一度解く・次の問題を解く |
| 半分以上・マスを埋めない（現在地が単語のマス）・その日 2 回目 | `cheer`「よく読めました」 | 出さない | 次の問題を解く | もう一度解く（PC は「ホームへ」も） |
| 半分未満・マスを埋めた | `oops`「根拠の文を見直してみましょう」 | 「マスを 1 つ進めました」 | ボードに戻る | もう一度解く・次の問題を解く |
| ユニットの最後のマスを埋めた | 正答どおり | 「ユニットを完了しました」「準備運動のマスをすべて終えました。ボードに戻ると、お祝いが始まります」 | ボードに戻る | もう一度解く・次の問題を解く |
| マスを 2 つ埋めた（次の単語のマスの今日の分が 0 枚で続けて埋まった） | 正答どおり | 「マスを 2 つ進めました」「準備運動の『単語帳を 1 回』まで終えました。ボードに戻ると、次のマスへ進みます」 | ボードに戻る | もう一度解く・次の問題を解く |

### 単語帳のふりかえり

| 状態 | ルミ | マスと連続日数の区画 | 主要ボタン | 副ボタン |
| --- | --- | --- | --- | --- |
| マスを埋めた・その日の最初 | `cheer`「今日の単語を進めました」 | 「マスを 1 つ進めました」「準備運動の『単語帳を 1 回』を終えました…」、「連続 5 日目」 | ボードに戻る | もう 1 回・単語帳のトップへ |
| マスを埋めない | `cheer`「今日の単語を進めました」 | 出さない（その日の最初なら連続日数だけ） | もう 1 回 | 単語帳のトップへ |
| 保存中 | `cheer` | 出さない（保存が終われば出す） | もう 1 回（今のまま「保存しています…」で押せない） | 単語帳のトップへ |

## 設計方針

- **判定は api の値だけで行う**。マスが埋まったかは `rewards.path.completed_tiles` が空でないか、その日の最初かは `rewards.streak.is_first_of_day`。web で現在地やマスの条件を判定しない（R5）。結果画面を開き直しても api が同じ値を返す（README の「報酬のレスポンス」）ので、表示も変わらない
- **主要ボタンは 1 画面に 1 つ**（C1）。マスを埋めたときだけ「ボードに戻る」を主要にし、「次の問題を解く」は副ボタンに下げる。マスを埋めたのにボードに戻らないと、ジャンプの演出（ホームに戻ったときだけ出る）を見る機会が遅れるため。埋めなかったときは今の主要ボタンのまま（M1-3 の形）
- **PC の上部バーの「ホームへ」**（M1-7 で「マイページへ」から変えた控えめのボタン）は、「ボードに戻る」と行き先が同じなので、マスを埋めたときは出さない
- **ルミの反応は正答の割合で決める**（character.md）。全問正解 `celebrate`、半分以上 `cheer`、半分未満 `oops`。文は責めない言葉にする（「不正解」「WRONG」を使わない）。表情に意味があるので `alt` を付ける（M1-8 の「飾りのときは空」の例外）
- **ルミの絵は 3D のモデルから書き出した WebP**（O12。M1-14・M1-15）。結果画面のルミは 160〜200px なので WebP（`-480.webp`）になる。M1-15 より先にこの step を出すときだけ、`Lumi` のポーズ `celebrate`・`cheer`・`oops` を足して試作の SVG を `public/characters/lumi/` に置く（M1-15 が WebP に替える）
- **動きは必須**（D44）：ルミの反応は、出るときに下から小さく浮き上がって止まる（`motion-safe:animate-card-rise`、M1-2 のトークン）。連続日数の明かりの点は灯る（`motion-safe:animate-lamp-on`）。静止画だけでは完了にしない。reduced motion では最初から止まった状態で出す
- **連続日数はその日の最初の学習だけ**出す（分析の提言の「1 日 1 回は中くらい、毎回は小さく」）。2 回目以降の完了で毎回出すと、すぐに飛ばされる表示になる。明かりの点は `motion-safe:animate-lamp-on` で灯り、reduced motion では最初から灯った状態
- **ふりかえりのマスは「1 回分の答えで埋まったマスのすべて」**。1 回分（最大 10 枚）で答えが埋める単語のマスは 1 つ（10 枚目か今日の分の最後の 1 枚）だが、続けて今日の分が 0 枚の単語のマスも埋まることがある（D34）。答えの並びの順につなぎ、同じキーは 1 つにする
- **何マス進んだかは配列の長さで出す**。1 つなら「マスを 1 つ進めました」とマスの名前、2 つ以上なら「マスを N つ進めました」と最後のマスの名前。どれかがユニットを終えたら「ユニットを完了しました」を優先する（ホームのジャンプと数が食い違わないように。D34）
- **ふりかえりのボタンを、まだの単語の一覧の上に移す**。ルミ・XP・マスの区画が増えて、今の位置（一覧の下）では 375×667 のファーストビューに主要ボタンが入らない（C1）。保存に失敗したときの「もう一度送る」の帯は、ボタンの上に残す
- ルミは完了の画面だけに出し、解答中・カードをめくっている間には出さない（B8）
- 結果画面の骨組み（M1-9 の `loading.tsx`）に、ルミの場所（点数の行の高さを 120px に）と、マスの区画の箱を足す（C10）

## 対応内容

### `apps/web/src/features/result/result-reaction.ts`（新規）

```ts
import type { LearningActivityRewards } from "@repo/api-schema"

import type { LumiPose } from "@/components/ui/Lumi"

export type LumiReactionContent = {
  alt: string
  message: string
  pose: LumiPose
}

export type CompletedTile = LearningActivityRewards["path"]["completed_tiles"][number]

export type PathNoteContent = {
  detail: string
  heading: string
}

export type ResultLink = {
  href: string
  label: string
}

export type ResultActions = {
  primary: ResultLink
  secondary: ResultLink[]
  showsHomeLink: boolean
}

export const BOARD_HREF = "/"

export const NEXT_PASSAGE_HREF = "/passages/random"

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

/**
 * tiles はマスの順（api の completed_tiles の順）。空なら null
 */
export const describeCompletedTiles = (tiles: readonly CompletedTile[]): PathNoteContent | null => {
  const unitCompletedTile = tiles.find(tile => tile.is_unit_completed)
  if (unitCompletedTile) {
    return {
      detail: `${unitCompletedTile.unit_title}のマスをすべて終えました。ボードに戻ると、お祝いが始まります`,
      heading: "ユニットを完了しました",
    }
  }
  const lastTile = tiles.at(-1)
  if (!lastTile) return null
  return {
    detail: tiles.length === 1
      ? `${lastTile.unit_title}の「${lastTile.title}」を終えました。ボードに戻ると、次のマスへ進みます`
      : `${lastTile.unit_title}の「${lastTile.title}」まで終えました。ボードに戻ると、次のマスへ進みます`,
    heading: `マスを ${tiles.length} つ進めました`,
  }
}

export const describeStreakDay = (current: number): string => `連続 ${current} 日目`

export const resolveResultActions = ({
  hasCompletedTile,
  retryHref,
}: {
  hasCompletedTile: boolean
  retryHref: string
}): ResultActions =>
  hasCompletedTile
    ? {
      primary: { href: BOARD_HREF, label: "ボードに戻る" },
      secondary: [{ href: retryHref, label: "もう一度解く" }, { href: NEXT_PASSAGE_HREF, label: "次の問題を解く" }],
      showsHomeLink: false,
    }
    : {
      primary: { href: NEXT_PASSAGE_HREF, label: "次の問題を解く" },
      secondary: [{ href: retryHref, label: "もう一度解く" }],
      showsHomeLink: true,
    }
```

### `apps/web/src/features/vocabulary/session-rewards.ts`

step4 のファイルに足す。

```ts
import type { CompletedTile } from "@/features/result/result-reaction"

export type SessionStreak = {
  current: number
  isFirstOfDay: boolean
}

export const findSessionCompletedTiles = (answers: readonly SessionAnswerRewards[]): CompletedTile[] => {
  const tiles = answers.flatMap(answer => answer.rewards?.path.completed_tiles ?? [])
  return tiles.filter((tile, index) => tiles.findIndex(candidate => candidate.key === tile.key) === index)
}

export const summarizeSessionStreak = (answers: readonly SessionAnswerRewards[]): SessionStreak | null => {
  const streaks = answers.flatMap(answer => (answer.rewards ? [answer.rewards.streak] : []))
  const latest = streaks.at(-1)
  if (!latest) return null
  return { current: latest.current, isFirstOfDay: streaks.some(streak => streak.is_first_of_day) }
}
```

### `apps/web/src/components/ui/Lumi.tsx`

M1-15 がマージ済みなら変えない（3D の WebP の `celebrate`・`cheer`・`oops` と、表示の大きさで SVG と WebP を選ぶ `resolveLumiSrc(pose, size)` が入っている）。M1-15 より先にこの step を出すときだけ、次のとおり今の形（SVG）でポーズを足す（キーはアルファベット順。step5 が `sleepy` を足していれば、後からマージする方が並べ直す）。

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

`public/characters/lumi/lumi-jump.svg` が無いとき（M1-15 より先のときだけ）：

```bash
git show origin/kentakki416:docs/kentakki416/relaunch/design/prototypes/character/lumi-jump.svg > apps/web/public/characters/lumi/lumi-jump.svg
perl -pi -e 's/id="title"/id="lumi-jump-title"/; s/aria-labelledby="title"/aria-labelledby="lumi-jump-title"/' apps/web/public/characters/lumi/lumi-jump.svg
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

### `apps/web/src/components/features/learning-reward/PathProgressNote.tsx`（新規）

```tsx
import { type CompletedTile, describeCompletedTiles, describeStreakDay } from "@/features/result/result-reaction"

export function PathProgressNote({
  completedTiles,
  streakDays,
}: {
  completedTiles: readonly CompletedTile[]
  streakDays: number | null
}) {
  const tileNote = describeCompletedTiles(completedTiles)
  if (tileNote === null && streakDays === null) return null

  return (
    <div className="space-y-4">
      {tileNote && (
        <div className="flex items-start gap-3">
          <span aria-hidden className="mt-0.5 grid h-7 w-8 shrink-0 place-items-center rounded-[9px] bg-primary text-xs font-black text-on-primary shadow-[0_3px_0_var(--color-primary-deep)]">✓</span>
          <div>
            <h2 className="text-sm font-semibold text-fg">{tileNote.heading}</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">{tileNote.detail}</p>
          </div>
        </div>
      )}
      {streakDays !== null && (
        <p className="flex items-center gap-2 text-sm text-fg">
          <span aria-hidden className="size-2.5 rounded-full bg-primary shadow-glow-primary-sm motion-safe:animate-lamp-on" />
          <span className="font-display text-base font-extrabold tabular-nums">{describeStreakDay(streakDays)}</span>
          <span className="text-xs text-fg-muted">今日の学習を記録しました</span>
        </p>
      )}
    </div>
  )
}
```

### `apps/web/src/components/features/attempt/ResultScreen.tsx`

```tsx
import { LumiReaction } from "@/components/features/learning-reward/LumiReaction"
import { PathProgressNote } from "@/components/features/learning-reward/PathProgressNote"
import { resolveResultActions, resolveResultReaction } from "@/features/result/result-reaction"
```

```tsx
  const { path, streak } = result.rewards
  const reaction = resolveResultReaction({ correctCount: result.correct_count, questionCount: result.question_count })
  const actions = resolveResultActions({ hasCompletedTile: path.completed_tiles.length > 0, retryHref })
  const streakDays = streak.is_first_of_day ? streak.current : null
  const mobileSecondary = actions.secondary.at(-1)
```

上部バー（PC。M1-3・M1-7 で置き換えた 3 つのボタン）を置き換える。

```tsx
        <div className="ml-auto hidden items-center gap-2 lg:flex">
          {actions.showsHomeLink && <ButtonLink href="/" size="sm" variant="ghost">ホームへ</ButtonLink>}
          {actions.secondary.map(link => (
            <ButtonLink key={link.href} href={link.href} size="sm" variant="secondary">{link.label}</ButtonLink>
          ))}
          <ButtonLink href={actions.primary.href} size="sm">{actions.primary.label}</ButtonLink>
        </div>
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

step4 の XP の区画の直後に足す（`PathProgressNote` は何も無ければ `null` を返すので、区画の枠も出さないよう条件を外に書く）。

```tsx
          {(path.completed_tiles.length > 0 || streakDays !== null) && (
            <section aria-label="パスと連続学習日数" className="border-b border-line px-5 py-5 sm:px-6">
              <PathProgressNote completedTiles={path.completed_tiles} streakDays={streakDays} />
            </section>
          )}
```

下に固定のバー（スマホ）。

```tsx
        {mobileSecondary && <ButtonLink className="flex-1" href={mobileSecondary.href} variant="secondary">{mobileSecondary.label}</ButtonLink>}
        <ButtonLink className="flex-1" href={actions.primary.href}>{actions.primary.label}</ButtonLink>
```

### `apps/web/src/components/features/vocabulary/SessionReview.tsx`

```tsx
import { LumiReaction } from "@/components/features/learning-reward/LumiReaction"
import { PathProgressNote } from "@/components/features/learning-reward/PathProgressNote"
import { Button, ButtonLink } from "@/components/ui/Button"
import { SESSION_REACTION } from "@/features/result/result-reaction"
import { findSessionCompletedTiles, summarizeSessionStreak, summarizeSessionXp } from "@/features/vocabulary/session-rewards"
```

```tsx
  const completedTiles = isSaving ? [] : findSessionCompletedTiles(answers)
  const streak = isSaving ? null : summarizeSessionStreak(answers)
  const streakDays = streak?.isFirstOfDay ? streak.current : null
```

並びを「見出し → 覚えた / まだ → ルミ → XP（step4）→ マスと連続日数 → 保存に失敗した帯 → ボタン → まだの単語」にする。覚えた / まだの数の下に足す。

```tsx
      <LumiReaction className="mt-6" reaction={SESSION_REACTION} size={96} />
```

step4 の `XpReward` の `Panel` の中、`XpReward` の下に足す。

```tsx
        {(completedTiles.length > 0 || streakDays !== null) && (
          <div className="mt-5 border-t border-line pt-5">
            <PathProgressNote completedTiles={completedTiles} streakDays={streakDays} />
          </div>
        )}
```

ボタン（今は一番下）を、保存に失敗した帯の下・まだの単語の一覧の上に移し、マスを埋めたときは「ボードに戻る」を主要にする。

```tsx
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {completedTiles.length > 0 && <ButtonLink href="/">ボードに戻る</ButtonLink>}
        <Button
          isBusy={isSaving || isRefreshing}
          variant={completedTiles.length > 0 ? "secondary" : "primary"}
          onClick={() => startRefresh(() => router.refresh())}
        >
          {isSaving ? "保存しています…" : isRefreshing ? "読み込んでいます…" : "もう 1 回"}
        </Button>
        <ButtonLink href="/vocabulary" variant="secondary">単語帳のトップへ</ButtonLink>
      </div>
```

### `apps/web/src/app/attempts/[id]/result/loading.tsx`

M1-9 の骨組みの点数の箱を、右にルミの場所（`size-24` と 1 行）を持つ 2 列にし、step4 の XP の箱の下にマスの区画の箱を足す。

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

```tsx
        <div className="border-b border-line px-5 py-5 sm:px-6">
          <Skeleton className="h-12 w-full" />
        </div>
```

## 動作確認

### テスト

#### `apps/web/test/features/result/result-reaction.test.ts`（新規）

```ts
import {
  describeCompletedTiles,
  describeStreakDay,
  resolveResultActions,
  resolveResultReaction,
} from "@/features/result/result-reaction"

const TILE = { is_unit_completed: false, key: "warmup.reading-1", title: "読解を 1 問", unit_title: "準備運動" }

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

describe("describeCompletedTiles", () => {
  describe("正常系", () => {
    it("ユニットの途中のマス 1 つはマスの名前を出す", () => {
      expect(describeCompletedTiles([TILE])).toEqual({
        detail: "準備運動の「読解を 1 問」を終えました。ボードに戻ると、次のマスへ進みます",
        heading: "マスを 1 つ進めました",
      })
    })

    it("2 つ進んだら数と最後のマスの名前を出す（今日の分が 0 枚の単語のマスを続けて埋めたとき）", () => {
      expect(describeCompletedTiles([TILE, { ...TILE, key: "warmup.vocabulary-1", title: "単語帳を 1 回" }])).toEqual({
        detail: "準備運動の「単語帳を 1 回」まで終えました。ボードに戻ると、次のマスへ進みます",
        heading: "マスを 2 つ進めました",
      })
    })

    it("どれかがユニットを終えたらユニットの完了", () => {
      expect(describeCompletedTiles([{ ...TILE, is_unit_completed: true, key: "warmup.reading-3", title: "仕上げの 1 問" }])?.heading).toBe("ユニットを完了しました")
    })
  })

  describe("異常系", () => {
    it("埋まったマスが無ければ null", () => {
      expect(describeCompletedTiles([])).toBeNull()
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

describe("resolveResultActions", () => {
  describe("正常系", () => {
    it("マスを埋めたときは主要ボタンがボードに戻る", () => {
      expect(resolveResultActions({ hasCompletedTile: true, retryHref: "/passages/7" })).toEqual({
        primary: { href: "/", label: "ボードに戻る" },
        secondary: [{ href: "/passages/7", label: "もう一度解く" }, { href: "/passages/random", label: "次の問題を解く" }],
        showsHomeLink: false,
      })
    })

    it("マスを埋めなかったときは今の主要ボタン（次の問題を解く）", () => {
      expect(resolveResultActions({ hasCompletedTile: false, retryHref: "/passages/7" })).toEqual({
        primary: { href: "/passages/random", label: "次の問題を解く" },
        secondary: [{ href: "/passages/7", label: "もう一度解く" }],
        showsHomeLink: true,
      })
    })
  })
})
```

#### `apps/web/test/features/vocabulary/session-rewards.test.ts`（足す）

step4 の `buildRewards` を、`path` と `streak` も受けるように直してから足す。

```ts
const buildAnswer = ({
  completedTiles = [],
  isFirstOfDay = false,
  streak = 3,
}: {
  completedTiles?: LearningActivityRewards["path"]["completed_tiles"]
  isFirstOfDay?: boolean
  streak?: number
}) => ({
  rewards: {
    path: { completed_tiles: completedTiles },
    streak: { current: streak, is_first_of_day: isFirstOfDay },
    xp: { breakdown: [{ amount: 1, count: 1, kind: "vocabulary_review" as const }], earned: 1 },
  },
})

const VOCABULARY_TILE = { is_unit_completed: false, key: "warmup.vocabulary-1", title: "単語帳を 1 回", unit_title: "準備運動" }

describe("findSessionCompletedTiles", () => {
  describe("正常系", () => {
    it("1 回分の答えで埋まったマスを答えの順につなぐ", () => {
      const nextTile = { ...VOCABULARY_TILE, key: "warmup.vocabulary-2", title: "単語帳を 1 回" }
      expect(findSessionCompletedTiles([buildAnswer({}), buildAnswer({ completedTiles: [VOCABULARY_TILE, nextTile] }), buildAnswer({})])).toEqual([VOCABULARY_TILE, nextTile])
    })

    it("同じマスが 2 つの答えに出たら 1 つにする（同じ client_review_id の再送は同じ報酬を返す）", () => {
      expect(findSessionCompletedTiles([buildAnswer({ completedTiles: [VOCABULARY_TILE] }), buildAnswer({ completedTiles: [VOCABULARY_TILE] })])).toEqual([VOCABULARY_TILE])
    })
  })

  describe("異常系", () => {
    it("埋まったマスが無い・保存できていない答えだけなら空", () => {
      expect(findSessionCompletedTiles([buildAnswer({}), { rewards: null }])).toEqual([])
      expect(findSessionCompletedTiles([])).toEqual([])
    })
  })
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

- `verify-web-page` skill で結果画面（マスを埋めた・埋めなかった）とふりかえりを開き、`/sign-in` に飛ばされていない・コンソールの error が 0 件・主要ボタンが 1 つであること（D1）

before / after を `docs/screenshots/web-result-path-progress/{before,after}-{番号}-{状態}-{1280,375}.png` に撮る。

画面録画（品質ゲートの D4・D44）：**本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で**、01（全問正解・その日の最初）と 05（ふりかえり）を、通常と reduced motion（OS の「視差効果を減らす」）の両方、375px と 1280px で録画し（mp4 / webm / GIF）、`docs/screenshots/web-result-path-progress/` に置く。ルミ（3D の絵）が浮き上がって出るところと、連続日数の明かりの点が灯るところ、「ボードに戻る」を押してホームのジャンプ（step6 がマージ済みなら）が始まるところまでを 1 本に入れる。**相互レビューのエンジニアとディレクタも、自分でアプリを起動して録画して確かめる**（作者の録画を見るだけでは不可）。

| 番号 | 状態 | 作り方 |
| --- | --- | --- |
| 01 | 結果・マスを埋めた・全問正解・その日の最初 | alice（下の「準備」）。現在地 `warmup.reading-1` で全問正解で提出 |
| 02 | 結果・マスを埋めなかった・半分以上・その日 2 回目 | 01 の直後に別の問題を 2/4 で提出（現在地は単語のマス） |
| 03 | 結果・マスを埋めた・半分未満 | 現在地が読解のマスのときに 1/4 で提出 |
| 04 | 結果・ユニットの完了 | 準備運動の 4 マスを入れて（下の SQL）提出 |
| 05 | ふりかえり・マスを埋めた・その日の最初 | 現在地 `warmup.vocabulary-1` で 1 回分を答える |
| 06 | ふりかえり・マスを埋めなかった | 現在地が読解のマスのときに 1 回分を答える |

### D3 のシナリオ

準備：alice のパスと今日の記録を空にする（戻し方は下）。

```sql
DELETE FROM learning_path_completions WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local');
UPDATE reading_attempts SET study_date = study_date - 1 WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local') AND study_date = CURRENT_DATE RETURNING id;
UPDATE vocabulary_reviews SET study_date = study_date - 1 WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local') AND study_date = CURRENT_DATE RETURNING id;
```

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（マスを満たした完了・読解） | alice。準備のあと（現在地 `warmup.reading-1`） | 問題を全問正解で提出 | ルミ `celebrate`「全問正解です」、「マスを 1 つ進めました」「準備運動の『読解を 1 問』を終えました…」、「連続 N 日目」。主要ボタンは「ボードに戻る」だけ（PC の「ホームへ」は出ない）。押すと `/` |
| 正常（満たさない完了・読解） | 上の直後（現在地 `warmup.vocabulary-1`） | 別の問題を 2/4 で提出 | ルミ `cheer`「よく読めました」、マスと連続日数の区画は出ない。主要ボタンは「次の問題を解く」 |
| 正常（マスを満たした完了・単語帳） | 上の直後（現在地 `warmup.vocabulary-1`） | 単語帳の 1 回分を最後まで答える（10 枚、または今日の分を全部） | ルミ `cheer`、「マスを 1 つ進めました」「準備運動の『単語帳を 1 回』を終えました…」。主要ボタンは「ボードに戻る」、「もう 1 回」は副ボタン |
| 正常（満たさない完了・単語帳） | 現在地が読解のマス | 単語帳の 1 回分 | マスの行は出ない。主要ボタンは「もう 1 回」 |
| 境界（ユニットの最後） | alice。準備のあと、下の SQL で 4 マスを入れる | 問題を提出 | 「ユニットを完了しました」、XP の内訳に「ユニットを完了 +20」 |
| 境界（その日 2 回目） | 正常の 1 つめの後 | もう 1 問提出 | 「連続 N 日目」が出ない |
| 境界（開き直し） | 正常の 1 つめの結果画面 | 再読み込み | 同じ表示（マスの行・連続日数・主要ボタン）。api が同じ報酬を返す |
| 境界（ファーストビュー） | 05 の状態、まだの単語が 10 個 | 375×667 で開く | 「ボードに戻る」がスクロールせずに見える（C1） |
| エラー（保存の失敗） | 現在地 `warmup.vocabulary-1`。開発ツールで最後のカードの Server Action を止める | ふりかえり | 「保存できなかったカードが 1 枚あります」の帯。マスの行は出ない。「もう一度送る」で保存できると、マスの行と「ボードに戻る」が出る |
| 境界（reduced motion） | 01 の状態 | OS の「視差効果を減らす」をオン | ルミは浮き上がらずに出て、明かりの点が最初から灯った状態（動かない）。画面録画 |

ユニットの最後を現在地にする SQL：

```sql
INSERT INTO learning_path_completions (user_id, tile_key, tile_kind, completed_at, celebrated_at)
SELECT id, tile_key, tile_kind, now() - interval '1 hour', now() - interval '1 hour'
FROM users, (VALUES ('warmup.reading-1', 'reading'), ('warmup.vocabulary-1', 'vocabulary'), ('warmup.reading-2', 'reading'), ('warmup.vocabulary-2', 'vocabulary')) AS tiles(tile_key, tile_kind)
WHERE email = 'alice@dev.local';
```

データの戻し方：`learning_path_completions` テーブルの alice の行を `DELETE`。準備で昨日に動かした行は、控えた `id` に `SET study_date = study_date + 1` で戻す。

参考のサービスとの比較（C-2 の「結果・完了」）：

| 観点 | 参考 | この step での判定の目安 |
| --- | --- | --- |
| ★ 得たもの（スコア・XP・時間）が最初に分かる | Duolingo のレッスンの完了、TryHackMe のルームの完了 | 点数・XP（step4）の後に、パスで進んだことと連続日数が続く |
| ★ 次の行動が 1 つ（主要ボタン）に決まっている | 同上（Duolingo は「続ける」の 1 つ） | マスを埋めたら「ボードに戻る」、埋めなければ今の主要ボタン。どちらも主要ボタンは 1 つ |
| 解説・間違いに戻れる | HTB Academy の答え合わせ | 設問ごとの解説は今のまま（ボタンを変えても解説の区画は変えない） |
| キャラクターの反応が結果に合っている | Duolingo の完了の画面のキャラクター | 全問正解・半分以上・半分未満でポーズと文が変わる（スクリーンショット 01〜03） |

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 現在地のマスを満たした完了と満たさない完了の両方で、表示と主要ボタンが仕様どおり（読解・単語帳の両方） | D3 の「正常」4 つとスクリーンショット 01・02・05・06 |
| ★ 主要ボタンが 1 つで、375×667 と 1280×800 のファーストビューに入る（C1） | スクリーンショットと D3 の「境界（ファーストビュー）」 |
| ふりかえりの「覚えた」と「まだ」の数を 2 つの別の塊（数とラベルの組）にし、分数（「6 / 4」）に読めない形にする。中黒（・）で並べない（B5。D62） | ふりかえりのスクリーンショット（375px・1280px）と読み上げの文 |
| ★ ルミの反応が正答に合い、代替テキストがある。責める文言が無い（B5） | スクリーンショット 01〜03、`result-reaction.test.ts` |
| ★ 「連続 N 日目」がその日の最初の学習だけに出る | D3 の「境界（その日 2 回目）」 |
| ★ ルミ・XP を解答中・カードをめくっている間に出していない（B8） | 解答画面と 1 回分の途中のスクリーンショット |
| ★ 表示の計算の純関数の全部の分岐にテストがある（E6） | `result-reaction.test.ts`・`session-rewards.test.ts` |
| ★ 読み込み後にレイアウトがずれない（C10） | 結果画面の Lighthouse の CLS 0.1 以下 |
| **ルミの出方と明かりの点の灯り方は必須の動きで、静止画だけでは完了にしない**（D44）。**本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で、通常と reduced motion の両方・375px と 1280px の画面録画を PR に載せる**（D4）。相互レビューのエンジニアとディレクタも自分で起動して録画して確かめた | 画面録画と、PR 本文の「相互レビューの記録」・ディレクタの判定 |

## 次の step での利用

- **step6（M2-6 ジャンプ）**: 「ボードに戻る」で `/` を開くと、`GET /api/path` の演出待ちにこのマスが入っていてジャンプが出る（この step は何も渡さない。演出待ちはサーバーが覚える）
- **step10（M2-10 救済と節目）**: `PathProgressNote` の連続日数の行に、救済が効いた日・救済が増えたことの 1 行を足す。`summarizeSessionStreak` に救済と節目の値を足す。結果とふりかえりに節目のお祝いを重ねる
- **ポーズの素材**: 3D のモデルから M1-14 で書き出す。M1-15 で `Lumi` が WebP に替わると、この step の画面も 3D の絵になる（この step のコードは変わらない）
- **M3-5（文法の節の完了）**: 節の完了の画面で `LumiReaction`・`PathProgressNote`・`resolveResultReaction` を使い回す（character.md の「節・章末テストの完了：正答率で `cheer` / `oops`」）
