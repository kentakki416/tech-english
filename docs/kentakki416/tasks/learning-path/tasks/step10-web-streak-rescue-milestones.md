# step10: 救済と節目の表示（M2-10）

> **着手の前の注（M2-10 の担当 M6、2026-12-06）**：下の本文は M2-7（完了の区画）・M2-9（#230）より前に書いたもの。今の main に合わせ、次のように読み替えて実装する（本文の書き直しはしない）。M2-9 の api の項目の名前（`rescues_available`・`rescues_max`・`recent_days[].is_rescued`・`rewards.streak` の `earned_rescue`・`milestone`・`rescued_dates`）は本文のまま。
>
> 1. **連続日数の行は `PathProgressNote` ではなく `CompletionHero`（M2-7 の完了の区画の `StreakNote`）にある**（`PathProgressNote` はマスだけ）。救済が効いた・節目・増えたの 1 行は `StreakNote` の下に足し、`CompletionHero` の `streakDays: number | null` を `streak: StreakRewardSummary | null` に替える。`PathProgressNote` は変えない
> 2. **完了の区画は 4 つの画面で使う**（読解の結果・単語帳のふりかえり・文法の節の完了・章末テストの結果）。1 行とお祝いは 4 つとも出す（D108 (4)：文法は節の完了・章末テストの報酬に救済・節目が出る）
> 3. **節目のお祝いの「1 回だけ」に localStorage を使わない**。M2-7 の区画は連続日数の行を提出・答えの直後にしか出さない（読解は `useIsFirstViewAfterSubmit`、ほかは答えた直後の client の状態）ので、お祝いも同じ条件に乗せれば開き直しで 2 回目は出ない。`buildMilestoneCelebrationKey`・鍵 `tech-english:streak-milestone`・ふりかえりへの `today` の受け渡しは作らない。D3 の「境界（開き直し）」は「お祝いも 1 行も出ない」になる（M2-7 で連続日数の行も開き直しでは出さないため）
> 4. **お祝いは完了の区画の出る順（1.5 秒）が終わってから重ねる**（押して飛ばしたときはその後から）。本文の比較の表の「どちらも点数と XP の後」のため。重ねる要素は `document.body` に portal で出す（祖先の transform の動きに `fixed` が閉じ込められないように）
> 5. `TodayPanel` に `primaryAction` は無い（`rescues` は `hasStudiedToday` の次）。`StreakIndicator` の数字は Rubik にしない（main のまま）。0 日・0 XP は数字を `fg-muted`、1 以上で `fg`／`select`（D100 (2)。`XpIndicator` も直す）
> 6. **640〜1023px のアイコンだけのサイドバー（幅 72px）では、救済の印を日数の下に置く**（横に並べると入らない）。`NavStatusPlaceholder` の大きさも合わせる
> 7. ホームの知らせの下の位置は、下のタブの高さ `--nav-bar-h` から決める（本文の `5.5rem` の代わり）
> 8. **知らせる範囲は stats の `rescues_max` の日数**（本文の定数 `RESCUE_NOTICE_LOOKBACK_DAYS = 2` の代わり。救済の上限を web で持たない）。`findRecentRescuedDates` は stats の `streak` を受ける
> 9. **今日まだ学んでいない日の知らせは「今日学ぶと、連続日数がつながります」と言う**（「昨日は救済でお休みにします。今日学ぶと、連続日数がつながります。救済は残り N つです」）。`is_rescued` には今日学べば使う見込みの日も入り、今日学ばないと翌日に戻るので、「つなぎました」と言い切らない。今日学んだ後は本文の文のまま
> 10. **完了の区画で救済の 1 行を出したら、その救済の日を知らせ済みにする**（鍵 `tech-english:streak-rescue-notice`）。結果で 1 行を見た後にホームで同じ救済の日を知らせ直さないため。お祝いを閉じたことは完了の区画の側で覚える（単語帳の送り直しで報酬のまとめがいったん消えても、もう一度出さない）

