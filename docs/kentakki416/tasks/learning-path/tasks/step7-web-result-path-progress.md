# step7: 結果・ふりかえりにルミの反応と連続日数を出す（M2-7。完了の区画）

読解の結果画面と単語帳のふりかえりの一番上を、問題を解いた後の画面の「完了の区画」（[relaunch/design/completion-screen.md](../../../relaunch/design/completion-screen.md)）にする。step4（M2-4）が作った得たもの 3 つの札と XP の内訳の 1 行の上に、ルミの反応・見出し・一言を、下にその日の最初の学習なら「連続 N 日目」を足し、`CompletionHero` にまとめる。区画は 1.5 秒以内に出終わり、画面のどこかを押せば最後の状態まで飛ぶ。仕様は [README の「完了の画面」](../README.md#完了の画面)、決めたことは `relaunch/decisions.md` の D80 (4)〜(7)・(10)・(11)。

O16 で、ボードは文法の章の 1 本道になり、読解と単語はボードのマスを埋めなくなった（D68・D69）。そのため、この step の画面には「マスを進めました」も主要ボタン「ボードに戻る」も出さない（D69 (5)・D71 (3)）。マスの進みを出すのは文法の節の完了の区画（M3-5）と章末テストの結果（M3-6）で、どちらもこの step の `CompletionHero` を使い、マスの進みの部品（`PathProgressNote`・`BOARD_HREF`）は M3-5 が作る。

値は api の `rewards`（step1）と正答数を描くだけで、連続日数・その日の最初か・今日の単語の残りは web で判定しない（R5）。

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
| `/attempts/[id]/result` | `page.tsx`（Server）→ `ResultScreen`（Client） | 結果の列（1024px 以上は右の列、未満は本文の上）の一番上を完了の区画にする。提出の直後だけ動かす。640px〜1023px の下の張り付く区画をナビの外の区画の形（`page-bottom`）にそろえる |
| `/vocabulary/session`（ふりかえり） | `page.tsx`（Server）→ `VocabularySession` → `SessionReview`（Client） | ふりかえりの一番上を完了の区画にする。今日の単語の残りを出し、主要ボタンを「次の 8 枚へ」（残りが 0 枚なら「ホームへ」）にする |

### 呼び出す API

| メソッド / パス | 使う値 | 経路 |
| --- | --- | --- |
| `GET /api/attempt/:id` | `rewards.streak`・`correct_count`・`question_count`（今のまま） | Server Component（`attemptApi.getDetail`） |
| `POST /api/vocabulary/review` | 1 枚ごとの `rewards.streak`（step4 で `rewards` を返す） | Server Action（`reviewVocabularyCardAction`） |
| `GET /api/vocabulary/session` | **`remaining_count` を足す**（この 1 回分を答え終えた後に、今日まだ出せる枚数） | Server Component（`vocabularyApi.getSession`） |

`rewards.path.completed_tiles` は読解と単語では常に空の配列（D69 (6)）なので、この step では使わない。

今日の単語の残りを web で数えない理由：今日出せる枚数は、今日の復習の数と、新しい単語を 1 日に出す数の上限（api の `vocabulary-service`）で決まる。web が `GET /api/vocabulary/summary` の数から引き算すると、上限の決まりを web にも書くことになる（R5）。api の 1 回分を選ぶ処理は、選んだ後の残りを同じ取得の中で数えられる。

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `packages/schema/src/api-schema/vocabulary.ts` | `getVocabularySessionResponseSchema` に `remaining_count` を足す（項目を足すだけ。mobile は使わなくてよい。E1） |
| `apps/api/src/service/vocabulary-service.ts`・`controller/vocabulary/session.ts` | 1 回分を選んだ後の、今日まだ出せる枚数を返す（Repository は変えない。今ある `summarize` の今日の復習と新しい単語の数から、選んだ数を引く） |
| `apps/api/test/service/vocabulary-service/getVocabularySession.test.ts`・`apps/api/test/controller/vocabulary/session.test.ts` | 残りの枚数のテスト（今日の分が 1 回分より多い・ちょうど・少ない、入らなかった復習を数える、0 より小さくならない） |
| `apps/web/src/features/learning-reward/completion-reaction.ts`（新規） | ルミの反応（`celebrate`・`cheer`・`encourage`）・見出し・一言、連続日数と「間違えた N 問」の文 |
| `apps/web/src/features/learning-reward/completion-stats.ts` | 時間の札を数えない（`shouldCountUpStat`） |
| `apps/web/src/features/attempt/attempt-result-href.ts`（新規） | 提出の直後の結果の URL（`?from=submit`）を作る・読む |
| `apps/web/src/features/vocabulary/session-rewards.ts` | 1 回分の連続日数をまとめる関数を足す |
| `apps/web/src/components/ui/Lumi.tsx` | `LUMI_POSES` に `encourage` を足す（D80 (10)） |
| `apps/web/public/characters/lumi/lumi-encourage.svg`・`lumi-encourage-motion.svg`（新規） | デザイナ（キャラクター）の `relaunch/design/prototypes/lumi-2d/lumi-encourage.svg` を静止画として置き、動く版は M1-14 の生成のスクリプトで作る |
| `apps/web/src/app/globals.css` | 完了の区画の動き（出る・跳ねる・励ます・表情の切り替え・文が浮かぶ・光の粒）と、飛ばしたときに最後の状態にする `[data-completion-still]` |
| `apps/web/src/libs/sound-effects.ts` | 全問正解の短い 1 音（`playChime`）を足す |
| `apps/web/src/components/features/learning-reward/completion-motion.ts`（新規） | 区画の中の動きを出すか（`CompletionMotionContext`） |
| `apps/web/src/components/features/learning-reward/use-count-up.ts` | 遅らせる時間と、動かさないとき（開き直し・飛ばした後）に最後の値を返す引数を足す |
| `apps/web/src/components/features/learning-reward/CompletionStats.tsx` | 札ごとに出る時刻と数え始めをずらす（`order`）。時間の札は数えない。内訳の行を遅れて出す |
| `apps/web/src/components/features/navigation/BottomActionBar.tsx` | `page-bottom` を 1024px 未満で張り付かせる `stickyBelow="lg"` を足す |
| `apps/web/src/components/features/learning-reward/LumiReaction.tsx`（新規） | ルミの反応（足元の楕円・出る・跳ねる・励ます・光の粒） |
| `apps/web/src/components/features/learning-reward/StreakNote.tsx`（新規） | 「連続 N 日目」と明かりの点 |
| `apps/web/src/components/features/learning-reward/CompletionHero.tsx`（新規） | 完了の区画（ルミ → 見出し → 一言 → 札 → 連続日数 → 足すもの）。出る順・飛ばす・見出しへのフォーカス・効果音 |
| `apps/web/src/app/attempts/[id]/actions.ts` | 提出の後の redirect に `?from=submit` を付ける |
| `apps/web/src/app/attempts/[id]/result/page.tsx` | `searchParams.from` を `ResultScreen` に渡す |
| `apps/web/src/components/features/attempt/ResultScreen.tsx` | `CompletionHero`、「間違えた N 問の解説を見る」、印を消す、下の張り付く区画を `page-bottom` に |
| `apps/web/src/components/features/attempt/use-first-view-after-submit.ts`（新規） | 提出の直後に初めて開いたか（戻るで出し直しても 2 回目は false）と、印を消す |
| `apps/web/src/app/attempts/[id]/result/loading.tsx` | 骨組みにルミの丸・見出し・一言の箱を足す |
| `apps/web/src/app/vocabulary/session/page.tsx`・`VocabularySession.tsx` | `remaining_count` を `SessionReview` まで渡す |
| `apps/web/src/components/features/vocabulary/SessionReview.tsx` | `CompletionHero`、今日の残り、残り 0 枚のときのボタン、1280×800 で主要ボタンをファーストビューに入れる |
| `apps/web/test/features/learning-reward/completion-reaction.test.ts`（新規）・`apps/web/test/features/attempt/attempt-result-href.test.ts`（新規）・`apps/web/test/features/learning-reward/completion-stats.test.ts`・`apps/web/test/features/vocabulary/session-rewards.test.ts`（足す）・`apps/web/test/components/features/learning-reward/CompletionHero.test.tsx`（新規）・`CompletionStats.test.tsx`・`BottomActionBar.test.tsx`（足す） | テスト |
| `docs/screenshots/web-completion-hero/` | before / after と画面録画（D4） |

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| 問題を解いた後の画面（O15 (4)） | [completion-screen.md](../../../relaunch/design/completion-screen.md) の「決めたこと」「完了の区画の形」「画面ごとの中身」「ルミの反応」「出る順と時間」 | 並び・大きさ・文言・色・出る順の時刻はこの文書のとおり。録画（`prototypes/completion-screen/recordings/`）と同じ見え方になるかを並べて確かめる |
| ルミの励ます表情の切り替え | [character.md の「表情を替える（励ます）」](../../../relaunch/design/character.md#表情を替える励ます) | `oops` と `encourage` の 2 枚を重ね、1260ms の時計の 810ms（1 回目のうなずきの一番下）で切り替える。動きを減らす設定では `encourage` の静止画だけ |
| ナビの外の張り付く区画 | [design-system.md の「ナビの外の画面（画面の下端に止める）」](../../../relaunch/design/design-system.md) | 読解の結果の下の区画を #192 の `page-bottom` の形にする（上の線なし・`canvas` の地・下の安全域を覆う・ボタンは等分で主要ボタンが右） |
| 連続日数の印 | [screens.md の「全画面に共通すること」](../../../relaunch/design/screens.md#全画面に共通すること) | 炎を使わず、黄緑の明かりの点（D7） |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step4（M2-4） | `CompletionStats`・`CompletionStatCard`・`describeXpBreakdownSummary`・`use-count-up.ts`、`CardAnswer.rewards`、`session-rewards.ts` の `SessionAnswerRewards`、札の形の骨組み | 前提 |
| step1（M2-1） | `rewards.streak`（`current`・`is_first_of_day`） | 前提（マージ済み） |
| M1-12b（#192。D62 (2)） | ふりかえりの主要ボタンを 640px 未満で画面の下に張り付かせる `BottomActionBar` の `placement="page-bottom"` | 前提（区画でふりかえりの上が約 140px 高くなるので、張り付いていないと 375×667 で主要ボタンが外れる）。読解の結果の下の区画もこの形にそろえる |
| M1-14・M1-15 | 11 ポーズ（`celebrate`・`cheer`・`oops` を含む）と動く版を作るスクリプト（M1-14）、`Lumi` の `<picture>` での出し分け（M1-15） | M1-14 は前提。M1-15 の後が望ましい。先なら静止画で出て、M1-15 で動く版に替わる（`Lumi` の中だけの変更で、この step のコードは変わらない） |

ボード（M2-5）とジャンプ（M2-6）には依存しない。M1-9d（読み込み中のルミ）がこの step より後なら、M1-9d がこの step の骨組みのルミの丸の場所でルミを待たせる（D80 (1)）。

## 処理フロー

```mermaid
flowchart TB
    submit["提出（Server Action）"] -- "redirect ?from=submit" --> page["結果の page.tsx"]
    history["学習履歴から開く"] --> page
    page --> screen["ResultScreen<br/>isJustSubmitted を state に取り、印を replaceState で消す"]
    screen --> hero["CompletionHero"]
    hero --> reaction["resolveReadingReaction<br/>celebrate / cheer / encourage と見出し・一言"]
    hero --> stats["CompletionStats（M2-4 の札）"]
    hero --> streak{"rewards.streak.is_first_of_day"}
    streak -- はい --> note["StreakNote：連続 N 日目"]
    hero --> motion{"提出の直後か"}
    motion -- はい --> play["1.5 秒の出る順。押すと最後の状態まで飛ぶ。全問正解なら 1 音"]
    motion -- いいえ --> still["最初から最後の状態"]
```

### 処理の流れ

1. 提出：`submitAttemptAction` が `/attempts/{id}/result?from=submit` へ redirect する
2. 結果の `page.tsx` は `searchParams.from === "submit"`（`isJustSubmittedResult`）を `isJustSubmitted` として `ResultScreen` に渡す。`ResultScreen` は最初の描画の値を state に取り（動きの途中で変わらないように）、mount の後に `window.history.replaceState` で印を消す。再読み込み・履歴からは印が無いので動かない
3. `resolveReadingReaction` が正答の割合からルミの動き（`celebrate`・`cheer`・`encourage`）と見出し・一言を決める
4. `CompletionHero` が、ルミ → 見出し → 一言 → step4 の札と内訳の行 →（その日の最初なら）`StreakNote` →（半分未満なら）「間違えた N 問の解説を見る」の順に出す。見出しにフォーカスを移す。動くときは出る順の時刻で出し、`pointerdown`・`keydown` で最後の状態まで飛ばす。全問正解なら 420ms で 1 音鳴らす（効果音の設定で止まる）
5. ふりかえり：`resolveSessionReaction` が覚えた割合で決める。`summarizeSessionStreak` で 1 回分の連続日数を求める。区画はいつも動かす（ふりかえりは答え終えた直後にしか出ない）。保存中は連続日数を出さず、保存の後に出す
6. ふりかえりの主要ボタンは、`remaining_count` が 1 以上なら「次の N 枚へ」（N は次の 1 回分の枚数）、0 なら「ホームへ」（副はどちらも「単語帳のトップへ」）。区画の下に「今日の残り N 枚」。ボタンは 640px 以上では区画のすぐ下、640px 未満では「まだの単語」の一覧の下の張り付く区画に置く

## 画面の状態

### 読解の結果画面

| 状態 | ルミ | 見出し | 一言 | 区画に足すもの |
| --- | --- | --- | --- | --- |
| 全問正解 | `celebrate`（2 回跳ねる・光の粒）。1 音 | 全問正解 | 根拠まで正しく読めています | ― |
| 半分以上 | `cheer`（1 回跳ねる） | よく読めました | 間違えた 1 問の根拠を確かめておきましょう | ― |
| 半分未満・0 問 | `oops` からかしげてうなずき、`encourage` に替わる | おつかれさまでした | 根拠の文を見直すと、次はもっと読めます | 「間違えた 3 問の解説を見る」（押すと間違えた設問を開き、最初の 1 つへ送ってフォーカスを移す） |
| その日の最初の提出 | 上のどれか | 上のどれか | 上のどれか | 札の下に「連続 5 日目」「今日の学習を記録しました」 |
| 学習履歴から開いた・再読み込み・戻る | 反応の最後の絵（静止） | 同じ | 同じ | 動かさず最初から最後の状態。音も鳴らさない。連続日数と内訳の行の累計は出さない（「今日の学習を記録しました」と今の累計が、開いた日のことに読めるため） |

- 札（step4）：「正解」3 / 4・「得た XP」+25・「時間」6:12。読む速さとアシストの使用は区画の下に小さく（step4 のまま）。時間の札は数えず、出る時刻（480ms）から最後の値で出す（D81 (1) (g)。設計方針）
- 主要ボタンは今のまま「次の問題を解く」（M4-2 で「次の記事を選ぶ」。D69 (5)）、副は「もう一度解く」（1024px 以上は「ホームへ」も）。区画の中にボタンを置かない（上のバーと下の張り付く区画にあり、増やすと主要ボタンが 2 つに見える）

### 単語帳のふりかえり

| 覚えた | ルミ | 見出し | 一言 | 主要ボタン |
| --- | --- | --- | --- | --- |
| 全部 | `celebrate`。1 音 | 全部覚えていました | この調子で、明日の分も続けましょう | 残りが 1 枚以上なら「次の 8 枚へ」、0 枚なら「ホームへ」 |
| 半分以上 | `cheer` | 今日の単語を進めました | まだの 2 語は、明日もう一度出ます | 同上 |
| 半分未満 | `encourage`（`oops` から替わる） | おつかれさまでした | まだの 9 語は、明日もう一度出ます | 同上 |
| 保存中 | 上のどれか | 上のどれか | 上のどれか | 「保存しています…」で押せない（今のまま。残りが 0 枚のときも、保存の後に「ホームへ」に替わる）。「得た XP」の札は「…」（step4）。連続日数は保存の後に出す |

- 区画の下に今の進み具合のマス（step4）と「今日の残り 12 枚」（0 枚なら「今日の単語はこれで終わりです」）
- 副のボタンは「単語帳のトップへ」（今のまま）

## 設計方針

- **判定は api の値だけで行う**。その日の最初かは `rewards.streak.is_first_of_day`、連続日数は `rewards.streak.current`、今日の単語の残りは `remaining_count`。結果画面を開き直しても api が同じ値を返す（README の「報酬のレスポンス」）ので、表示も変わらない（R5）
- **ボードのマスは出さない**（O16・D69 (5)）。主要ボタンは今のまま 1 つ（C1）
- **ルミの反応は正答の割合で 3 つ**（D80 (4)。completion-screen.md の「ルミの反応」）。全部 `celebrate`（2 回跳ねて光の粒）、半分以上 `cheer`（1 回跳ねる）、半分未満は `oops` で首をかしげてからうなずき、1 回目のうなずきの一番下で `encourage`（握った手・やる気の眉）に替わる（励ます）。単語帳も覚えた割合で同じ 3 つにする（全部「まだ」でも跳ねて喜ぶと、ルミが結果を見ていないように見える）。文は責めない言葉にする（「不正解」「WRONG」を使わない。B5）。表情に意味があるので `alt` を付ける（M1-8 の「飾りのときは空」の例外）。重ねた `oops` の絵は `alt=""` にして読ませない
- **`encourage` のポーズはこの step で足す**（D80 (10)。M1-14 の 11 ポーズに入っていない）。`<img>` で読む SVG の中の表情は外から替えられないので、`oops` と `encourage` の 2 枚を重ねて、同じ 1260ms の時計で表示を切り替える（character.md の「表情を替える（励ます）」）。2 枚は同じ枠・同じ足の位置なので、替えても足がずれない
- **動きはルミの外側の要素にかけ、絵の中の動き（まばたき・触角など）とぶつけない**。出る動き（拡大と不透明度）は外の要素、反応（跳ねる・かしげる・うなずく）は内の要素と、別の要素にかけて `transform` を重ねる
- **出る順は 1.5 秒以内**（C8。completion-screen.md の「出る順と時間」）。ルミ 0〜1260ms、見出し 120ms〜、一言 200ms〜、札の数え上げは 240ms・360ms・480ms から 600ms ずつ、内訳の行 760ms〜、連続日数 1000ms〜。主要ボタンは最初から出ていて押せる（演出を待たせない）
- **要素の静的なスタイルを最後の状態にし、動きは `animation-fill-mode: both` で最初の状態から始める**。こうすると、動きを止める 3 つの場合（動きを減らす設定・開き直し・押して飛ばす）を、どれも `animation: none`（`motion-safe:` が付かない、または `[data-completion-still]` の中）で最後の状態にできる。表情の切り替えも、静的には `oops` を不透明度 0、`encourage` を 1 にしておく。止めた印はクラスでなく `data-completion-still` の属性にする（コンポーネントのテストで、クラス名を見ずに止まったかを確かめられる）。札は 240ms から 120ms ずつずらして浮かんで出て、出た所から数える。「間違えた N 問」は連続日数と同じ 1000ms に出す。光の粒は待つ間（420ms まで）見えないよう、keyframes の最初を不透明度 0 にする。出る時刻は `style` の `animationDelay` で渡す
- **時間の札は 0:00 から数えない**（D81 (1) (g)。#198 の H4）。時間は得たものではなく測った値で、0:00 から進むとタイマーが動いているように見える（6 分台では秒が早回しになる）。ほかの 2 つの札と同じ時刻に浮かんで出し、数は最初から最後の値（`shouldCountUpStat`）。デザイナ（画面）が不在だったので作者が決め、PR 本文に書く
- **押せば飛ぶ**：区画が動いている間、画面のどこかを押す（`pointerdown`）かキーを押すと、その時点で最後の状態まで飛ぶ。主要ボタンを押した場合は飛ばしたうえでそのまま進む（2 回押させない）。札の数は `CompletionMotionContext` で動かすかを受け、飛ばしたら最後の値を返す
- **動かすのは提出・完了の直後だけ**（D80 (7)）。読解の提出の redirect に `?from=submit` を付け、結果の画面は印があれば動かす。印は `window.history.replaceState(null, "", pathname)` で消す（Next.js の文書の形。Next.js の router に同期される）。Next.js は戻る・進むで `?from=submit` で描いた結果をキャッシュから出し直すので、印を消しても `isJustSubmitted` が true のまま来る。一度動かした挑戦の id をモジュールの変数に覚え、2 回目は動かさない（`useIsFirstViewAfterSubmit`。再読み込みで消えるが、再読み込みには印が無い）。`router.replace` は使わない（ページを取り直して `searchParams` が変わり、動きの途中で `isJustSubmitted` が false になって区画が最後の状態に飛ぶため）。ふりかえりは答え終えた直後にしか出ないので、いつも動かす。開き直した結果は、ルミも静止画（絵の中のまばたきも止める）にする
- **全問正解（単語帳は全部覚えた）のときだけ短い 1 音を鳴らす**（D80 (6)）。`libs/sound-effects.ts` の今の効果音の設定（単語帳と解答画面で共通の「効果音」の切り替え）で止まる（C9）。ルミが出終わる 420ms で鳴らす。開き直した画面では鳴らさない。`AudioContext` を始められないとき（ブラウザが音を止めている）は何もしない
- **見出しにフォーカスを移す**（`tabIndex={-1}`、輪は出さない）。読み上げで区画の見出しから読まれ、Tab で区画の下の物へ進める。スクロールはしない（`preventScroll`。区画は画面の一番上にある）
- **連続日数はその日の最初の学習だけ**出す（分析の提言の「1 日 1 回は中くらい、毎回は小さく」）。2 回目以降の完了で毎回出すと、すぐに飛ばされる表示になる
- **`StreakNote` と `CompletionHero` は M3-5・M3-6 と M2-10 も使う**部品にする。文法の節の完了と章末テストは、札（1 回目の正解・得た XP・時間）を `children` に、マスの進みと「次は」を `extra` に渡す。救済と節目（M2-10）は `StreakNote` に行を足す
- **主要ボタンは 375×667 と 1280×800 のファーストビューに入れる**（C1。D80 (11) (a)）。#192 の後の 640px 未満は、ふりかえりのボタンが画面の下端に張り付く。640px 以上は張り付かないので、「まだ」が 10 枚（辞書の長い意味の語を含む）だと 1280×800 でボタンが一覧の下に押し出される（#192 の測りで下端 874〜1191px）。**640px 以上ではボタンを区画のすぐ下（今日の残りの下）に置く**（completion-screen.md の「次の行動」の「640px 以上は区画の下」のとおり。design-system.md の「張り付かせる幅」は変えない）。640px 未満は今のまま一覧の下の張り付く区画に置く（一覧を読む間もボタンが見える）。同じボタンを 2 か所に描き、幅で片方を `display: none` にする（`order` で並びだけ替えると、Tab の順と見た目の順が食い違うため）
- **主要ボタンの言葉を、押した結果に合わせる**（D80 (11) (b)(e)。B5）。今の「もう 1 回」は、押すと「まだ」の語をやり直すように読めるが、実際は次の新しいカード（今日の復習の残りと新しい単語）が始まる（#192 の P の利用者の視点）。残りが 1 枚以上なら「次の 8 枚へ」（次の 1 回分の枚数。`VOCABULARY_SESSION_SIZE` と残りの少ない方）、0 枚なら押しても「今日の分は終わりました」の画面になるだけなので「ホームへ」（ボードの文法の次のマスと今日の記録がある）にする。残りの枚数は区画の下に出す
- **送信中・読み込み中の文言に替わっても、ボタンの並びを崩さない**（D80 (11) (e)。#192 の判定のディレクタの H）。今は「もう 1 回」を押すと「読み込んでいます…」に替わって幅が広がり、375px で 2 つのボタンが 1 コマだけ縦に並ぶ（main からある）。`page-bottom` の「2 つのときは等分（間 8px）」にして、文言で幅が変わらないようにする
- **読解の結果の下の張り付く区画を `page-bottom` にそろえる**（D80 (11) (c)。design-system.md）。今の区画は上の線がいつも出て、張り付いている間に本文を文字の途中で横切り、下の安全域も覆わない。張り付かせる幅は 1024px 未満（1024px 以上は上のバーにボタンがある）。`BottomActionBar` に `stickyBelow="lg"`（`page-bottom` だけで選べる）を足す。読み上げのバーは、区画が測って親に渡す `--bottom-action-bar-h` の上に 12px あけて止める
- ルミは完了の画面だけに出し、解答中・カードをめくっている間には出さない（B8）
- **結果画面の骨組み**（step4 の札の形）に、ルミの丸（112px、640px 以上 128px）・見出し・一言の箱を足す（C10）。連続日数の行は出ない日もあるので骨組みに箱を置かない（1 行で、出る日は札の下に入り、下を 32px 押し下げる。その日の最初の提出だけなので受け入れる）。1 秒を超えたら丸の場所でルミが待つ形は M1-9d が足す

## 対応内容

### `packages/schema/src/api-schema/vocabulary.ts`

```ts
export const getVocabularySessionResponseSchema = z.object({
  cards: z.array(
    // 今のまま
  ),
  /**
   * この 1 回分を答え終えた後に、今日まだ出せる枚数（今日の復習と、新しい単語の 1 日の上限の残り）
   */
  remaining_count: z.number().int().min(0),
})
```

api は、1 回分のカードを選ぶ処理と同じ取得の中で、選ばなかった今日の分の枚数を数えて返す。Repository は変えず、今ある `summarize`（単語帳のトップの数。今日の復習と新しい単語を、1 回分を選ぶのと同じ候補〈意味が用意できる見出し語〉で数える）を `findDueCards` と並べて呼び、`dueCount + newCount` から選んだ数を引く（数えた後に候補が増えても 0 より小さくしない）。テストは今日の分が 1 回分（10 枚）より多い・ちょうど 10 枚・少ないの 3 つと、入らなかった復習を残りに数えること。実装を壊してテストが落ちることを確かめる（E8）。

```ts
  const [dueCards, counts] = await Promise.all([
    repo.vocabularyRepository.findDueCards(userId, today, VOCABULARY_SESSION_SIZE),
    repo.vocabularyRepository.summarize(userId, today),
  ])
  const restCount = VOCABULARY_SESSION_SIZE - dueCards.length
  const newEncounters = restCount > 0 ? await repo.vocabularyRepository.findNewEncounters(userId, restCount) : []
  const remainingCount = Math.max(0, counts.dueCount + counts.newCount - dueCards.length - newEncounters.length)
```

### `apps/web/src/features/learning-reward/completion-reaction.ts`（新規）

```ts
import { VOCABULARY_SESSION_SIZE } from "@/features/vocabulary/vocabulary-session"

export type CompletionMotion = "celebrate" | "cheer" | "encourage"

export type LumiReactionContent = {
  alt: string
  heading: string
  message: string
  motion: CompletionMotion
}

/**
 * 数が 0 のときは全部できたとは言わない
 */
export const resolveCompletionMotion = ({ correctCount, totalCount }: { correctCount: number, totalCount: number }): CompletionMotion => {
  if (totalCount > 0 && correctCount === totalCount) return "celebrate"
  if (correctCount * 2 >= totalCount) return "cheer"
  return "encourage"
}

export const resolveReadingReaction = ({ correctCount, questionCount }: { correctCount: number, questionCount: number }): LumiReactionContent => {
  const motion = resolveCompletionMotion({ correctCount, totalCount: questionCount })
  switch (motion) {
  case "celebrate":
    return { alt: "全問正解して跳ねて喜ぶルミ", heading: "全問正解", message: "根拠まで正しく読めています", motion }
  case "cheer":
    return { alt: "よく読めて跳ねて喜ぶルミ", heading: "よく読めました", message: `間違えた ${questionCount - correctCount} 問の根拠を確かめておきましょう`, motion }
  case "encourage":
    return { alt: "うなずいて手を握り、励ますルミ", heading: "おつかれさまでした", message: "根拠の文を見直すと、次はもっと読めます", motion }
  }
}

export const resolveSessionReaction = ({ answerCount, rememberedCount }: { answerCount: number, rememberedCount: number }): LumiReactionContent => {
  const forgotCount = answerCount - rememberedCount
  const motion = resolveCompletionMotion({ correctCount: rememberedCount, totalCount: answerCount })
  switch (motion) {
  case "celebrate":
    return { alt: "全部覚えていて跳ねて喜ぶルミ", heading: "全部覚えていました", message: "この調子で、明日の分も続けましょう", motion }
  case "cheer":
    return { alt: "単語を進めて跳ねて喜ぶルミ", heading: "今日の単語を進めました", message: `まだの ${forgotCount} 語は、明日もう一度出ます`, motion }
  case "encourage":
    return { alt: "うなずいて手を握り、励ますルミ", heading: "おつかれさまでした", message: `まだの ${forgotCount} 語は、明日もう一度出ます`, motion }
  }
}

export const describeStreakDay = (current: number): string => `連続 ${current} 日目`

export const describeWrongAnswersLink = (wrongCount: number): string => `間違えた ${wrongCount} 問の解説を見る`

export const describeRemainingCards = (remainingCount: number): string =>
  remainingCount === 0 ? "今日の単語はこれで終わりです" : `今日の残り ${remainingCount} 枚`

/**
 * 押すと「まだ」の語ではなく次のカードが始まるので、「もう 1 回」と書かない
 */
export const describeNextSessionLabel = (remainingCount: number): string =>
  `次の ${Math.min(remainingCount, VOCABULARY_SESSION_SIZE)} 枚へ`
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

`LUMI_POSES` に `encourage` を足す（M1-14 の形のまま 1 行）。静止画 `lumi-encourage.svg` はデザイナの `relaunch/design/prototypes/lumi-2d/lumi-encourage.svg` を置き、動く版 `lumi-encourage-motion.svg` は M1-14 の生成のスクリプトで作る（手で書かない。D74 (a)）。`Lumi.test.tsx` は `LUMI_POSES` から作る形なので、足したポーズも確かめられる。

### `apps/web/src/app/globals.css`

`@theme` に完了の区画の動きを足す。どれも静的なスタイルが最後の状態で、`both` で最初の状態から始まる。時刻は completion-screen.md の「出る順と時間」と character.md の「表情を替える（励ます）」の表のとおり。

```css
@theme {
  --animate-completion-pop: completion-pop 420ms var(--ease-back) both;
  --animate-completion-hop-twice: completion-hop-twice 680ms ease-out 360ms both;
  --animate-completion-hop-once: completion-hop-once 420ms ease-out 360ms both;
  --animate-completion-tilt-nod: completion-tilt-nod 1260ms linear both;
  --animate-completion-swap-out: completion-swap-out 1260ms linear both;
  --animate-completion-swap-in: completion-swap-in 1260ms linear both;
  --animate-completion-rise: completion-rise 280ms var(--ease-out-soft) both;
  --animate-completion-spark: completion-spark 760ms var(--ease-out-soft) 420ms both;

  @keyframes completion-pop {
    from { opacity: 0; scale: 0.7; }
  }
  @keyframes completion-hop-twice {
    25% { translate: 0 -16px; }
    50% { translate: 0 0; }
    75% { translate: 0 -10px; }
  }
  @keyframes completion-hop-once {
    50% { translate: 0 -12px; }
  }
  /**
   * 足元を支点に 360〜660ms で −7° かしげて戻り、660〜1260ms に 4px のうなずきを 2 回
   */
  @keyframes completion-tilt-nod {
    28.57% { rotate: 0deg; animation-timing-function: ease-in-out; }
    40.48% { rotate: -7deg; animation-timing-function: ease-in-out; }
    52.38% { rotate: 0deg; translate: 0 0; animation-timing-function: cubic-bezier(0.4, 0, 0.6, 1); }
    64.29% { translate: 0 4px; animation-timing-function: cubic-bezier(0.4, 0, 0.6, 1); }
    76.19% { translate: 0 0; animation-timing-function: cubic-bezier(0.4, 0, 0.6, 1); }
    88.1% { translate: 0 4px; animation-timing-function: cubic-bezier(0.4, 0, 0.6, 1); }
  }
  /**
   * 1 回目のうなずきの一番下（810ms = 64.29%）で oops から encourage に替える
   */
  @keyframes completion-swap-out {
    0%, 64.28% { opacity: 1; }
    64.29%, 100% { opacity: 0; }
  }
  @keyframes completion-swap-in {
    0%, 64.28% { opacity: 0; }
    64.29%, 100% { opacity: 1; }
  }
  @keyframes completion-rise {
    from { opacity: 0; translate: 0 6px; }
  }
  /**
   * 待つ間（420ms まで）も見えないよう、最初の形を不透明度 0 にする
   */
  @keyframes completion-spark {
    0% { opacity: 0; scale: 0.4; translate: 0 0; }
    25% { opacity: 1; }
    100% { opacity: 0; scale: 1; translate: var(--spark-x) var(--spark-y); }
  }
}

/**
 * 開き直したとき・押して飛ばした後は、区画の中の動きを止めて最後の状態で出す
 */
[data-completion-still] * {
  animation: none !important;
}
```

光の粒は、最後の状態（静的なスタイル）を不透明度 0 にする（飛ばしたら消えている）。`--ease-back` が無ければ M1-2 のトークンの `ease-back` の値を使う。

### `apps/web/src/libs/sound-effects.ts`

`useSoundEffects` の戻り値に `playChime` を足す。今の `playWith`（効果音の設定がオフなら鳴らさない・`AudioContext` を作れなければ何もしない）を通す。音は黄緑の明かりが灯る印象の高めの 1 音（三角波、880Hz から 1320Hz へ 120ms で上げ、全体 0.35 秒で消える。音量の山は今の `SWISH_PEAK_GAIN` と同じくらい控えめ）。M2-6 の `playTileLight` も同じファイルに足す（同じ `playWith` を使う）。

```ts
  const playChime = useCallback(() => playWith(playCompletionChime), [playWith])

  return { isEnabled, playChime, playChoice, playFlip, toggle }
```

### `apps/web/src/components/features/learning-reward/completion-motion.ts`（新規）

```ts
"use client"

import { createContext, useContext } from "react"

/**
 * 完了の区画の中の動きを出すか。区画の外（step4 の札だけで使うとき）は出す
 */
export const CompletionMotionContext = createContext(true)

export const useIsCompletionAnimated = (): boolean => useContext(CompletionMotionContext)
```

### `apps/web/src/components/features/learning-reward/use-count-up.ts`

step4 のフックに、数え始めを遅らせる時間と、動かさないときの引数を足す。

```ts
export function useCountUp(target: number, { delayMs = 0, isAnimated = true }: { delayMs?: number, isAnimated?: boolean } = {}): number {
  const isReducedMotion = usePrefersReducedMotion()
  const isCounting = isAnimated && !isReducedMotion
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!isCounting) return
    let frame = 0
    const startedAt = performance.now() + delayMs
    const step = (now: number) => {
      const next = calculateCountUpValue({ durationMs: COUNT_UP_DURATION_MS, elapsedMs: now - startedAt, target })
      setValue(next)
      if (next < target) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [delayMs, isCounting, target])

  return isCounting ? value : target
}
```

### `apps/web/src/components/features/learning-reward/CompletionStats.tsx`

札に `order`（0〜2）を足し、出る時刻と数え始めを 240ms から 120ms ずつずらす。時間の札は数えない。内訳の行は 760ms から出す。

```tsx
const FIRST_CARD_DELAY_MS = 240
const CARD_STAGGER_MS = 120
const FOOTNOTE_DELAY_MS = 760
```

```tsx
  const isAnimated = useIsCompletionAnimated()
  const delayMs = FIRST_CARD_DELAY_MS + order * CARD_STAGGER_MS
  const shownValue = useCountUp(isPending ? 0 : value, { delayMs, isAnimated: isAnimated && shouldCountUpStat(format) })

  return (
    <div className="… motion-safe:animate-completion-rise" style={{ animationDelay: `${delayMs}ms` }}>
```

```tsx
      <p className={`mt-3 text-center text-xs text-fg-muted motion-safe:animate-completion-rise ${RESERVED_LINE_CLASS}`} style={{ animationDelay: `${FOOTNOTE_DELAY_MS}ms` }}>{footnote}</p>
```

`completion-stats.ts` に足す：

```ts
/**
 * 時間は 0:00 から数えるとタイマーが動いているように見えるので、数えずに最後の値で出す
 */
export const shouldCountUpStat = (format: CompletionStatFormat): boolean => format !== "duration"
```

step4 の呼び出し（`ResultScreen`・`SessionReview`）に `order={0}`・`order={1}`・`order={2}` を足す。

### `apps/web/src/components/features/learning-reward/LumiReaction.tsx`（新規）

```tsx
import { Lumi } from "@/components/ui/Lumi"
import type { CompletionMotion, LumiReactionContent } from "@/features/learning-reward/completion-reaction"
import { defineClassNames } from "@/libs/class-names"

const REACTION_CLASS: Record<CompletionMotion, string> = defineClassNames({
  celebrate: "motion-safe:animate-completion-hop-twice",
  cheer: "motion-safe:animate-completion-hop-once",
  encourage: "motion-safe:animate-completion-tilt-nod",
})

/**
 * 黄緑と藤色を交互に、6 つの光の粒を 64px 外へ散らす
 */
const SPARKS = [
  { color: "bg-primary", x: "0px", y: "-64px" },
  { color: "bg-select", x: "55px", y: "-32px" },
  { color: "bg-primary", x: "55px", y: "32px" },
  { color: "bg-select", x: "0px", y: "64px" },
  { color: "bg-primary", x: "-55px", y: "32px" },
  { color: "bg-select", x: "-55px", y: "-32px" },
]

/**
 * 出る動きは外の要素、反応（跳ねる・かしげる・うなずく）は内の要素にかけて重ねる
 */
export function LumiReaction({ isAnimated, reaction }: { isAnimated: boolean, reaction: LumiReactionContent }) {
  return (
    <div className="relative mx-auto size-28 motion-safe:animate-completion-pop sm:size-32">
      <span aria-hidden className="absolute inset-x-[18%] bottom-0 h-[12%] rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--color-primary)_22%,transparent),transparent)]" />
      {/* 足元（240 の枠の y = 208）を支点にかしげる */}
      <div className={`relative size-full origin-[50%_86.67%] ${REACTION_CLASS[reaction.motion]}`}>
        {/* 困った顔は 810ms しか見えないので静止画にし、動くルミを 1 体にする（M1-15 の決まり） */}
        {reaction.motion === "encourage" ? (
          <>
            <Lumi isEager alt="" className="absolute inset-0 size-full opacity-0 motion-safe:animate-completion-swap-out" isAnimated={false} pose="oops" size={128} />
            <Lumi isEager alt={reaction.alt} className="absolute inset-0 size-full motion-safe:animate-completion-swap-in" isAnimated={isAnimated} pose="encourage" size={128} />
          </>
        ) : (
          <Lumi isEager alt={reaction.alt} className="size-full" isAnimated={isAnimated} pose={reaction.motion} size={128} />
        )}
      </div>
      {reaction.motion === "celebrate" && SPARKS.map(spark => (
        <span
          key={`${spark.x}${spark.y}`}
          aria-hidden
          className={`absolute top-1/2 left-1/2 size-1.5 rounded-full opacity-0 ${spark.color} motion-safe:animate-completion-spark`}
          style={{ "--spark-x": spark.x, "--spark-y": spark.y } as React.CSSProperties}
        />
      ))}
    </div>
  )
}
```

`isAnimated` は区画の `isAnimated`（開き直した結果は false で静止画）。完了の区画は長い文を読む画面ではない（B9 の対象外）。区画はファーストビューにあるので `isEager` で読む。

### `apps/web/src/components/features/learning-reward/StreakNote.tsx`（新規）

明かりの点が灯る時刻は、置く側が `--completion-delay` で決める（区画の中では 1000ms）。

```tsx
import { describeStreakDay } from "@/features/learning-reward/completion-reaction"

export function StreakNote({ days }: { days: number }) {
  return (
    <p className="flex items-center gap-2 text-sm text-fg">
      <span aria-hidden className="size-2.5 rounded-full bg-primary shadow-glow-primary-sm motion-safe:animate-lamp-on" style={{ animationDelay: "var(--completion-delay, 0ms)" }} />
      <span className="font-display text-base font-extrabold tabular-nums">{describeStreakDay(days)}</span>
      <span className="text-xs text-fg-muted">今日の学習を記録しました</span>
    </p>
  )
}
```

### `apps/web/src/components/features/learning-reward/CompletionHero.tsx`（新規）

```tsx
"use client"

import { type ReactNode, useEffect, useId, useRef, useState } from "react"

import { describeWrongAnswersLink, type LumiReactionContent } from "@/features/learning-reward/completion-reaction"
import { useSoundEffects } from "@/libs/sound-effects"

import { CompletionMotionContext } from "./completion-motion"
import { LumiReaction } from "./LumiReaction"
import { StreakNote } from "./StreakNote"

/**
 * 出る順の全部が終わる時刻（C8 の 1.5 秒）。ここで飛ばす待ちをやめる
 */
const COMPLETION_DURATION_MS = 1500

/**
 * ルミが出終わる時刻に鳴らす
 */
const CHIME_DELAY_MS = 420

export function CompletionHero({
  children,
  extra,
  hasChime,
  isAnimated,
  reaction,
  streakDays,
  wrongAnswers,
}: {
  /**
   * 得たもの 3 つの札（step4 の CompletionStats）
   */
  children: ReactNode
  /**
   * 文法のマスの進みと「次は」（M3-5・M3-6）
   */
  extra?: ReactNode
  hasChime: boolean
  isAnimated: boolean
  reaction: LumiReactionContent
  streakDays: number | null
  wrongAnswers: { count: number, onShow: () => void } | null
}) {
  const headingId = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [isFinished, setIsFinished] = useState(false)
  const { playChime } = useSoundEffects()
  const isMoving = isAnimated && !isFinished

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (!isAnimated || !hasChime) return
    const timer = window.setTimeout(playChime, CHIME_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [hasChime, isAnimated, playChime])

  /**
   * 押した・キーを押した時点で最後の状態まで飛ばす。主要ボタンを押したときも、飛ばしたうえでそのまま進む
   */
  useEffect(() => {
    if (!isMoving) return
    const finish = () => setIsFinished(true)
    window.addEventListener("pointerdown", finish)
    window.addEventListener("keydown", finish)
    const timer = window.setTimeout(finish, COMPLETION_DURATION_MS)
    return () => {
      window.removeEventListener("pointerdown", finish)
      window.removeEventListener("keydown", finish)
      window.clearTimeout(timer)
    }
  }, [isMoving])

  return (
    <CompletionMotionContext value={isMoving}>
      <section aria-labelledby={headingId} className="text-center" data-completion-still={isMoving ? undefined : ""}>
        <LumiReaction isAnimated={isAnimated} reaction={reaction} />
        <h2
          ref={headingRef}
          className="mt-3 font-display text-[26px] leading-tight font-extrabold text-fg outline-none motion-safe:animate-completion-rise [animation-delay:120ms]"
          id={headingId}
          tabIndex={-1}
        >
          {reaction.heading}
        </h2>
        <p className="mt-1 text-sm text-fg-muted motion-safe:animate-completion-rise [animation-delay:200ms]">{reaction.message}</p>
        <div className="mt-5 text-left">{children}</div>
        {streakDays !== null && (
          <div className="mt-3 flex justify-center motion-safe:animate-completion-rise [--completion-delay:1000ms] [animation-delay:1000ms]">
            <StreakNote days={streakDays} />
          </div>
        )}
        {/* 「間違えた N 問」は連続日数と同じ 1000ms に浮かんで出す（style の animationDelay） */}
        {wrongAnswers !== null && (
          <button
            className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-fg underline decoration-line-strong underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            onClick={wrongAnswers.onShow}
            type="button"
          >
            {describeWrongAnswersLink(wrongAnswers.count)}
          </button>
        )}
        {extra}
      </section>
    </CompletionMotionContext>
  )
}
```

区画の幅は置く側が決める（読解の結果は右の列の幅、ふりかえりは本文の列）。見出しの書体は Rubik 800（日本語は Plex Sans JP に落ちる）。

### `apps/web/src/app/attempts/[id]/actions.ts`

```ts
  redirect(`/attempts/${parsedId.data.id}/result?from=submit`)
```

### `apps/web/src/app/attempts/[id]/result/page.tsx`

```tsx
type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ from?: string }>
}
```

```tsx
export default async function AttemptResultPage({ params, searchParams }: Props) {
  const [{ id }, { from }] = await Promise.all([params, searchParams])
```

```tsx
        <ResultScreen isJustSubmitted={from === "submit"} result={attempt} xpTotal={stats?.xp.total ?? null} />
```

### `apps/web/src/components/features/attempt/ResultScreen.tsx`

```tsx
import { CompletionHero } from "@/components/features/learning-reward/CompletionHero"
import { resolveReadingReaction } from "@/features/learning-reward/completion-reaction"
```

```tsx
export function ResultScreen({ isJustSubmitted, result, xpTotal }: { isJustSubmitted: boolean, result: SubmittedAttempt, xpTotal: number | null }) {
```

```tsx
  /**
   * 最初の描画の値を使う。印を消した後に props が変わっても、動きの途中で止めない
   */
  const isFirstViewAfterSubmit = useIsFirstViewAfterSubmit(result.id, isJustSubmitted)
  const reaction = resolveReadingReaction({ correctCount: result.correct_count, questionCount: result.question_count })
  const streakDays = isFirstViewAfterSubmit && result.rewards.streak.is_first_of_day ? result.rewards.streak.current : null
  const wrongQuestions = questions.filter(question => !question.is_correct)

  /**
   * フォーカスを先に移す。後にすると、下の張り付く区画がフォーカスした要素を区画の上へ送るスクロールで、設問へ送るスクロールが止まるため
   */
  const showWrongAnswers = () => {
    setOpenQuestionIds(current => new Set([...current, ...wrongQuestions.map(question => question.id)]))
    const [first] = wrongQuestions
    if (!first) return
    window.requestAnimationFrame(() => {
      const target = document.getElementById(`question-${first.id}`)
      target?.querySelector("button")?.focus({ preventScroll: true })
      target?.scrollIntoView({ behavior: readPrefersReducedMotion() ? "instant" : "smooth", block: "start" })
    })
  }
```

step4 の結果の区画の `CompletionStats` を `CompletionHero` で包む。設問ごとの `<article>` に `id={`question-${question.id}`}` と `scroll-mt-14 lg:scroll-mt-0`（1024px 未満は上の張り付くバー〈56px〉の分。1024px 以上は右の列の中でスクロールする）を足す。

```tsx
            <CompletionHero
              hasChime={reaction.motion === "celebrate"}
              isAnimated={isFirstViewAfterSubmit}
              reaction={reaction}
              streakDays={streakDays}
              wrongAnswers={reaction.motion === "encourage" ? { count: wrongQuestions.length, onShow: showWrongAnswers } : null}
            >
              {/**
                * 学習履歴から開いた古い結果では、今の累計が「この提出の後の累計」と読めるので出さない
                */}
              <CompletionStats footnote={describeXpBreakdownSummary({ breakdown: result.rewards.xp.breakdown, total: isFirstViewAfterSubmit ? xpTotal : null })}>
                {/* step4 の 3 つの札に order={0}・{1}・{2} を足す */}
              </CompletionStats>
            </CompletionHero>
```

1024px 未満の下の張り付く区画（今の `sticky bottom-0 z-10 flex gap-2 border-t border-line bg-surface/95 p-3 lg:hidden`）を、#192 の `BottomActionBar` の `placement="page-bottom"` に替える（上の線なし・`canvas` の地・下の安全域を覆う・張り付いている間だけ淡い地）。張り付かせる幅は 1024px 未満（`stickyBelow="lg"`）。ボタンは等分（`grid auto-cols-[minmax(0,1fr)] grid-flow-col`）で、主要ボタン「次の問題を解く」を右、副「もう一度解く」を左にする（今の並び）。開始確認・設定・ふりかえりの見た目は変えない。

```tsx
      <BottomActionBar className="grid auto-cols-[minmax(0,1fr)] grid-flow-col gap-2 px-3 lg:hidden" placement="page-bottom" stickyBelow="lg">
        {retryHref !== null && <ButtonLink isBlock href={retryHref} variant="secondary">もう一度解く</ButtonLink>}
        <ButtonLink isBlock href="/passages/random">次の問題を解く</ButtonLink>
      </BottomActionBar>
```

`BottomActionBar` の props は、`card-above-tab` のときは `stickyBelow` に `"sm"` だけを選べる形（`{ placement?: "card-above-tab", stickyBelow?: "sm" } | { placement: "page-bottom", stickyBelow?: "lg" | "sm" }`）にする（`card-above-tab` が止まる下のタブは 640px 未満にしか無い）。読み上げのバーは `bottom-[calc(var(--bottom-action-bar-h,73px)+12px)] lg:bottom-0` にする。

### `apps/web/src/app/attempts/[id]/result/loading.tsx`

step4 の札の骨組みの上に、ルミの丸・見出し・一言の箱を足す。

```tsx
            <div className="flex flex-col items-center">
              <Skeleton className="size-28 sm:size-32" radius="full" />
              <Skeleton className="mt-3 h-[33px] w-40" />
              <Skeleton className="mt-1 h-5 w-64 max-w-full" />
            </div>
```

M1-9d は、この丸を 1 秒でルミ（`fly`）に替える（D80 (1)）。

### `apps/web/src/app/vocabulary/session/page.tsx`・`VocabularySession.tsx`

`session.remaining_count` を `VocabularySession` の `todayRemainingCount` に渡し、そのまま `SessionReview` に渡す（`FlashCard` の `remainingCount`〈この 1 回分の残りのカード〉と取り違えない名前にする）。

### `apps/web/src/components/features/vocabulary/SessionReview.tsx`

```tsx
import { CompletionHero } from "@/components/features/learning-reward/CompletionHero"
import { describeNextSessionLabel, describeRemainingCards, resolveSessionReaction } from "@/features/learning-reward/completion-reaction"
import { summarizeSessionStreak, summarizeSessionXp } from "@/features/vocabulary/session-rewards"
```

```tsx
  const reaction = resolveSessionReaction({ answerCount: answers.length, rememberedCount })
  const streak = isSaving ? null : summarizeSessionStreak(answers)
  const streakDays = streak?.isFirstOfDay ? streak.current : null
```

今の見出し「ふりかえり」（`h1`）は残し（ページの見出し）、step4 の札を `CompletionHero` で包む。単語帳には設問の解説が無いので「間違えた N 問」は出さない（まだの単語の一覧が区画の下にある）。

```tsx
      <div className="mt-4">
        <CompletionHero
          hasChime={reaction.motion === "celebrate"}
          isAnimated
          reaction={reaction}
          streakDays={streakDays}
          wrongAnswers={null}
        >
          <CompletionStats footnote={/* step4 のまま */}>
            {/* step4 の 3 つの札に order={0}・{1}・{2} を足す */}
          </CompletionStats>
        </CompletionHero>
      </div>
      <div className="mt-3 flex justify-center"><ProgressSquares answers={answers} total={answers.length} /></div>
      <p className="mt-2 text-center text-xs text-fg-muted">{describeRemainingCards(todayRemainingCount)}</p>
```

ボタン（`SessionReviewActions`）：

```tsx
      <ButtonLink isBlock href="/vocabulary" variant="secondary">単語帳のトップへ</ButtonLink>
      {todayRemainingCount === 0 ? (
        <ButtonLink isBlock href="/">ホームへ</ButtonLink>
      ) : (
        <Button isBlock isBusy={isSaving || isRefreshing} onClick={onNext}>
          {isSaving ? "保存しています…" : isRefreshing ? "読み込んでいます…" : describeNextSessionLabel(todayRemainingCount)}
        </Button>
      )}
```

ボタンは等分（`grid grid-cols-2 gap-2`）で、主要ボタンを右、副を左に置く（`page-bottom` の並び）。640px 以上は今日の残りのすぐ下（`<div className="mt-6 grid grid-cols-2 gap-2 max-sm:hidden">`）、640px 未満は今の `BottomActionBar`（`page-bottom`、`sm:hidden`）に同じボタンを置く（設計方針）。375px で「読み込んでいます…」に替わっても、ボタンの幅は 167.5px のままで文字が収まる。

## 動作確認

### テスト

#### `apps/web/test/features/learning-reward/completion-reaction.test.ts`（新規）

```ts
import {
  describeNextSessionLabel,
  describeRemainingCards,
  describeStreakDay,
  describeWrongAnswersLink,
  resolveCompletionMotion,
  resolveReadingReaction,
  resolveSessionReaction,
} from "@/features/learning-reward/completion-reaction"

describe("resolveCompletionMotion", () => {
  describe("正常系", () => {
    it("全部は celebrate、ちょうど半分と半分より上は cheer、半分未満は encourage", () => {
      expect(resolveCompletionMotion({ correctCount: 4, totalCount: 4 })).toBe("celebrate")
      expect(resolveCompletionMotion({ correctCount: 2, totalCount: 4 })).toBe("cheer")
      expect(resolveCompletionMotion({ correctCount: 3, totalCount: 5 })).toBe("cheer")
      expect(resolveCompletionMotion({ correctCount: 1, totalCount: 4 })).toBe("encourage")
    })
  })

  describe("異常系", () => {
    it("0 問正解は encourage", () => {
      expect(resolveCompletionMotion({ correctCount: 0, totalCount: 4 })).toBe("encourage")
    })

    it("数が 0 なら全部できたとは言わない", () => {
      expect(resolveCompletionMotion({ correctCount: 0, totalCount: 0 })).toBe("cheer")
    })
  })
})

describe("resolveReadingReaction", () => {
  describe("正常系", () => {
    it("見出しと一言が結果の 3 つで替わる", () => {
      expect(resolveReadingReaction({ correctCount: 4, questionCount: 4 })).toEqual(expect.objectContaining({ heading: "全問正解", message: "根拠まで正しく読めています" }))
      expect(resolveReadingReaction({ correctCount: 3, questionCount: 4 })).toEqual(expect.objectContaining({ heading: "よく読めました", message: "間違えた 1 問の根拠を確かめておきましょう" }))
      expect(resolveReadingReaction({ correctCount: 1, questionCount: 4 })).toEqual(expect.objectContaining({ heading: "おつかれさまでした", motion: "encourage" }))
    })

    it("どの反応にも代替テキストがあり、責める言葉が無い", () => {
      for (const correctCount of [0, 2, 4]) {
        const reaction = resolveReadingReaction({ correctCount, questionCount: 4 })
        expect(reaction.alt).not.toBe("")
        expect(`${reaction.heading}${reaction.message}`).not.toMatch(/不正解|WRONG|残念/)
      }
    })
  })
})

describe("resolveSessionReaction", () => {
  describe("正常系", () => {
    it("覚えた割合で 3 つに分け、まだの数を文に入れる", () => {
      expect(resolveSessionReaction({ answerCount: 10, rememberedCount: 10 })).toEqual(expect.objectContaining({ heading: "全部覚えていました", motion: "celebrate" }))
      expect(resolveSessionReaction({ answerCount: 10, rememberedCount: 8 })).toEqual(expect.objectContaining({ message: "まだの 2 語は、明日もう一度出ます", motion: "cheer" }))
      expect(resolveSessionReaction({ answerCount: 10, rememberedCount: 1 })).toEqual(expect.objectContaining({ heading: "おつかれさまでした", motion: "encourage" }))
    })
  })

  describe("異常系", () => {
    it("全部「まだ」でも喜ばない", () => {
      expect(resolveSessionReaction({ answerCount: 10, rememberedCount: 0 }).motion).toBe("encourage")
    })
  })
})

describe("文", () => {
  describe("正常系", () => {
    it("数字と単位の間に半角スペース", () => {
      expect(describeStreakDay(5)).toBe("連続 5 日目")
      expect(describeWrongAnswersLink(3)).toBe("間違えた 3 問の解説を見る")
      expect(describeRemainingCards(12)).toBe("今日の残り 12 枚")
    })
  })

  describe("異常系", () => {
    it("残りが 0 枚なら終わりと書く", () => {
      expect(describeRemainingCards(0)).toBe("今日の単語はこれで終わりです")
    })

    it("次の 1 回分は残りと 1 回分の枚数の少ない方", () => {
      expect(describeNextSessionLabel(8)).toBe("次の 8 枚へ")
      expect(describeNextSessionLabel(25)).toBe("次の 10 枚へ")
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

#### `apps/web/test/components/features/learning-reward/CompletionHero.test.tsx`（新規）

`useSoundEffects` を mock し、fake timers で確かめる。

| テスト | 確かめること |
| --- | --- |
| 動かさないとき | `isAnimated={false}` で区画に `data-completion-still` が付き、札の数が最初から最後の値。音を鳴らさない |
| 押して飛ばす | `isAnimated` で出し、`pointerdown` を送ると `data-completion-still` が付き、札の数が最後の値になる。キーを押しても同じ |
| 1.5 秒で止まる | 1500ms 進めると `data-completion-still` が付く（待ちの listener を外す） |
| 音 | `hasChime` と `isAnimated` のときだけ、420ms 後に `playChime` を 1 回呼ぶ |
| フォーカス | 出した直後に見出しにフォーカスがある |
| 「間違えた N 問」 | `wrongAnswers` があるときだけ出て、押すと `onShow` を呼ぶ |

### コマンド

```bash
pnpm lint:fix
pnpm --filter @repo/api-schema build
pnpm --filter api test
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
pnpm typecheck
```

- `pnpm typecheck` で mobile も通ること（項目を足すだけ。E1・B7）
- `verify-web-page` skill で結果画面（全問正解・半分以上・半分未満）とふりかえりを開き、`/sign-in` に飛ばされていない・コンソールの error が 0 件・主要ボタンが 1 つであること（D1）

before / after を `docs/screenshots/web-completion-hero/{before,after}-{番号}-{状態}-{1280,375}.png` に撮る。

| 番号 | 状態 | 作り方 |
| --- | --- | --- |
| 01 | 結果・全問正解・その日の最初 | alice（下の「準備」の後）。問題を全問正解で提出 |
| 02 | 結果・半分以上・その日 2 回目 | 01 の直後に別の問題を 3/4 で提出 |
| 03 | 結果・半分未満 | 1/4 で提出。「間違えた 3 問の解説を見る」を押した後も撮る |
| 04 | 結果・学習履歴から開いた | 01 を学習履歴から開く（動かない） |
| 05 | ふりかえり・全部覚えた・その日の最初 | 準備の後に、単語帳の 1 回分を全部「覚えた」で答える |
| 06 | ふりかえり・半分未満 | 全部「まだ」で答える |
| 07 | ふりかえり・残り 0 枚 | 今日の分を答え切る最後の 1 回分 |
| 08 | ふりかえり・「まだ」10 枚（辞書の長い意味の語を含む） | 375×667 と 1280×800。主要ボタンがファーストビューに入る |
| 09 | 結果・640〜1023px の下の区画 | 768px で、張り付いている間と一番下までスクロールしたとき |

画面録画（品質ゲートの D4・D44）：**本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で**、01・03・05・06 を、通常と reduced motion（OS の「視差効果を減らす」）の両方、375px と 1280px で録画し（mp4 / webm / GIF）、`docs/screenshots/web-completion-hero/` に置く。ルミの反応（跳ねる・励ます表情の切り替え）・札の数え上げ・連続日数の明かりの点と、途中で押して最後の状態まで飛ぶところを入れる。デザイナの録画（`relaunch/design/prototypes/completion-screen/recordings/`）と並べて見比べる。**相互レビューのエンジニアとディレクタも、自分でアプリを起動して録画して確かめる**（作者の録画を見るだけでは不可）。

### D3 のシナリオ

準備：alice の今日の記録を昨日に動かし、「その日の最初」を作る（戻し方は下）。

```sql
UPDATE reading_attempts SET study_date = study_date - 1 WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local') AND study_date = CURRENT_DATE RETURNING id;
UPDATE vocabulary_reviews SET study_date = study_date - 1 WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local') AND study_date = CURRENT_DATE RETURNING id;
```

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（読解・全問正解・その日の最初） | alice。準備の後 | 問題を全問正解で提出 | ルミ `celebrate` が 2 回跳ね、光の粒が散る。見出し「全問正解」、一言「根拠まで正しく読めています」、札の下に「連続 N 日目」。効果音がオンなら 1 音。1.5 秒以内に出終わる。「マスを進めました」と「ボードに戻る」は出ない。主要ボタンは「次の問題を解く」の 1 つ |
| 正常（読解・半分以上・2 回目） | 上の直後 | 別の問題を 3/4 で提出 | ルミ `cheer`、「よく読めました」「間違えた 1 問の根拠を確かめておきましょう」。連続日数は出ない。音は鳴らない |
| 正常（読解・半分未満） | 上の直後 | 1/4 で提出 | ルミ `oops` がかしげてうなずき、1 回目のうなずきの一番下で `encourage` に替わる。「おつかれさまでした」。「間違えた 3 問の解説を見る」を押すと、間違えた設問が開いて最初の 1 つへ送られ、その設問のボタンにフォーカスが移る |
| 正常（ふりかえり・その日の最初） | alice。準備の後（単語の復習がある） | 単語帳の 1 回分を全部「覚えた」で答える | ルミ `celebrate`、「全部覚えていました」、「連続 N 日目」、「今日の残り N 枚」、主要ボタン「次の N 枚へ」。押すと次のカードが始まる |
| 境界（押して飛ばす） | 上の正常のどれか | 区画が動いている間に画面を押す（またはキーを押す） | その時点で最後の状態（反応の最後の絵・札の最後の値・連続日数）になる。主要ボタンを押したときは、そのまま次の画面へ進む |
| 境界（開き直し） | 正常の 1 つめの結果画面 | 再読み込み、学習履歴から開く | 動かず、最初から最後の状態。音も鳴らない。URL に `?from=submit` が残っていない |
| 境界（効果音オフ） | 解答画面か単語帳で効果音をオフにする | 全問正解で提出 | 音が鳴らない |
| 境界（残り 0 枚） | alice。今日の分の最後の 1 回分 | 答え切る | 「今日の単語はこれで終わりです」、主要ボタン「ホームへ」、副「単語帳のトップへ」 |
| 境界（ファーストビュー） | ふりかえり、まだの単語が 10 個（辞書の長い意味の語を含む） | 375×667 と 1280×800 で開く | 主要ボタンがスクロールせずに押せる（C1） |
| 境界（reduced motion） | 01・03・05 の状態 | OS の「視差効果を減らす」をオン | ルミは反応の最後の絵の静止画（半分未満は `encourage`）、光の粒なし、見出し・札・連続日数は最初から出ていて、数は最初から最後の値 |
| エラー（保存の失敗） | 開発ツールで最後のカードの Server Action を止める | ふりかえり | 「保存できなかったカードが 1 枚あります」の帯。連続日数の行は、保存できた答えのどれかがその日の最初なら出る |

データの戻し方：準備で昨日に動かした行は、控えた `id` に `SET study_date = study_date + 1` で戻す。確認で足した提出と答えは、自分の worktree の dev DB を作り直して消す。

利用者の視点（H。D3 のシナリオを bob と alice で通す）：

| 観点 | 確かめること |
| --- | --- |
| (1) 操作が簡単で使いやすいか | 提出の直後に、ルミ・見出し・得たもの・主要ボタンがファーストビューにまとまる。演出を待たずに主要ボタンを押せる |
| (2) ちゃんと学習できるか | 点が低いときに「間違えた N 問の解説を見る」から解説へ 1 回で行ける。単語帳の残りが分かる |
| (3) 学習意欲がわくか | 点が低いときのルミが、笑ったり跳ねたりせず、うなずいて励ましているように見える（ばかにされたと感じない）。全問正解の音が小さく心地よい |

参考のサービスとの比較（C-2 の「結果・完了」）：

| 観点 | 参考 | この step での判定の目安 |
| --- | --- | --- |
| ★ 得たもの（スコア・XP・時間）が最初に分かる | Duolingo のレッスンの完了（キャラクター + XP・時間・正答率の 3 枚のカード）、TryHackMe のルームの完了 | ルミ・見出しの下に 3 つの札（step4）が並び、375px と 1280px のファーストビューに入る |
| ★ 次の行動が 1 つ（主要ボタン）に決まっている | 同上（Duolingo は「続ける」の 1 つ） | 主要ボタンは 1 つ（結果は「次の問題を解く」、ふりかえりは「次の N 枚へ」か「ホームへ」） |
| 解説・間違いに戻れる | HTB Academy の答え合わせ | 低い点では「間違えた N 問の解説を見る」、設問ごとの解説は今のまま |
| キャラクターの反応が結果に合っている | Duolingo の完了の画面のキャラクター | 全問正解・半分以上・半分未満で、絵と動きと文が替わる（スクリーンショット 01〜03・05・06） |

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 全問正解・半分以上・半分未満・0 問と、単語帳の全部覚えた・半分以上・半分未満で、ルミの反応・見出し・一言が仕様どおり。その日の最初の学習とそうでないときで「連続 N 日目」が出る・出ない | D3 の「正常」、スクリーンショット 01〜06、`completion-reaction.test.ts` |
| 半分未満のとき、`oops` から 1 回目のうなずきの一番下で `encourage` に替わり、足の位置がずれない。動きを減らす設定では `encourage` の静止画だけ（D80 (10)） | 録画をコマ送りで見る |
| 出る順が 1.5 秒以内で、主要ボタンは最初から押せ、押すと最後の状態まで飛ぶ（C8） | 録画、`CompletionHero.test.tsx` |
| 提出の直後だけ動き、学習履歴から開いた・再読み込みでは動かない。音も鳴らない（D80 (7)） | D3 の「境界（開き直し）」、スクリーンショット 04 |
| 全問正解（単語帳は全部覚えた）のときだけ 1 音鳴り、効果音の設定で止まる（D80 (6)。C9） | D3 の「境界（効果音オフ）」、`CompletionHero.test.tsx` |
| 低い点のとき「間違えた N 問の解説を見る」で間違えた設問が開き、そこへ送られる | D3 の「正常（読解・半分未満）」 |
| 「マスを進めました」と「ボードに戻る」を出していない（O16・D69 (5)） | スクリーンショット 01〜07 |
| ★ 主要ボタンが 1 つで、375×667 と 1280×800 のファーストビューに入る。ふりかえりで「まだ」が 10 枚（辞書の長い意味の語を含む）のときも（C1。D80 (11) (a)） | スクリーンショット 08 と D3 の「境界（ファーストビュー）」 |
| ふりかえりに今日の残りの枚数が出て、主要ボタンの言葉が押した結果に合う（残りがあれば「次の N 枚へ」、0 枚なら「ホームへ」。B5。D80 (11) (b)(e)） | スクリーンショット 05・07、api の `remaining_count` のテスト（直す前に落ちることを確かめた。E8）、`completion-reaction.test.ts` |
| 送信中・読み込み中の文言に替わっても、375px で 2 つのボタンが縦に並ばない（等分。D80 (11) (e)） | 「次の N 枚へ」を押した直後の録画をコマ送りで見る |
| 学習履歴から古い結果を開いたときは、内訳の行に累計を出さない（`?from=submit` があるときだけ。今の累計が「この提出の後の累計」と読めるため。D81 (1) (c)） | D3 の「境界（開き直し）」で、累計の括弧が出ないこと |
| 結果の「時間」の札が、0:00 から数え上がってタイマーに見えない（時間の札は数えず、出る時刻から最後の値で出す。#198 の H4。D81 (1) (g)） | 提出の直後の録画、`completion-stats.test.ts`・`CompletionStats.test.tsx` |
| 読解の結果の 640〜1023px の下の区画が `page-bottom` の形（上の線なし・下の安全域を覆う）（D80 (11) (c)） | スクリーンショット 09 |
| ★ ルミの反応に代替テキストがある。責める文言が無い（B5） | スクリーンショット 01〜06、`completion-reaction.test.ts` |
| ★ ルミ・XP を解答中・カードをめくっている間に出していない（B8） | 解答画面と 1 回分の途中のスクリーンショット |
| ★ 表示の計算の純関数の全部の分岐にテストがある（E6） | `completion-reaction.test.ts`・`session-rewards.test.ts` |
| ★ 読み込み後にレイアウトがずれない（C10） | 結果画面の骨組みと読み込み後で、ルミの丸・見出し・札の上端の差が 8px 以内。Lighthouse の CLS 0.1 以下 |
| **ルミの反応・札の数え上げ・明かりの点の灯り方は必須の動きで、静止画だけでは完了にしない**（D44）。**本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で、通常と reduced motion の両方・375px と 1280px の画面録画を PR に載せる**（D4）。相互レビューのエンジニアとディレクタも自分で起動して録画して確かめた | 画面録画と、PR 本文の「相互レビューの記録」・ディレクタの判定 |
| 利用者の視点（H）の 3 つの観点を bob と alice で確かめた | PR 本文の「利用者の視点」の表 |

## 次の step での利用

- **M3-5（文法の節の完了）**: `SectionCompletePanel` を `CompletionHero` で作る。札は「1 回目の正解」「得た XP」「時間」、`extra` にマスの進み（`PathProgressNote`）と「次は {節} {題}（約 N 分）」。ルミの反応は 1 回目の正解の割合で `resolveCompletionMotion` を使い、見出しは「6-2 を完了しました」。`isAnimated` は完了の API が返った直後だけ true
- **M3-6（章末テスト）**: 結果を `CompletionHero` で作る。ルミの反応は全問正解 `celebrate`・合格 `cheer`・合格の印がまだ `encourage`。合格のときも `hasChime`。合格の印がまだのときは「間違えた N 問の解説を見る」
- **M1-9d（読み込み中のルミ）**: 結果の骨組みのルミの丸を、1 秒で `fly` のルミに替える
- **M2-6（ジャンプ）**: 光の粒（`completion-spark`）と効果音（`useSoundEffects` の `playWith`）の作りを使い回す
- **step10（M2-10 救済と節目）**: `StreakNote` に、救済が効いた日・救済が増えたことの 1 行を足す。`summarizeSessionStreak` に救済と節目の値を足す。結果とふりかえりに節目のお祝いを重ねる
- **M4-2（読解の一覧）**: 結果の主要ボタンを「次の記事を選ぶ」（`/passages`）に変える（D69 (5)）
