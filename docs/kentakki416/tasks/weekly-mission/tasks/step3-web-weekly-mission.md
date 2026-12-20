# step3: ホームと完了の画面に週のミッションを出す（web）

ホームの「今日の記録」に今週のミッション（課題の行と札）を出し、完了の画面にその活動で達成したときの 1 行を足す。救済のしくみの文に、ミッションでも増えることを足す。仕様は [README の画面](../README.md#画面)。api は step2 で揃っているので web だけを変える。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
- [依存](#依存)
- [見た目](#見た目)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
- [完了条件](#完了条件)

## 対象画面・ファイル

| 画面 | 変わること |
| --- | --- |
| ホーム（`/`）の今日の記録 | 「今週の予定」の行の下に「今週のミッション」の見出しと札、課題の行。1024px 未満は開閉の中 |
| 読解の結果・節の完了・章末テストの結果・単語帳の 1 回分の終わり（`CompletionHero`） | 連続日数の下の行に達成の 1 行 |
| ホームの救済の説明（`RescueExplanation`） | 増え方の文 |

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/features/weekly-mission/weekly-mission.ts`（新規） | 型と、課題の文・札の文・届いた数を作る関数 |
| `apps/web/src/components/features/home/WeeklyMissionRows.tsx`（新規） | 今日の記録の `dl` に入れる見出しの行と課題の行 |
| `apps/web/src/components/features/home/TodayPanel.tsx` | `weeklyMission` を受け、`TodayDetailRows` の「今週の予定」の後に置く。開閉の見出しの文 |
| `apps/web/src/app/(with-nav)/(home)/page.tsx` | `weeklyMission={userStats.weekly_mission}` を渡す |
| `apps/web/src/features/streak/streak-rewards.ts` | `StreakRewardSummary` に `weeklyMission`、`summarizeStreakRewards` が報酬ごと受ける、`describeStreakRewardLines` に達成の行 |
| `ResultScreen.tsx`・`GrammarTestResult.tsx`・`SectionCompletePanel.tsx`・`features/vocabulary/session-rewards.ts` | `summarizeStreakRewards` に報酬（`streak` と `weekly_mission`）を渡す |
| `apps/web/src/features/streak/streak-rescue.ts` | `describeRescueRule` の文 |

## 依存

- step2（stats の `weekly_mission`、報酬の `weekly_mission`）。`cd domain/api-schema && pnpm build` してから型を使う

## 見た目

- 部品は今の `ProgressBar`（sm）・今日の記録の行のクラス（`ROW_CLASS`）・救済の菱形（`RescuePips` と同じ `bg-select` の菱形）を使い回す。新しい色・値は足さない
- 見出しの行：左に「今週のミッション」（`text-fg-muted`。ほかの行の名前と同じ）、右に札（`rounded-full bg-select-wash px-2 text-xs text-select` に菱形 1 つ。screens.md の「藤色の小さな札」）
- 課題の行：1 行目に届いた印と課題の文、2 行目に棒（sm）と「1 / 2」（`tabular-nums`）。届いた行は印を ✓（`text-primary`）にし、文を `text-fg` にする。まだの行は印の場所を空けて文を `text-fg-muted` にする
- 文と札：

| 状態 | 札 |
| --- | --- |
| 未達成で、救済が上限未満 | 達成で救済 +1 |
| 未達成で、救済が上限（`rescues_available >= rescues_max`） | 救済は 2 つまで |
| 達成して救済が増えた | 救済 +1 を受け取りました |
| 達成して増えなかった | 達成しました |

| 種類 | 課題の文 |
| --- | --- |
| `reading` | 読解を {target} 問解く |
| `vocabulary` | 単語カードに {target} 枚答える |
| `grammar` | 文法の節かテストを {target} つ終える |

- 読み上げ：棒の `label` は課題の文、届いた行は文の後ろに「（達成）」を `sr-only` で足す
- 開閉の見出し：予定もミッションもあれば「今週の予定・ミッション・単語の復習」
- 比べた画面：課題を 1 行ずつ棒と数で並べる見た目は Duolingo のデイリークエストのカード、週の区切りと救済のご褒美は TryHackMe の週のミッションに寄せた（README の画面）。PR の本文にもこの 1 行を書く

## 対応内容

### `apps/web/src/features/weekly-mission/weekly-mission.ts`（新規）

```ts
import type { GetUserStatsResponse } from "@repo/api-schema"

export type WeeklyMission = NonNullable<GetUserStatsResponse["weekly_mission"]>

export type WeeklyMissionItem = WeeklyMission["missions"][number]

const MISSION_TEXT_BUILDERS: Record<WeeklyMissionItem["kind"], (target: number) => string> = {
  grammar: target => `文法の節かテストを ${target} つ終える`,
  reading: target => `読解を ${target} 問解く`,
  vocabulary: target => `単語カードに ${target} 枚答える`,
}

export const describeWeeklyMissionItem = (item: WeeklyMissionItem): string =>
  MISSION_TEXT_BUILDERS[item.kind](item.target)

export const isWeeklyMissionItemReached = (item: WeeklyMissionItem): boolean => item.progress >= item.target

export const describeWeeklyMissionReward = ({
  mission,
  rescuesAvailable,
  rescuesMax,
}: {
  mission: WeeklyMission
  rescuesAvailable: number
  rescuesMax: number
}): string => {
  if (mission.is_completed) return mission.rescue_earned ? "救済 +1 を受け取りました" : "達成しました"
  return rescuesAvailable >= rescuesMax ? `救済は ${rescuesMax} つまで` : "達成で救済 +1"
}
```

### `apps/web/src/components/features/home/WeeklyMissionRows.tsx`（新規）

```tsx
export function WeeklyMissionRows({ mission, rescues }: { mission: WeeklyMission, rescues: StreakRescueCount }) {
  return (
    <div className={ROW_CLASS}>
      <dt className="text-fg-muted">今週のミッション</dt>
      <dd className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-select-wash px-2 py-0.5 text-xs text-select">
        <span aria-hidden className="size-1.5 shrink-0 rotate-45 rounded-[1px] bg-select" />
        {describeWeeklyMissionReward({ mission, rescuesAvailable: rescues.available, rescuesMax: rescues.max })}
      </dd>
      <dd className="basis-full">
        <ul className="flex flex-col gap-2 pb-1">
          {mission.missions.map(item => (
            <WeeklyMissionItemRow key={item.kind} item={item} />
          ))}
        </ul>
      </dd>
    </div>
  )
}
```

`ROW_CLASS` は `TodayPanel.tsx` から同じ値を使う（ファイルに分けるなら `today-panel-row-class-name.ts` に移して両方から import する。同じクラスを 2 か所に書かない）。`WeeklyMissionItemRow` は「見た目」の 2 行（印と文、棒と数）を描く。

### `apps/web/src/components/features/home/TodayPanel.tsx`

- props に `weeklyMission: WeeklyMission | null`（ある値の説明：予定も今週の課題も無ければ null）
- `TodayDetailRows` の「今週の予定」の行の後に `{weeklyMission && <WeeklyMissionRows mission={weeklyMission} rescues={rescues} />}`
- 開閉の見出しの文と、開閉を出す条件に `weeklyMission !== null` を足す

### `apps/web/src/features/streak/streak-rewards.ts`

```ts
type ActivityRewards = Pick<LearningActivityRewards, "streak" | "weekly_mission">

export type StreakRewardSummary = {
  current: number
  earnedRescue: boolean
  isFirstOfDay: boolean
  milestone: number | null
  rescuedDates: string[]
  weeklyMission: { rescueEarned: boolean } | null
}
```

`summarizeStreakRewards(rewardsList: readonly ActivityRewards[])` にし、今の `streak` のまとめ方は変えずに、`weeklyMission` は値のある最初の報酬の `{ rescueEarned: weekly_mission.rescue_earned }`（無ければ null）にする。`describeStreakRewardLines` の最後に足す：

```ts
...(summary.weeklyMission === null
  ? []
  : [summary.weeklyMission.rescueEarned ? "今週のミッションを達成しました。救済が 1 つ増えました" : "今週のミッションを達成しました"]),
```

呼び出しの 4 か所は `[result.rewards]`・`[rewards]`・`answers.flatMap(answer => (answer.rewards ? [answer.rewards] : []))` を渡す。

### `apps/web/src/features/streak/streak-rescue.ts`

```ts
export const describeRescueRule = ({ earnIntervalDays, max }: StreakRescueRule): string =>
  `救済は、学習しなかった日を自動でお休みにして、連続日数を切らさないしくみです。連続 ${earnIntervalDays} 日ごとと、週のミッションを達成した週に 1 つ増え、${max} つまで持てます`
```

## 動作確認

### テスト

| ファイル | 確かめること |
| --- | --- |
| `apps/web/test/features/weekly-mission/weekly-mission.test.ts`（新規） | 3 種類の課題の文、札の 4 つの状態 |
| `apps/web/test/components/features/home/WeeklyMissionRows.test.tsx`（新規） | 文法の無い週は 2 行、届いた行に「（達成）」、棒の名前が課題の文 |
| `apps/web/test/components/features/home/TodayPanel.test.tsx` | `weeklyMission` が null なら出さない、開閉の見出しの文 |
| `apps/web/test/features/streak/streak-rewards.test.ts` | 達成の行の 2 つの文、`weekly_mission` が null なら行が無い、単語帳の 1 回分のどれか 1 つの答えで達成したらまとめに出る、今の行のテストが変わらない |
| `apps/web/test/features/streak/streak-rescue.test.ts` | `describeRescueRule` の文 |

### 品質ゲート（作者の分担）

- D3：alice（予定あり・今週の途中）と bob（初めての人）でホームと完了の画面を通す。予定の無い人には出ない
- 動きは足さない（D4 の録画は要らない）。375px と 1280px で、未達成・達成（救済が増えた）・救済 2 つで未達成のスクリーンショットを `docs/screenshots/weekly-mission/` に置く
- E7/E8：押せる所を足さないので、読み上げ（棒の名前・達成）とコントラスト（`text-select` on `bg-select-wash`、`text-fg-muted`）を確かめる
- H：bob と alice で「今週なにをやればよいかが分かるか」「達成したことに気づくか」を書く

確認用のデータは自分の DB で作る（`weekly_missions` テーブルの今週の行の target を小さくすると、少ない活動で達成を見られる）。

### コマンド

```bash
pnpm --filter web lint:fix && pnpm --filter web typecheck
```

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| ★ 予定のある人のホームに今週のミッションが出て、活動のたびに進む | D3・スクリーンショット |
| ★ 達成させた活動の完了の画面にだけ達成の 1 行が出る | D3・`streak-rewards.test.ts` |
| ★ 375px で横にはみ出さず、1024px 未満は開閉の中に入る | スクリーンショット |
| ★ 救済のしくみの文がミッションでも増えることを言う | `streak-rescue.test.ts` |