連続日数の救済（step9 の api）と、連続日数の節目のお祝いを web に出す。ナビ・ホームの今日のパネル・進捗の連続学習日数に救済の残りを出し、救済が効いた後にホームを開いたら 1 回だけ知らせる。結果画面と単語帳のふりかえりには、救済が効いた・増えたことを 1 行で出し、連続 7・30・100・365 日に達した日は画面にお祝い（`proud` の動く SVG と光の粒）を重ねる。**節目のお祝いのアニメーションは必須の機能で、静止画だけでは完了にしない**（D44）。確かめ方は、本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で、通常と reduced motion の両方・375px と 1280px の画面録画を撮って PR に載せる（品質ゲートの D4）。相互レビューのエンジニアとディレクタも自分で起動して録画する。仕様は [README の「連続日数の救済」](../README.md#連続日数の救済) と [「連続日数の節目」](../README.md#連続日数の節目)。

ロードマップに無い step で、README の未決 3 の推奨（M2-9・M2-10 として足す）が通ったら着手する。値はどれも api が返したものを描き、救済が効くか・増えるか・節目かを web で判定しない（R5）。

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
| ナビのあるページ全部 | `NavStatus` → `StreakIndicator` | 連続学習日数の横に救済の残り（藤色の印） |
| `/` | `(home)/page.tsx` → `TodayPanel`・`StreakRescueNotice` | 今日のパネルの連続学習日数の行に救済の残り。救済が効いた後に 1 回だけ知らせ |
| `/progress` | `StreakPanel` | 直近 14 日のマスで救済の日を藤色の枠に。救済の残り |
| `/attempts/[id]/result` | `ResultScreen` → `PathProgressNote`・`StreakMilestoneCelebration` | 救済が効いた・増えた・節目の 1 行。節目の日はお祝いを重ねる |
| `/vocabulary/session`（ふりかえり） | `SessionReview` → 同上 | 同上 |

### 呼び出す API

新しい呼び出しは無い。step9 で項目が足される。

| メソッド / パス | 使う値 | 経路 |
| --- | --- | --- |
| `GET /api/user/stats` | `streak.rescues_available`・`streak.rescues_max`・`streak.recent_days[].is_rescued` | Server Component（`getUserStats`。`cache`） |
| `GET /api/attempt/:id` | `rewards.streak`（`earned_rescue`・`milestone`・`rescued_dates`）、`study_date` | Server Component（`attemptApi.getDetail`） |
| `POST /api/vocabulary/review` | 1 枚ごとの `rewards.streak` | Server Action（`reviewVocabularyCardAction`） |
| `GET /api/vocabulary/session` | `today`（節目のお祝いを 1 回だけにする鍵） | Server Component（今のまま） |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/features/streak/streak-rescue.ts`（新規） | 知らせる救済の日、知らせの文、直近 14 日の読み上げの文 |
| `apps/web/src/features/streak/streak-rewards.ts`（新規） | 活動の報酬の連続日数をまとめる・1 行の文・節目の文・節目の鍵 |
| `apps/web/src/libs/seen-store.ts`（新規） | 「もう見せた」を localStorage に覚える小さな store |
| `apps/web/src/components/features/streak/RescuePips.tsx`（新規） | 救済の残りの印 |
| `apps/web/src/components/features/streak/use-remember-on-leave.ts`（新規） | ページを離れたときに「見せた」を覚えるフック |
| `apps/web/src/components/features/streak/StreakRescueNotice.tsx`（新規） | ホームの 1 回だけの知らせ |
| `apps/web/src/components/features/streak/StreakMilestoneCelebration.tsx`（新規） | 節目のお祝い（画面に重ねる。`proud` の動く SVG と step6 の `LightBurst`） |
| `apps/web/src/components/features/navigation/StreakIndicator.tsx`・`NavStatus.tsx` | 救済の残り |
| `apps/web/src/components/features/home/TodayPanel.tsx`・`apps/web/src/app/(with-nav)/(home)/page.tsx` | 救済の残りと知らせ |
| `apps/web/src/components/features/learning-record/StreakPanel.tsx` | 救済の日の印と残り |
| `apps/web/src/components/features/learning-reward/PathProgressNote.tsx` | 連続日数の行に救済・節目の 1 行 |
| `apps/web/src/features/vocabulary/session-rewards.ts` | `summarizeSessionStreak` を `summarizeStreakRewards` に置き換える |
| `apps/web/src/components/features/attempt/ResultScreen.tsx`・`vocabulary/SessionReview.tsx`・`VocabularySession.tsx`・`apps/web/src/app/vocabulary/session/page.tsx` | 1 行とお祝い。ふりかえりに `today` を渡す |
| `apps/web/src/components/ui/Lumi.tsx` | 変えない（M1-14 で `proud` が `LUMI_POSES` に入っている。M1-15 で動く版になる） |
| `apps/web/test/components/ui/Lumi.test.tsx` | 変えない（M1-14 で `LUMI_POSES` から作る形になっている） |
| `apps/web/test/features/streak/streak-rescue.test.ts`・`streak-rewards.test.ts`（新規）・`apps/web/test/features/vocabulary/session-rewards.test.ts` | テスト |
| `docs/screenshots/web-streak-rescue-milestones/` | before / after と画面録画（D4） |

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| 今日のパネルの連続日数 | [screens.md の「ホーム」](../../../relaunch/design/screens.md#ホーム学習パス) | 「週の 7 つの点」の休みの日は藤色の輪。救済の日も藤色で、黄緑（学んだ日）と分ける |
| 節目 | [character.md の「画面と場面の対応」](../../../relaunch/design/character.md#画面と場面の対応) | 連続日数の節目は `proud` と強い明かり、120〜160px |
| 救済が効いた | [recommendations.md の「フィードバックの演出の案」](../../../relaunch/analysis/recommendations.md#フィードバックの演出の案) | 小さく、「昨日はお休みとして守りました」の向きの文 |
| 光の粒 | [learning-path-motion.md の「光の粒（ホタル）」](../../../relaunch/design/learning-path-motion.md#光の粒ホタル) | 黄緑・藤色・白の 18 粒、約 1.08 秒。`proud` のルミの中心から出す。step6 の `LightBurst` と同じ部品 |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step9（M2-9） | stats の `rescues_available`・`rescues_max`・`recent_days[].is_rescued`、`rewards.streak` の `earned_rescue`・`milestone`・`rescued_dates` | 前提 |
| step7（M2-7） | `PathProgressNote`、`session-rewards.ts` の `summarizeSessionStreak` | 前提。この step で置き換える |
| step6（M2-6） | `components/features/path/LightBurst.tsx`（`isPlaying` が true になるたびに 18 粒を出す。reduced motion では出さない） | 前提 |
| M1-5・M1-7 | `StreakIndicator`・`NavStatus`・`TodayPanel` | 前提 |
| M1-14・M1-15 | `proud` の静止画と動く版（M1-14）、`Lumi` の `<picture>` での出し分け（M1-15） | 前提（ロードマップの M2-10 の依存） |

## 処理フロー

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant H as ホーム（Server）
    participant N as StreakRescueNotice（Client）
    participant L as localStorage
    participant API as Express API

    U->>H: / を開く（昨日は学ばなかった・救済が 1 つある）
    H->>API: GET /api/user/stats
    API-->>H: recent_days（昨日 is_rescued = true）・rescues_available = 0
    H->>H: findRecentRescuedDates・buildRescueNoticeMessage
    H->>N: 救済の日・文
    N->>L: 知らせた日を読む
    alt まだ知らせていない
        N-->>U: 「昨日はお休みにして、連続日数をつなぎました。救済は残り 0 つです」
        U->>N: 閉じる、またはページを離れる
        N->>L: 救済の日を書く
    else 知らせた
        N-->>U: 何も出さない
    end
```

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant R as 結果画面（Client）
    participant C as StreakMilestoneCelebration
    participant L as localStorage

    U->>R: 連続 7 日目の最初の提出の後に開く
    R->>R: summarizeStreakRewards（milestone = 7・その日の最初）
    R->>C: 節目 7 と鍵「7:2026-12-10」
    C->>L: お祝いした鍵を読む
    alt まだお祝いしていない
        C-->>U: ルミ（proud の動く SVG）・「7」・光の粒（2 秒）
        U->>C: 押す・キー（または 2 秒たつ）
        C->>L: 鍵を書く
        C-->>U: 閉じる（1 行「連続 7 日の節目です」は残る）
    else お祝いした
        C-->>U: 何も出さない
    end
```

### 処理の流れ

1. ナビ・今日のパネル・進捗：`stats.streak.rescues_available` / `rescues_max` を `RescuePips` で出す。`rescues_max` が 0 なら出さない
2. ホーム：`findRecentRescuedDates` で、今日より前の直近 2 日のうち救済の日を探す。あれば `buildRescueNoticeMessage` で文を作り、`StreakRescueNotice` に渡す
3. `StreakRescueNotice` は localStorage の「知らせた日」が今の救済の日と違うときだけ出す。閉じたとき・ページを離れたときに救済の日を書く
4. 結果・ふりかえり：`summarizeStreakRewards` で連続日数の報酬をまとめ（ふりかえりは 1 回分の答えを全部まとめる）、`describeStreakRewardLines` で 1 行の文を作り、`PathProgressNote` の連続日数の行の下に出す
5. その日の最初の学習で `milestone` があれば、`StreakMilestoneCelebration` を重ねる。鍵は「節目:学習した日」（結果は `result.study_date`、ふりかえりは `session.today`）。2 秒で閉じ、押す・キーで先に閉じる

## 画面の状態

### 救済の残り

| 場所 | 残り 2（最大 2） | 残り 1 | 残り 0 |
| --- | --- | --- | --- |
| ナビ（`StreakIndicator`） | 日数の右に藤色の塗った印 2 つ | 塗った印 1 つ・枠だけの印 1 つ | 枠だけの印 2 つ |
| 今日のパネル | 印と「救済 2 / 2」 | 「救済 1 / 2」 | 「救済 0 / 2」 |
| 進捗の連続学習日数 | 印と「救済 残り 2 つ」、凡例「藤色の枠は救済でお休みにした日」 | 同左 | 同左 |
| 読み上げ | 「連続学習 12 日。今日は学習済み。救済は残り 2 つ」 | | |

### 知らせとお祝い

| 場面 | 出す内容 | 出す場所 | 閉じ方 |
| --- | --- | --- | --- |
| 救済が効いた後にホームを開いた（直近 2 日のどれかが救済の日） | 「昨日はお休みにして、連続日数をつなぎました。救済は残り 1 つです」（2 日なら「学習しなかった 2 日をお休みにして…」） | 画面の下（スマホは下のタブの上、PC は右下）に重ねる。レイアウトを動かさない | 「知らせを閉じる」。ページを離れても次からは出ない |
| 結果・ふりかえりで救済が効いた | 連続日数の行の下に「学習しなかった 1 日を救済でお休みにして、連続日数をつなぎました」 | `PathProgressNote` | ― |
| 救済が増えた | 「連続 7 日のごほうびに、救済が 1 つ増えました」 | 同上 | ― |
| 節目の日の最初の学習 | 画面に重ねる：ルミ `proud`（160px、動く SVG。光の筋が明滅する）が下から浮き上がり、ルミの中心から光の粒（18 粒）、大きな「7」、「7 日連続で学習しました」。連続日数の行の下にも「連続 7 日の節目です」 | 画面全体（入力は止めない） | 2 秒で閉じる。押す・キーで先に閉じる。開き直しても 2 回目は出ない |
| 節目・reduced motion | 光の粒と動きなし。ルミ・数・文だけを 2 秒 | 同上 | 同上 |

## 設計方針

- **救済の印は藤色（`select`）の小さな菱形**。黄緑は「学んだ」「進んだ」の色なので、学んでいない日を守る救済に使うと意味が混ざる。XP と同じ藤色だが、形（菱形の印）と文（「救済」）で分ける。色だけで伝えないよう、数と読み上げも付ける（C6）。炎・氷の印は使わない（D7。Duolingo の印と紛れる）
- **救済が効いたかの判定は api の値だけ**。stats の `recent_days[].is_rescued`（記録済みの救済の日と、学べば救済が効く今日の直前の日の両方。step9）を見て知らせ、web で日付を数えて「効くはず」を決めない
- **知らせるのは今日より前の直近 2 日の救済の日だけ**。救済は最大 2 つなので、続けて効くのは多くて 2 日。それより前の救済の日（直近 14 日に残っている日）を、この step を入れた後に初めて開いたときに知らせない
- **「1 回だけ」は localStorage に知らせた救済の日を覚えて決める**（鍵 `tech-english:streak-rescue-notice`、値は救済の日 `YYYY-MM-DD`）。知らせは閉じたとき、またはページを離れたとき（`pagehide` とアンマウント）に覚える。開いている間に覚えると、画面を描き直したときに途中で消えるため。localStorage が使えない環境では毎回出る（閉じればその場は消える）
- **節目のお祝いも localStorage で 1 回だけ**（鍵 `tech-english:streak-milestone`、値は「節目:学習した日」）。結果画面は開き直すと api が同じ `milestone` を返すので、覚えないと開くたびに重なる。学習した日を鍵に入れるのは、連続が切れて次に同じ節目に達したときにはまた祝うため。日付は api の値（`result.study_date`・`session.today`）を使い、ブラウザの時計を使わない
- **離れたときに覚える処理は、effect の後片付けで直接書かず `setTimeout(0)` に回し、次の setup で取り消す**（`useRememberOnLeave`）。開発の Strict Mode は effect を「setup → 後片付け → setup」と 2 回動かすので、後片付けで直接書くと、`useSyncExternalStore` が値の変化を見て開いた瞬間に消える（dev の D3 で確かめられなくなる）
- **「もう見せた」の読み取りは `useSyncExternalStore`**（`libs/seen-store.ts`）。effect の中で同期に `setState` しない（`eslint-plugin-react-hooks` 7 の規則）。サーバーの描画では「見せた」扱いにして何も描かず、ハイドレーションの後に出す。どちらも画面に重ねる要素（`fixed`）なので、後から出てもレイアウトはずれない（C10）
- **節目のお祝いは 2 秒以内に自分で閉じる**（C8 のユニットの完了と同じ 2 秒）。押す・キーで最後の状態（閉じた状態）まで飛ばす。お祝いは飾りで、同じ情報は連続日数の行の「連続 7 日の節目です」に残すので、重ねる要素は `aria-hidden` にしてフォーカスを動かさない（ジャンプの演出と同じ。入力も止めない）
- **光の粒は step6 の `LightBurst`**（紙吹雪の dotLottie は使わない。D38・O13）。`proud` のルミの中心から、ルミ 160px の大きさ（`scale` 1）で出す。reduced motion では出さない。ルミは `motion-safe:animate-card-rise` で浮き上がる。効果音は鳴らさない（C9：操作の結果としてだけ鳴らす。節目は操作の結果ではない）
- **連続日数の 1 行はその日の最初の学習のときだけ**（step7 と同じ）。救済が効く・増えるのは、その日の最初の活動の記録のとき（step9 の `recordLearningActivity`）なので、同じ条件で出せば足りる
- ふりかえりは 1 回分の答えの `rewards.streak` を全部まとめる（どれかがその日の最初・救済の日は全部・節目と増えたは最初に見つかったもの）。1 枚目の答えだけが「その日の最初」になるため
- 知らせ・お祝いは解答中・カードをめくっている間には出さない（B8）。ホーム・結果・ふりかえりだけ

## 対応内容

### `apps/web/src/features/streak/streak-rescue.ts`（新規）

```ts
import type { GetUserStatsResponse } from "@repo/api-schema"

import { formatDayLabel } from "@/libs/format"

type RecentDay = GetUserStatsResponse["streak"]["recent_days"][number]

export const RESCUE_NOTICE_LOOKBACK_DAYS = 2

export const findRecentRescuedDates = (recentDays: readonly RecentDay[]): string[] =>
  recentDays
    .slice(-(RESCUE_NOTICE_LOOKBACK_DAYS + 1), -1)
    .filter(day => day.is_rescued)
    .map(day => day.date)

export const buildRescueNoticeMessage = ({
  available,
  recentDays,
  rescuedDates,
}: {
  available: number
  recentDays: readonly RecentDay[]
  rescuedDates: readonly string[]
}): string => {
  const yesterday = recentDays.at(-2)?.date
  const target = rescuedDates.length === 1
    ? `${rescuedDates[0] === yesterday ? "昨日" : formatDayLabel(rescuedDates[0])}は`
    : `学習しなかった ${rescuedDates.length} 日を`
  return `${target}お休みにして、連続日数をつなぎました。救済は残り ${available} つです`
}

export const describeRecentDays = (recentDays: readonly RecentDay[]): string => {
  const studied = recentDays.filter(day => day.has_studied).length
  const rescued = recentDays.filter(day => day.is_rescued).length
  return rescued === 0
    ? `直近 ${recentDays.length} 日の学習（学習した日 ${studied} 日）`
    : `直近 ${recentDays.length} 日の学習（学習した日 ${studied} 日、救済でお休みにした日 ${rescued} 日）`
}
```

### `apps/web/src/features/streak/streak-rewards.ts`（新規）

```ts
import type { LearningActivityRewards } from "@repo/api-schema"

type StreakReward = LearningActivityRewards["streak"]

export type StreakRewardSummary = {
  current: number
  earnedRescue: boolean
  isFirstOfDay: boolean
  milestone: number | null
  rescuedDates: string[]
}

export const MILESTONE_CELEBRATION_MS = 2000

export const summarizeStreakRewards = (streaks: readonly StreakReward[]): StreakRewardSummary | null => {
  const latest = streaks.at(-1)
  if (!latest) return null
  return {
    current: latest.current,
    earnedRescue: streaks.some(streak => streak.earned_rescue),
    isFirstOfDay: streaks.some(streak => streak.is_first_of_day),
    milestone: streaks.find(streak => streak.milestone !== null)?.milestone ?? null,
    rescuedDates: [...new Set(streaks.flatMap(streak => streak.rescued_dates))].sort(),
  }
}

export const describeStreakRewardLines = (summary: StreakRewardSummary): string[] => [
  ...(summary.rescuedDates.length > 0 ? [`学習しなかった ${summary.rescuedDates.length} 日を救済でお休みにして、連続日数をつなぎました`] : []),
  ...(summary.milestone !== null ? [`連続 ${summary.milestone} 日の節目です`] : []),
  ...(summary.earnedRescue ? [`連続 ${summary.current} 日のごほうびに、救済が 1 つ増えました`] : []),
]

export const shouldCelebrateMilestone = (summary: StreakRewardSummary | null): summary is StreakRewardSummary & { milestone: number } =>
  summary !== null && summary.isFirstOfDay && summary.milestone !== null

export const buildMilestoneCelebrationKey = ({ milestone, studyDate }: { milestone: number, studyDate: string }): string =>
  `${milestone}:${studyDate}`

export const describeMilestone = (milestone: number): string => `${milestone} 日連続で学習しました`
```

### `apps/web/src/libs/seen-store.ts`（新規）

```ts
export type SeenStore = {
  readSeen: () => string | null
  recordSeen: (value: string) => void
  subscribe: (onChange: () => void) => () => void
}

export const createSeenStore = (storageKey: string): SeenStore => {
  const listeners = new Set<() => void>()
  return {
    readSeen: () => {
      try {
        return window.localStorage.getItem(storageKey)
      } catch {
        return null
      }
    },
    recordSeen: (value) => {
      try {
        window.localStorage.setItem(storageKey, value)
      } catch {
        return
      }
      for (const listener of listeners) listener()
    },
    subscribe: (onChange) => {
      listeners.add(onChange)
      return () => {
        listeners.delete(onChange)
      }
    },
  }
}
```

### `apps/web/src/components/features/streak/use-remember-on-leave.ts`（新規）

```ts
"use client"

import { useEffect, useRef } from "react"

import type { SeenStore } from "@/libs/seen-store"

export function useRememberOnLeave({ isActive, store, value }: { isActive: boolean, store: SeenStore, value: string }) {
  const pendingRef = useRef<number | null>(null)

  useEffect(() => {
    if (!isActive) return
    if (pendingRef.current !== null) {
      window.clearTimeout(pendingRef.current)
      pendingRef.current = null
    }
    const remember = () => store.recordSeen(value)
    window.addEventListener("pagehide", remember)
    return () => {
      window.removeEventListener("pagehide", remember)
      pendingRef.current = window.setTimeout(remember, 0)
    }
  }, [isActive, store, value])
}
```

### `apps/web/src/components/features/streak/RescuePips.tsx`（新規）

```tsx
export type StreakRescueCount = {
  available: number
  max: number
}

export function RescuePips({ available, max }: StreakRescueCount) {
  if (max === 0) return null
  return (
    <span aria-hidden className="inline-flex items-center gap-1">
      {Array.from({ length: max }, (_, index) => (
        <span
          key={index}
          className={`size-1.5 rotate-45 rounded-[1px] ${index < available ? "bg-select" : "border border-select/60"}`}
        />
      ))}
    </span>
  )
}
```

### `apps/web/src/components/features/streak/StreakRescueNotice.tsx`（新規）

```tsx
"use client"

import { useState, useSyncExternalStore } from "react"

import { IconButton } from "@/components/ui/IconButton"
import { createSeenStore } from "@/libs/seen-store"

import { useRememberOnLeave } from "./use-remember-on-leave"

const rescueNoticeStore = createSeenStore("tech-english:streak-rescue-notice")

export function StreakRescueNotice({ message, rescuedDate }: { message: string, rescuedDate: string }) {
  const seenDate = useSyncExternalStore(rescueNoticeStore.subscribe, rescueNoticeStore.readSeen, () => rescuedDate)
  const [isClosed, setIsClosed] = useState(false)
  const isOpen = seenDate !== rescuedDate && !isClosed

  useRememberOnLeave({ isActive: isOpen, store: rescueNoticeStore, value: rescuedDate })

  if (!isOpen) return null

  return (
    <div className="fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-40 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-96" role="status">
      <div className="flex items-start gap-3 rounded-card border border-select/40 bg-overlay p-4 shadow-float motion-safe:animate-card-rise">
        <span aria-hidden className="mt-1.5 size-2 shrink-0 rotate-45 rounded-[1px] bg-select" />
        <p className="flex-1 text-sm leading-relaxed text-fg">{message}</p>
        <IconButton
          label="知らせを閉じる"
          size="sm"
          onClick={() => {
            setIsClosed(true)
            rescueNoticeStore.recordSeen(rescuedDate)
          }}
        >
          <svg aria-hidden className="size-3.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2" viewBox="0 0 16 16">
            <path d="m4 4 8 8M12 4l-8 8" />
          </svg>
        </IconButton>
      </div>
    </div>
  )
}
```

### `apps/web/src/components/features/streak/StreakMilestoneCelebration.tsx`（新規）

```tsx
"use client"

import { useEffect, useState, useSyncExternalStore } from "react"

import { LightBurst } from "@/components/features/path/LightBurst"
import { Lumi } from "@/components/ui/Lumi"
import { describeMilestone, MILESTONE_CELEBRATION_MS } from "@/features/streak/streak-rewards"
import { createSeenStore } from "@/libs/seen-store"

import { useRememberOnLeave } from "./use-remember-on-leave"

const milestoneStore = createSeenStore("tech-english:streak-milestone")

export function StreakMilestoneCelebration({ celebrationKey, milestone }: { celebrationKey: string, milestone: number }) {
  const seenKey = useSyncExternalStore(milestoneStore.subscribe, milestoneStore.readSeen, () => celebrationKey)
  const [isClosed, setIsClosed] = useState(false)
  const isOpen = seenKey !== celebrationKey && !isClosed

  useRememberOnLeave({ isActive: isOpen, store: milestoneStore, value: celebrationKey })

  useEffect(() => {
    if (!isOpen) return
    const close = () => {
      setIsClosed(true)
      milestoneStore.recordSeen(celebrationKey)
    }
    const timer = window.setTimeout(close, MILESTONE_CELEBRATION_MS)
    window.addEventListener("pointerdown", close)
    window.addEventListener("keydown", close)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("pointerdown", close)
      window.removeEventListener("keydown", close)
    }
  }, [celebrationKey, isOpen])

  if (!isOpen) return null

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-canvas/80 backdrop-blur-sm">
      <div className="relative flex flex-col items-center gap-2 text-center motion-safe:animate-card-rise">
        <div className="relative">
          <Lumi pose="proud" size={160} />
          <span className="absolute top-1/2 left-1/2">
            <LightBurst isPlaying scale={1} />
          </span>
        </div>
        <p className="font-display text-7xl leading-none font-black text-primary tabular-nums">{milestone}</p>
        <p className="text-lg font-bold text-fg">{describeMilestone(milestone)}</p>
      </div>
    </div>
  )
}
```

### `apps/web/src/components/ui/Lumi.tsx`

変えない。`proud` は M1-14 で `LUMI_POSES` と `public/characters/lumi/` に入っていて、M1-15 の後は動く版で出る。

### `apps/web/src/components/features/navigation/StreakIndicator.tsx`

```tsx
import { RescuePips, type StreakRescueCount } from "@/components/features/streak/RescuePips"

