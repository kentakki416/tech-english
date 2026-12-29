# step9: 取った節目と進捗の画面のバッジの棚（domain・api・web。M10-9）

連続学習日数の節目（`STREAK_MILESTONES`）ごとに、取ったか・あと何日かを `domain/core` の関数で決め、`GET /api/user/stats` の `streak` に足す。web は進捗の画面の連続学習日数の下に 4 つのバッジの棚を出す。テーブルは変えない。仕様は [README の取った節目](../README.md#取った節目バッジの棚)。

## 目次

- [対象 API・画面・ファイル](#対象-api画面ファイル)
- [リクエスト / レスポンス](#リクエスト--レスポンス)
- [依存](#依存)
- [処理の流れ](#処理の流れ)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
- [完了条件](#完了条件)

## 対象 API・画面・ファイル

| メソッド / パス・画面 | 変わること |
| --- | --- |
| `GET /api/user/stats`（と同じスキーマの `GET /api/admin/user/:id` の `stats`） | `streak.milestones` を足す |
| 進捗の画面（`/progress`） | 連続学習日数のパネルの下に、節目のバッジの棚 |

| ファイル | 内容 |
| --- | --- |
| `domain/core/src/types/streak-rescue.ts` | `StreakMilestoneStatus`（`days`・`isAchieved`・`remainingDays`） |
| `domain/core/src/rules/streak-rescue.ts` | `listStreakMilestoneStatuses` |
| `domain/api-schema/src/api-schema/learning-record.ts` | stats の `streak.milestones` |
| `apps/api/src/service/learning-record-service.ts`・`controller/user/learning-record-mapper.ts` | stats の `streak.milestones` |
| `apps/api/src/controller/README.md` | stats の行に取った節目 |
| `apps/web/src/features/streak/streak-rewards.ts` | 棚の 1 つの見出しと読み上げの文（`describeMilestoneShelfItem`） |
| `apps/web/src/components/features/streak/MilestoneBadge.tsx` | まだ取っていない形（窪みに薄い数）を `isAchieved` で出し分ける |
| `apps/web/src/components/features/streak/MilestoneBadgeShelf.tsx` | 棚（新規。Server Component） |
| `apps/web/src/app/(with-nav)/progress/(overview)/page.tsx`・`loading.tsx` | 棚を置く。骨組みに棚の形を足す |

## リクエスト / レスポンス

### `GET /api/user/stats` の `streak`

```ts
streak: z.object({
  current: z.number().int(),
  longest: z.number().int(),
  milestones: z
    .array(
      z.object({
        days: z.number().int(),
        is_achieved: z.boolean(),
        remaining_days: z.number().int(),
      }),
    )
    .default([]),
  /* recent_days・rescue_* は今のまま */
}),
```

`milestones` は `STREAK_MILESTONES` の順（7・30・100・365）。`is_achieved` は最長の連続日数が `days` 以上か、`remaining_days` は取っていなければ `days − current`、取っていれば 0。api はいつも 4 つ返す。web・mobile を api より先に出しても読めるように、項目の無い返事は空の配列として読む（画面は空なら棚を出さない）。例（最長 12 日・今 2 日）：

```json
{
  "streak": {
    "current": 2,
    "longest": 12,
    "milestones": [
      { "days": 7, "is_achieved": true, "remaining_days": 0 },
      { "days": 30, "is_achieved": false, "remaining_days": 28 },
      { "days": 100, "is_achieved": false, "remaining_days": 98 },
      { "days": 365, "is_achieved": false, "remaining_days": 363 }
    ]
  }
}
```

## 依存

M10-7（#414。`MilestoneBadge`）・M10-10（#403。この設計書）。どちらもマージ済み。

## 処理の流れ

### api

今の `calculateStreakWithRescues` が返す `current`・`longest` を `listStreakMilestoneStatuses` に渡して `streak.milestones` を作る。読む記録は増やさない。

### web

1. 進捗の画面が stats を読む（今までどおり）
2. 右のパネルの `StreakPanel` の後に `MilestoneBadgeShelf` を置き、`streak.milestones` を渡す。空なら何も出さない
3. 棚は 4 つを横に並べ、1 枚の棚板（`shadow-slab` の板）に載せる。取ったものは `MilestoneBadge`（静止のコイン）と「達成」、まだのものは `MilestoneBadge` の `isAchieved={false}`（地より暗い窪みに薄い数）と「あと N 日」
4. 1 つずつ「連続 7 日のバッジ、達成」「連続 30 日のバッジ、あと 28 日」と読み上げる（コインの絵は `aria-hidden`）

## 対応内容

### domain

| 関数 | 返すもの |
| --- | --- |
| `listStreakMilestoneStatuses({ current, longest })` | `STREAK_MILESTONES` の順に `{ days, isAchieved, remainingDays }`。`isAchieved` は `longest >= days`、`remainingDays` は取っていれば 0、取っていなければ `days - current` |

`current`・`longest` は `StreakSummary` から `Pick` で受ける。

### web

- 棚の見出しは「節目のバッジ」（パネルのほかの見出しと同じ `text-sm text-fg-muted`）
- 棚は止まった形だけ。animation を付けない（回る演出は完了の区画の `MilestoneBadgeReveal` だけ）。クライアントの JS を足さない（`"use client"` を付けない）
- 色・影は今のトークン（`primary`・`canvas`・`line`・`fg-faint`・`shadow-slab`）だけ
- 表示の文（「達成」「あと N 日」・読み上げ）は `describeMilestoneShelfItem` で作り、コンポーネントに書かない

## 動作確認

### テスト

| ファイル | 確かめること |
| --- | --- |
| `domain/core/test/rules/streak-rescue.test.ts` | 最長 6・7・29・30 日の境目で取ったかが替わる。0 日は 4 つとも「あと 節目の日数」。最長 12・今 2 なら 7 日は取ったまま、30 日はあと 28。365 日以上は 4 つとも取って残り 0 |
| `apps/api/test/service/learning-record-service/getUserStats.test.ts` | `streak.milestones` が最長と今の連続日数から決まる（救済でつないだ日を数えない） |
| `apps/api/test/controller/user/stats.test.ts` | `streak.milestones` がスキーマどおり 4 つ |
| `apps/web/test/features/streak/streak-rewards.test.ts` | `describeMilestoneShelfItem` の文（達成・あと N 日・読み上げ） |
| `apps/web/test/components/features/streak/MilestoneBadgeShelf.test.tsx` | 4 つが一覧で読み上げられ、空の配列なら何も出さない |

### D3・D4

自分の DB で api と web を起動し、bob（0 日）と alice（取った節目あり。足りなければ自分の DB に学んだ日を足す）の `/progress` を 375px・1280px で撮る。動きを減らす設定で animation が 0 件。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| ★ domain のテスト（6・7・29・30 日の境目） | `streak-rescue.test.ts` |
| ★ API は項目を足すだけ。web・mobile・admin の型チェックが通る | `pnpm typecheck` |
| ★ bob（0 日）と alice（取った節目あり）の進捗の 375px・1280px | `docs/screenshots/` の before / after |
| ★ M10 の共通の完了条件の 2・5・6（1 は進捗が 4 画面に入らないので対象外） | 動きを減らす設定の animation の数・375px のはみ出し・before / after |
| ★ API の一覧を直した | `apps/api/src/controller/README.md` の差分 |