export function StreakIndicator({
  current,
  hasStudiedToday,
  rescues,
}: {
  current: number
  hasStudiedToday: boolean
  rescues?: StreakRescueCount
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className={`size-2.5 rounded-full ${hasStudiedToday ? "bg-primary shadow-glow-primary-sm" : "bg-line-strong"}`} />
      <span aria-hidden className="font-display text-base font-extrabold text-fg tabular-nums">{current}</span>
      <span aria-hidden className="text-xs text-fg-muted">日</span>
      {rescues && <RescuePips available={rescues.available} max={rescues.max} />}
      <span className="sr-only">
        連続学習 {current} 日。{hasStudiedToday ? "今日は学習済み" : "今日はまだ学習していません"}
        {rescues && rescues.max > 0 ? `。救済は残り ${rescues.available} つ` : ""}
      </span>
    </span>
  )
}
```

### `apps/web/src/components/features/navigation/NavStatus.tsx`

```tsx
      {stats && (
        <StreakIndicator
          current={stats.streak.current}
          hasStudiedToday={hasStudiedToday}
          rescues={{ available: stats.streak.rescues_available, max: stats.streak.rescues_max }}
        />
      )}
```

### `apps/web/src/components/features/home/TodayPanel.tsx`

```tsx
import type { StreakRescueCount } from "@/components/features/streak/RescuePips"
```

props に `rescues: StreakRescueCount` を足し（アルファベット順で `primaryAction` の次）、連続学習日数の行を次にする。

```tsx
        <div className={ROW_CLASS}>
          <dt className="text-fg-muted">連続学習日数</dt>
          <dd className="flex items-center gap-2">
            <StreakIndicator current={streakDays} hasStudiedToday={hasStudiedToday} rescues={rescues} />
            {rescues.max > 0 && (
              <span aria-hidden className="text-xs text-fg-muted tabular-nums">救済 {rescues.available} / {rescues.max}</span>
            )}
          </dd>
        </div>
```

### `apps/web/src/app/(with-nav)/(home)/page.tsx`

```tsx
import { StreakRescueNotice } from "@/components/features/streak/StreakRescueNotice"
import { buildRescueNoticeMessage, findRecentRescuedDates } from "@/features/streak/streak-rescue"
```

```tsx
  const rescues = { available: stats.streak.rescues_available, max: stats.streak.rescues_max }
  const rescuedDates = findRecentRescuedDates(stats.streak.recent_days)
```

`TodayPanel` に `rescues={rescues}` を足し、`main` の最後に足す。

```tsx
      {rescuedDates.length > 0 && (
        <StreakRescueNotice
          message={buildRescueNoticeMessage({ available: rescues.available, recentDays: stats.streak.recent_days, rescuedDates })}
          rescuedDate={rescuedDates.at(-1) ?? ""}
        />
      )}
```

### `apps/web/src/components/features/learning-record/StreakPanel.tsx`

```tsx
import { RescuePips } from "@/components/features/streak/RescuePips"
import { describeRecentDays } from "@/features/streak/streak-rescue"
```

直近 14 日のマスを次にし、救済の日を藤色の枠にする。

```tsx
          <div aria-label={describeRecentDays(streak.recent_days)} className="mt-3 flex gap-1" role="img">
            {streak.recent_days.map((day, index) => (
              <span
                key={day.date}
                className={`h-5 flex-1 rounded-[3px] ${
                  day.has_studied ? "bg-primary" : day.is_rescued ? "border border-select bg-select-wash" : "border border-line-strong"
                } ${day.has_studied && index === lastIndex ? "shadow-glow-primary-sm" : ""}`}
              />
            ))}
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-fg-faint">
            <span>直近 14 日。藤色の枠は救済でお休みにした日</span>
            {streak.rescues_max > 0 && (
              <span className="inline-flex items-center gap-1.5 text-fg-muted">
                <RescuePips available={streak.rescues_available} max={streak.rescues_max} />
                救済 残り {streak.rescues_available} つ
              </span>
            )}
          </div>
```

（今の「直近 14 日」の `<p>` を置き換える）

### `apps/web/src/components/features/learning-reward/PathProgressNote.tsx`

step7 の `streakDays: number | null` を、連続日数の報酬のまとめに変える。

```tsx
import { describeStreakRewardLines, type StreakRewardSummary } from "@/features/streak/streak-rewards"
```

```tsx
export function PathProgressNote({
  completedTiles,
  streak,
}: {
  completedTiles: readonly CompletedTile[]
  streak: StreakRewardSummary | null
}) {
  const streakDay = streak?.isFirstOfDay ? streak : null
  const tileNote = describeCompletedTiles(completedTiles)
  if (tileNote === null && streakDay === null) return null
```

連続日数の行（step7 の `<p>`）の下に足す。

```tsx
      {streakDay && describeStreakRewardLines(streakDay).map(line => (
        <p key={line} className="flex items-start gap-2 pl-0.5 text-[13px] leading-relaxed text-fg-muted">
          <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rotate-45 rounded-[1px] bg-select" />
          {line}
        </p>
      ))}
```

連続日数の行の数は `streakDay.current` を使う（step7 の `streakDays` を置き換える）。

### `apps/web/src/features/vocabulary/session-rewards.ts`

step7 の `summarizeSessionStreak` と `SessionStreak` を、`summarizeStreakRewards` を使う形に置き換える。

```ts
import { type StreakRewardSummary, summarizeStreakRewards } from "@/features/streak/streak-rewards"

export const summarizeSessionStreak = (answers: readonly SessionAnswerRewards[]): StreakRewardSummary | null =>
  summarizeStreakRewards(answers.flatMap(answer => (answer.rewards ? [answer.rewards.streak] : [])))
```

### `apps/web/src/components/features/attempt/ResultScreen.tsx`

```tsx
import { StreakMilestoneCelebration } from "@/components/features/streak/StreakMilestoneCelebration"
import { buildMilestoneCelebrationKey, shouldCelebrateMilestone, summarizeStreakRewards } from "@/features/streak/streak-rewards"
```

step7 の `streakDays` を置き換える。

```tsx
  const streakSummary = summarizeStreakRewards([streak])
  const hasStreakDay = streakSummary?.isFirstOfDay ?? false
```

```tsx
          {(path.completed_tiles.length > 0 || hasStreakDay) && (
            <section aria-label="パスと連続学習日数" className="border-b border-line px-5 py-5 sm:px-6">
              <PathProgressNote completedTiles={path.completed_tiles} streak={streakSummary} />
            </section>
          )}
```

一番外の `div` の最後に足す。

```tsx
      {shouldCelebrateMilestone(streakSummary) && (
        <StreakMilestoneCelebration
          celebrationKey={buildMilestoneCelebrationKey({ milestone: streakSummary.milestone, studyDate: result.study_date })}
          milestone={streakSummary.milestone}
        />
      )}
```

### `apps/web/src/app/vocabulary/session/page.tsx`・`VocabularySession.tsx`・`SessionReview.tsx`

`page.tsx` が `today={session.today}` を `VocabularySession` に渡し、`VocabularySession` が `SessionReview` に渡す（props はアルファベット順に足す）。`SessionReview` は次のようにする。

```tsx
  const streak = isSaving ? null : summarizeSessionStreak(answers)
```

```tsx
          <PathProgressNote completedTiles={completedTiles} streak={streak} />
```

（`PathProgressNote` を出す条件は `completedTiles.length > 0 || streak?.isFirstOfDay === true`）

```tsx
      {shouldCelebrateMilestone(streak) && (
        <StreakMilestoneCelebration
          celebrationKey={buildMilestoneCelebrationKey({ milestone: streak.milestone, studyDate: today })}
          milestone={streak.milestone}
        />
      )}
```

## 動作確認

### テスト

#### `apps/web/test/features/streak/streak-rescue.test.ts`（新規）

```ts
import { buildRescueNoticeMessage, describeRecentDays, findRecentRescuedDates } from "@/features/streak/streak-rescue"

const buildDays = (flags: { has_studied?: boolean, is_rescued?: boolean }[]) =>
  flags.map((flag, index) => ({
    date: `2026-12-${String(index + 1).padStart(2, "0")}`,
    has_studied: flag.has_studied ?? false,
    is_rescued: flag.is_rescued ?? false,
  }))

describe("findRecentRescuedDates", () => {
  describe("正常系", () => {
    it("今日より前の直近 2 日のうち救済の日を返す", () => {
      expect(findRecentRescuedDates(buildDays([{ has_studied: true }, { has_studied: true }, { is_rescued: true }, {}]))).toEqual(["2026-12-03"])
    })

    it("2 日続けて救済なら 2 日とも返す", () => {
      expect(findRecentRescuedDates(buildDays([{ has_studied: true }, { is_rescued: true }, { is_rescued: true }, {}]))).toEqual(["2026-12-02", "2026-12-03"])
    })
  })

  describe("異常系", () => {
    it("3 日以上前の救済の日は知らせない", () => {
      expect(findRecentRescuedDates(buildDays([{ is_rescued: true }, { has_studied: true }, { has_studied: true }, {}]))).toEqual([])
    })

    it("今日の行は見ない", () => {
      expect(findRecentRescuedDates(buildDays([{ has_studied: true }, { has_studied: true }, { has_studied: true }, { is_rescued: true }]))).toEqual([])
    })

    it("日が無ければ空", () => {
      expect(findRecentRescuedDates([])).toEqual([])
    })
  })
})

describe("buildRescueNoticeMessage", () => {
  describe("正常系", () => {
    it("救済の日が昨日なら「昨日は」", () => {
      const recentDays = buildDays([{ has_studied: true }, { is_rescued: true }, {}])
      expect(buildRescueNoticeMessage({ available: 1, recentDays, rescuedDates: ["2026-12-02"] })).toBe("昨日はお休みにして、連続日数をつなぎました。救済は残り 1 つです")
    })

    it("2 日なら日数で言う", () => {
      const recentDays = buildDays([{ is_rescued: true }, { is_rescued: true }, {}])
      expect(buildRescueNoticeMessage({ available: 0, recentDays, rescuedDates: ["2026-12-01", "2026-12-02"] })).toBe("学習しなかった 2 日をお休みにして、連続日数をつなぎました。救済は残り 0 つです")
    })

    it("おとといだけなら日付で言う", () => {
      const recentDays = buildDays([{ is_rescued: true }, { has_studied: true }, {}])
      expect(buildRescueNoticeMessage({ available: 1, recentDays, rescuedDates: ["2026-12-01"] })).toMatch(/^12月1日.*は/)
    })
  })
})

describe("describeRecentDays", () => {
  describe("正常系", () => {
    it("救済の日があれば数を添える", () => {
      expect(describeRecentDays(buildDays([{ has_studied: true }, { is_rescued: true }, { has_studied: true }]))).toBe("直近 3 日の学習（学習した日 2 日、救済でお休みにした日 1 日）")
    })

    it("救済の日が無ければ学習した日だけ", () => {
      expect(describeRecentDays(buildDays([{ has_studied: true }, {}]))).toBe("直近 2 日の学習（学習した日 1 日）")
    })
  })
})
```

`formatDayLabel` の形（「12月1日（火）」など）は今の `libs/format.ts` に合わせ、3 つめの期待はその形で書き直す。

#### `apps/web/test/features/streak/streak-rewards.test.ts`（新規）

```ts
import {
  buildMilestoneCelebrationKey,
  describeMilestone,
  describeStreakRewardLines,
  shouldCelebrateMilestone,
  summarizeStreakRewards,
} from "@/features/streak/streak-rewards"

const buildStreak = (override: Partial<{ current: number, earned_rescue: boolean, is_first_of_day: boolean, milestone: number | null, rescued_dates: string[] }> = {}) => ({
  current: 6,
  earned_rescue: false,
  is_first_of_day: false,
  milestone: null,
  rescued_dates: [],
  ...override,
})

describe("summarizeStreakRewards", () => {
  describe("正常系", () => {
    it("1 回分の答えをまとめる（最初・救済・節目・増えた）", () => {
      expect(summarizeStreakRewards([
        buildStreak({ current: 7, earned_rescue: true, is_first_of_day: true, milestone: 7, rescued_dates: ["2026-12-09"] }),
        buildStreak({ current: 7 }),
      ])).toEqual({ current: 7, earnedRescue: true, isFirstOfDay: true, milestone: 7, rescuedDates: ["2026-12-09"] })
    })

    it("救済の日は重ねずに日付の順", () => {
      expect(summarizeStreakRewards([
        buildStreak({ rescued_dates: ["2026-12-09"] }),
        buildStreak({ rescued_dates: ["2026-12-08", "2026-12-09"] }),
      ])?.rescuedDates).toEqual(["2026-12-08", "2026-12-09"])
    })
  })

  describe("異常系", () => {
    it("答えが無ければ null", () => {
      expect(summarizeStreakRewards([])).toBeNull()
    })
  })
})

describe("describeStreakRewardLines", () => {
  describe("正常系", () => {
    it("救済が効いた・節目・増えたの順に 1 行ずつ", () => {
      expect(describeStreakRewardLines({ current: 7, earnedRescue: true, isFirstOfDay: true, milestone: 7, rescuedDates: ["2026-12-09"] })).toEqual([
        "学習しなかった 1 日を救済でお休みにして、連続日数をつなぎました",
        "連続 7 日の節目です",
        "連続 7 日のごほうびに、救済が 1 つ増えました",
      ])
    })
  })

  describe("異常系", () => {
    it("何も無ければ空", () => {
      expect(describeStreakRewardLines({ current: 3, earnedRescue: false, isFirstOfDay: true, milestone: null, rescuedDates: [] })).toEqual([])
    })
  })
})

describe("shouldCelebrateMilestone", () => {
  describe("正常系", () => {
    it("その日の最初で節目があれば祝う", () => {
      expect(shouldCelebrateMilestone({ current: 30, earnedRescue: false, isFirstOfDay: true, milestone: 30, rescuedDates: [] })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("その日 2 回目・節目なし・null は祝わない", () => {
      expect(shouldCelebrateMilestone({ current: 30, earnedRescue: false, isFirstOfDay: false, milestone: 30, rescuedDates: [] })).toBe(false)
      expect(shouldCelebrateMilestone({ current: 8, earnedRescue: false, isFirstOfDay: true, milestone: null, rescuedDates: [] })).toBe(false)
      expect(shouldCelebrateMilestone(null)).toBe(false)
    })
  })
})

describe("buildMilestoneCelebrationKey・describeMilestone", () => {
  describe("正常系", () => {
    it("節目と学習した日で鍵を作る", () => {
      expect(buildMilestoneCelebrationKey({ milestone: 7, studyDate: "2026-12-10" })).toBe("7:2026-12-10")
    })

    it("数字と単位の間に半角スペース", () => {
      expect(describeMilestone(100)).toBe("100 日連続で学習しました")
    })
  })
})
```

#### `apps/web/test/features/vocabulary/session-rewards.test.ts`

step7 の `summarizeSessionStreak` のテストを、戻り値が `StreakRewardSummary` になった形に直す。step9 で `rewards.streak` に必須の項目が増えるので、step4 の `buildRewards` と step7 の `buildAnswer` の `streak` に `earned_rescue: false`・`milestone: null`・`rescued_dates: []` を足す（足さないと型チェックで落ちる。step9 が先にマージされたら、step9 の PR で直してもよい）。

### コマンド

```bash
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
```

- Lighthouse（モバイル、本番ビルド）で `/` の Performance と Accessibility が main より下がっていない（C11）
- `verify-web-page` skill で `/`・`/progress`・結果画面・ふりかえりを開き、`/sign-in` に飛ばされていない・コンソールの error が 0 件・救済の印と文が出ていること（D1）

before / after を `docs/screenshots/web-streak-rescue-milestones/{before,after}-{番号}-{状態}-{1280,375}.png` に撮る。

| 番号 | 状態 | 作り方 |
| --- | --- | --- |
| 01〜03 | ナビ・今日のパネル・進捗の救済の残り 2 / 1 / 0 | 下の「救済の数」の SQL |
| 04 | ホームの知らせ（昨日） | 下の「救済が効く」 |
| 05 | 結果画面の 1 行（救済が効いた） | 04 の後に問題を提出 |
| 06 | 結果画面の節目のお祝い（重なった瞬間）と閉じた後 | 下の「節目」 |
| 07 | ふりかえりの節目 | 「節目」の準備の後に単語帳の 1 回分 |

画面録画（品質ゲートの D4・D44）：**本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で**、06（結果画面の節目のお祝い）と 07（ふりかえりの節目）を、通常と reduced motion（OS の「視差効果を減らす」）の両方、375px と 1280px で録画し（mp4 / webm / GIF）、`docs/screenshots/web-streak-rescue-milestones/` に置く。ルミが浮き上がって光の粒が広がり、2 秒以内に閉じるまでを入れる。**相互レビューのエンジニアとディレクタも、自分でアプリを起動して録画して確かめる**（作者の録画を見るだけでは不可）。Chrome の Performance の記録で 50ms を超える長いタスクが無いこと（D7）。

### D3 のシナリオ

準備の SQL（alice。足した・動かした行の `id` を控える）。

救済の数（0 / 1 / 2）：

```sql
DELETE FROM streak_rescues WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local');
INSERT INTO streak_rescues (user_id, earned_on)
SELECT id, CURRENT_DATE - n FROM users, generate_series(20, 21) AS n WHERE email = 'alice@dev.local';
```

救済が効く（昨日は学んでいない・おとといまで学んだ・救済が 1 つ）：

```sql
UPDATE reading_attempts SET study_date = CURRENT_DATE - 2 WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local') AND study_date >= CURRENT_DATE - 1 RETURNING id, study_date;
UPDATE vocabulary_reviews SET study_date = CURRENT_DATE - 2 WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local') AND study_date >= CURRENT_DATE - 1 RETURNING id, study_date;
INSERT INTO streak_rescues (user_id, earned_on) SELECT id, CURRENT_DATE - 9 FROM users WHERE email = 'alice@dev.local';
```

節目（昨日まで 6 日続け、今日はまだ）：

```sql
INSERT INTO reading_attempts (user_id, passage_id, status, started_at, submitted_at, study_date, elapsed_seconds, is_overtime, question_count, correct_count, time_limit_seconds)
SELECT user_id, passage_id, 'submitted', now() - (n || ' days')::interval, now() - (n || ' days')::interval, CURRENT_DATE - n, elapsed_seconds, false, question_count, correct_count, time_limit_seconds
FROM reading_attempts, generate_series(1, 6) AS n
WHERE id = (SELECT max(id) FROM reading_attempts WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local') AND status = 'submitted')
RETURNING id;
```

（今日の記録があれば、救済が効くの SQL と同じく `study_date` を動かして今日を空ける。7 日目に救済が増えるよう、`streak_rescues` テーブルの alice の行を消しておく）

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（救済の残り） | alice。「救済の数」で 2 つ | `/`・`/progress` を開き、1 行ずつ消して 1・0 でも開く | ナビ・今日のパネル・進捗の印が 2 / 1 / 0 に合う。「救済 2 / 2」。読み上げに「救済は残り 2 つ」 |
| 正常（知らせ） | alice。「救済が効く」 | `/` を開く | 「昨日はお休みにして、連続日数をつなぎました。救済は残り 0 つです」が下に重なる。レイアウトは動かない。連続学習日数は切れていない |
| 境界（1 回だけ） | 上の続き | 別のページへ移ってから `/` に戻る。再読み込み | 知らせは出ない |
| 正常（閉じる） | 上の準備をやり直し、localStorage の `tech-english:streak-rescue-notice` を消す | 「知らせを閉じる」を押す（キーボードで Tab と Enter でも） | すぐ消え、開き直しても出ない |
| 正常（救済が効いた 1 行） | 「救済が効く」の後 | 問題を提出 | 結果画面の連続日数の行の下に「学習しなかった 1 日を救済でお休みにして、連続日数をつなぎました」。`/progress` の直近 14 日で昨日が藤色の枠 |
| 正常（節目） | alice。「節目」 | 問題を提出 | 結果画面に、ルミ（動く SVG の `proud`）が浮き上がり、ルミの中心から光の粒が広がり、「7」・「7 日連続で学習しました」が重なって、2 秒以内に閉じる（画面録画）。連続日数の行の下に「連続 7 日の節目です」「連続 7 日のごほうびに、救済が 1 つ増えました」。ナビの救済が 1 つ増える |
| 境界（押して飛ばす） | 上の準備をやり直し、localStorage の `tech-english:streak-milestone` を消す | お祝いの途中で画面を押す（Esc でも） | すぐ閉じる |
| 境界（開き直し） | 上の後 | 結果画面を再読み込み | お祝いは出ない。1 行は出る |
| 境界（その日 2 回目） | 上の後 | もう 1 問提出 | お祝いも連続日数の行も出ない |
| 境界（reduced motion） | 「節目」をやり直す | OS の「視差効果を減らす」をオン | 光の粒も動きも無く、ルミ・数・文だけが 2 秒出て閉じる（画面録画） |
| 境界（単語帳） | 「節目」をやり直す | 単語帳の 1 回分を答える | ふりかえりで同じお祝いと 1 行（1 枚目の答えがその日の最初） |
| エラー（素材） | 開発ツールで `lumi-proud-motion.svg` の通信を止める | 「節目」 | ルミの場所は空くが、数・文・光の粒は出て、レイアウトが崩れない。コンソールに画像の失敗のほかの error が出ない |

データの戻し方：`DELETE FROM streak_rescues WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local')`。足した `reading_attempts` テーブルの行は控えた `id` で `DELETE`、動かした `study_date` は控えた値に戻す。localStorage の `tech-english:streak-rescue-notice` と `tech-english:streak-milestone` を消す。

参考のサービスとの比較（C-2 の「進み（ホーム・ボード）」と「結果・完了」）：

| 観点 | 参考 | この step での判定の目安 |
| --- | --- | --- |
| 連続日数と XP が常に見える | Duolingo の上部のバー（連続日数とフリーズ） | ナビに連続日数・救済の残り・XP |
| ★ 得たもの（スコア・XP・時間）が最初に分かる | Duolingo の連続日数の画面（節目の日だけ大きく） | 普段は 1 行、節目の日だけ重ねて大きく。どちらも点数と XP の後 |
| 欠けても終わらない安心（救済が効いたことが分かる） | Duolingo のフリーズの印、TryHackMe の青い印 | ホームの 1 回だけの知らせと、進捗の藤色の枠 |

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| ナビ・今日のパネル・進捗に救済の残りが出て、0・1・2 の 3 つで正しい。色だけでなく数と読み上げでも伝わる（C6） | スクリーンショット 01〜03 と読み上げの文 |
| 救済が効いた後にホームを開くと知らせが 1 回だけ出る。閉じられ、開き直すと出ない。レイアウトがずれない（C10） | D3 の「知らせ」「1 回だけ」「閉じる」 |
| 結果・ふりかえりに、救済が効いた・増えた・節目の 1 行がその日の最初の学習だけに出る | D3 の「救済が効いた 1 行」「節目」「その日 2 回目」 |
| 節目のお祝いが 2 秒以内に終わり、押す・キーで閉じる。開き直しても 2 回目は出ない（C8） | D3 の「節目」「押して飛ばす」「開き直し」 |
| reduced motion で光の粒と動きが出ない（C8） | D3 の「reduced motion」 |
| **節目のお祝いのアニメーションは必須の機能で、静止画だけでは完了にしない**（D44） | 画面録画 |
| **本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で、通常と reduced motion の両方・375px と 1280px の画面録画を PR に載せる**（D4）。長いタスクが無い（D7） | 画面録画と Performance の記録 |
| **相互レビューのエンジニアとディレクタが、自分でアプリを起動して録画して確かめた**（作者の録画を見るだけでは不可） | PR 本文の「相互レビューの記録」とディレクタの判定 |
| ★ 救済・節目を api の値だけで出し、web で判定していない（R5） | 差分に連続日数・救済の数え方が無い |
| ★ 解答中・カードをめくっている間に出していない（B8） | 解答画面と 1 回分の途中のスクリーンショット |
| ★ 表示の計算の純関数の全部の分岐にテストがある（E6） | `streak-rescue.test.ts`・`streak-rewards.test.ts`・`session-rewards.test.ts` |
| ★ Lighthouse（モバイル）で `/` が main より下がっていない（C11） | main と PR の 3 回の中央値 |

## 次の step での利用

- **M6-1（予定の保存）**: 予定の休む日を `recent_days` に出すなら、`StreakPanel` の印に「予定の休み」を足す（藤色の輪。screens.md の週の 7 つの点）。救済の日と見分けられる形にする
- **M6-3（今週の予定と実績）**: 学習カレンダー（1 年）に救済の日の印を足す。`describeRecentDays` と同じ数え方の読み上げを使う
- **M6 の週のミッション（README の未決 3）**: ミッションの達成で救済が増えるようにしたら、`describeStreakRewardLines` の「増えた」の文をミッションの文にも対応させる
- **光の粒**: step6 の `LightBurst` の見た目を直すと、この step の節目の重ね画面も同じ部品で変わる
