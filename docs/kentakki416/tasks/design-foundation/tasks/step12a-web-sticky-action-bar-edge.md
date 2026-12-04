# step12a: 張り付いた主要ボタンの区画が文字を切らないようにする（M1-12a）

#178（M1-12）で、640px 未満の主要ボタンの区画（`BottomActionBar`）を下のタブの上に張り付かせた。主要ボタンはファーストビューで押せるようになったが、区画の上の線が後ろの本文を文字の途中から横切り、壊れたように見える（ディレクタの判定、`decisions.md` の D51）。切れていたのは、開始確認の再開の知らせの残り時間・回答数・期限の行、長い題名のときの表の見出し、設定の週の目標の選択。あわせて、375×380 の低い画面で、Tab で移った設定の目標の欄が区画の裏に隠れた。

この step では、`BottomActionBar` の 1 か所を直して開始確認と設定の 2 画面に効かせる。区画が張り付いている間は上の線を消し、区画の上に淡い地を重ねて後ろの本文を溶かす。開始確認の再開のときは、残り時間・回答数・期限をボタンの上に 1 行で出し、ファーストビューで読めるようにする。フォーカスした要素が区画やタブの裏にあるときは、区画の上まで送る。見た目の値はデザイナが決めた（[design-system.md の「張り付く主要ボタンの区画」](../../../relaunch/design/design-system.md#張り付く主要ボタンの区画640px-未満)）。品質ゲートの C13（固定・張り付く区画が文字を切らない、低い画面でもフォーカスを隠さない）に当たる。

実装は #181。この設計書は実装に合わせて直した（フォーカスの送り方・動きを減らす設定・期限を近くする SQL・張り付いた見た目を既定にする `data-resting`・親の要素の高さの変化で測り直す・再開の数字の数え方を `useResumeProgress` にまとめる。下の「設計方針」の「（実装で直した）」「（実装で足した）」の項目）。

マージの後、期限の関数（`summarizeExpiry`・`buildExpiryText`）は #183（M2-5a）で `features/attempt/attempt-expiry.ts` に移し、`buildExpiryText` は `describeAttemptExpiry` と 1 つにした（D60）。下の `resume-text.ts` のコードとテストは #181 の時点のもので、今の `resume-text.ts` には残り時間の `describeRemaining`・`buildRemainingText` だけがある。

api と DB は変えない。開始確認が今使っている `GET /api/passages/:id` の `in_progress_attempt` と `server_now` をそのまま使う。

## 目次

- [対象画面・呼び出し API](#対象画面呼び出し-api)
  - [画面（Next.js Route）](#画面nextjs-route)
  - [呼び出す API](#呼び出す-api)
  - [変えるファイル](#変えるファイル)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [画面の状態](#画面の状態)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [コマンド](#コマンド)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象画面・呼び出し API

### 画面（Next.js Route）

| Route | コンポーネント | 概要 |
| --- | --- | --- |
| `/passages/[id]` | Server（`page.tsx`）+ Client（`BottomActionBar`・`ResumeSummary`・`ResumeNotice`） | 開始確認。張り付いた区画の上端を淡くし、再開のときは区画の中に残り時間と期限の 1 行を出す |
| `/settings` | Server + Client（`GoalForm` の中の `BottomActionBar`） | 設定の目標。張り付いた区画の上端を淡くし、Tab で移った欄を区画の上まで送る |

### 呼び出す API

新しく呼ぶ API は無い。開始確認は今と同じ `GET /api/passages/:id`（Server Component の `passageApi.getDetail`）の `in_progress_attempt.expires_at`・`server_now`・`time_limit_seconds`・`question_count` を使う。

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/components/features/navigation/sticky-bar-geometry.ts`（新規） | 張り付いているか・フォーカスした要素を隠す線・送る量の純関数 |
| `apps/web/src/components/features/navigation/BottomActionBar.tsx` | 張り付いた見た目（上の線なし・淡い地）を既定にし、本来の位置のときだけ `data-resting` で線を出す。フォーカスした要素を区画の上まで送る |
| `apps/web/src/components/features/passage/resume-text.ts`（新規） | 残り時間・期限の文の純関数（`ResumeNotice` から移し、区画の 1 行と共有する） |
| `apps/web/src/components/features/passage/use-resume-progress.ts`（新規） | 再開の残り時間・回答数・期限までの時間を出す hook（`ResumeNotice` から移し、区画の 1 行と共有する） |
| `apps/web/src/components/features/passage/ResumeSummary.tsx`（新規） | 区画の中の「残り 4:12、回答 2 / 4」「期限まで 23 時間」の 1 行（640px 未満だけ） |
| `apps/web/src/components/features/passage/ResumeNotice.tsx` | 文の関数を `resume-text.ts` から、数字を `useResumeProgress` から読む。数字の行を 640px 未満で出さない |
| `apps/web/src/app/(with-nav)/passages/[id]/page.tsx` | 再開のとき、区画の中に `ResumeSummary` を置き、区画の上の余白を 10px にする |
| `apps/web/test/components/features/navigation/sticky-bar-geometry.test.ts`（新規）・`apps/web/test/components/features/passage/resume-text.test.ts`（新規）・`apps/web/test/components/features/passage/use-resume-progress.test.tsx`（新規） | テスト |
| `docs/screenshots/web-sticky-action-bar-edge/` | before / after（375×667・375×380・1280×800）と画面録画（375×667・1280×560、通常と reduced motion） |

`GoalForm.tsx` は変えない（区画の線は `BottomActionBar` の側で消す）。

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| 開始確認の再開・設定の週の目標（375×667） | `relaunch/design/prototypes/sticky-action-bar/index.html` と `relaunch/design/prototypes/screenshots/sticky-action-bar-375.png` | 左が今、右が直した後。張り付いている間は上の線が無く、区画の上に 24px の淡い地。再開のときはボタンの上に 1 行 |
| 値 | `relaunch/design/design-system.md` の「張り付く主要ボタンの区画（640px 未満）」 | 淡い地の高さ・色、線、出し入れの時間、1 行の文言・文字・色・区画の高さ、640px 以上の扱い |
| ディレクタの判定の画像 | #178 の判定（`zoom-cut-edges.png`・`pr-four-375.png`） | 切れていた 4 か所（再開の行・週の目標の選択・長い題名の表の見出し・エラーの文の上） |

モックから読み取った主要構造：

- 淡い地は区画の上端の外（`bottom-full`）に重ねる 24px の帯。区画の地（`surface` の 95%）と同じ色へ、上から `surface` の 0% から変わる
- 張り付いている間だけ淡い地を出し、上の線（`border-line`）を消す。張り付いていないときは今の線のまま
- 再開の 1 行は区画の中、ボタンの上 8px。左に残りと回答、右に期限。13px、言葉は `fg-muted`、数字は `fg` の 600

モックとの違い：

- モックは 1 枚の HTML の中で、スマホの枠をスクロールの箱にして張り付きを作っている。実装はページ全体のスクロール（`window`）で、区画は今の `max-sm:sticky` のまま
- モックは張り付きを 1px の印で測っている。実装は親の要素の下端から区画の本来の位置を出す（印の要素を足すと、`GoalForm` の `space-y-6` で区画の下に余白が増えるため）

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M1-12（#178、マージ済み） | `BottomActionBar`（`max-sm:sticky`・`--bottom-action-bar-h`）、AppShell の `scroll-margin` | 前提 |
| M1-3 | `Button` の `lg`（54px と厚み 5px） | 前提。大きさは変えない |
| 開始確認の今の作り | `ResumeNotice`・`readAttemptProgress`・`useIsClient`・`formatSeconds` | 前提。文の関数を `resume-text.ts` に、途中経過と期限から数字を出す処理を `useResumeProgress` に移す |

## 処理フロー

```mermaid
flowchart TD
    S["サーバーで描いた HTML（hydration の前）<br/>data-resting なし = 張り付いた見た目"] --> A
    A["スクロール・画面の大きさ・区画や親の要素の高さが変わる"] --> B["requestAnimationFrame で 1 回にまとめる"]
    B --> C["区画の下端と、親の要素の下端から出した本来の位置を比べる"]
    C --> D{"本来の位置より 1px 以上上にあり<br/>position が sticky か"}
    D -- はい --> E["data-resting を外す<br/>淡い地を出し、上の線を消す"]
    D -- いいえ --> F["data-resting を付ける<br/>淡い地を消し、上の線を戻す"]
    G["Tab などでフォーカスが移る（focusin）"] --> H{"区画の外で、固定の層（下のタブ）の外の要素で<br/>区画が sticky か"}
    H -- いいえ --> I["何もしない"]
    H -- はい --> J["隠す線を決める（resolveCoverTop）<br/>区画が下のタブに重なっていれば、張り付いた位置での区画の上端、<br/>いなければ下のタブの上端"]
    J --> K["要素の下端 + 8px が線より下なら、その差だけ window.scrollBy"]
```

### 処理の流れ

1. `BottomActionBar` が描かれたら、`scroll` と `resize` を受ける（`passive`）。受けたら `requestAnimationFrame` で次の描画の前に 1 回だけ測る
2. 区画の `getBoundingClientRect().bottom` と、親の要素の下端から下の枠と下の余白を引いた位置（区画が本来いる下端）を `isStuckToBottom` で比べる
3. 区画が本来の位置より 1px 以上上にあり、`getComputedStyle(bar).position` が `sticky`（640px 未満）なら張り付いている。張り付いていなければ区画に `data-resting` を付け、張り付いていれば外す（React の状態にしない）。effect の中で最初に 1 回すぐ測る
4. CSS の既定は張り付いた見た目（上の線は `border-transparent`、淡い地は `opacity-100`）。`data-resting` の間だけ、上の線を `line` にし（`data-resting:border-line`）、淡い地を消す（`group-data-resting:opacity-0`）。切り替えは 160ms（動きを減らす設定では切り替えだけ）。サーバーで描いた HTML には `data-resting` が無いので、hydration の前も張り付いた見た目になる
5. 区画の高さ・親の要素の高さが変わったとき（今の `--bottom-action-bar-h` を測り直す ResizeObserver に、親の要素も見させる）も、同じ effect の中で 2〜3 をやり直す。設定で週の目標を「問題数」にすると目標値の欄が出てフォームが高くなり、スクロールしなくても区画の本来の位置が下へずれる
6. `focusin` を受けたら、区画の中の要素・下のタブなど `position: fixed` の層の中の要素と、区画が `sticky` でないとき（640px 以上）は何もしない
7. 区画の今の位置と下のタブの上端（画面の高さ − 区画の `bottom` の値）から「隠す線」を決める（`resolveCoverTop`）。区画が下のタブに重なっていれば、張り付いた位置での区画の上端（下のタブの上端 − 区画の高さ）、重なっていなければ下のタブの上端。`data-resting` は読まない
8. フォーカスした要素の下端 + 8px が隠す線より下なら、その差（`calculateFocusScroll`）だけ `window.scrollBy` で送る（動きを減らす設定では `instant`、ふだんは `smooth`）。focusin の中ですぐ測る（Chrome は Tab でも `focus()` でも、画面の外の要素を画面に入れるスクロールを focusin より前に済ませている。確かめた）。WebKit（Playwright の webkit）では、375×380 の設定で目標日に Tab で移っても focusin が来ず（ブラウザが `scroll-margin` で画面に入れた位置のまま、区画との間 4px）、最後から先頭の目標の欄に戻ったときはブラウザのスクロールが次の描画より後に来る（間 1px）。区画の裏には隠れないが 8px にならない。`requestAnimationFrame` で測っても変わらなかったので、iPhone の Safari での確認は M7-3 に回す（#181 の相互レビュー）
9. 開始確認の再開のときは、区画の中のボタンの上に `ResumeSummary` を描く。数字はカードの中の `ResumeNotice` と同じ `useResumeProgress` から出す。期限はサーバーの値（`expires_at − server_now`）で最初から出し、残り時間と回答数はハイドレーションの後に端末の途中経過から出す

## 画面の状態

| 状態 | 条件 | 区画の上端 | 区画の中 |
| --- | --- | --- | --- |
| 張り付いている（640px 未満） | 区画の本来の位置が下のタブより下（ふつうの開いた直後）。`data-resting` なし | 上の線なし、24px の淡い地 | 主要ボタン（再開のときはボタンの上に 1 行） |
| 張り付いていない（640px 未満） | 一番下までスクロールして、区画が本来の位置に戻った。`data-resting` あり | 今の線（`line`）、淡い地なし | 同上 |
| JS が動く前（640px 未満） | サーバーで描いた HTML。`data-resting` なし | 張り付いている時と同じ（上の線なし、淡い地） | 同上 |
| 640px 以上 | 区画は張り付かない（`position: static`） | 今のまま（`GoalForm` の区切りの線は残る） | 1 行は出さない。再開の数字はカードの中の知らせに出る（今と同じ） |
| 再開・期限が 1 時間未満 | `expires_at − server_now` が 1 時間未満 | 同上 | 右側が「期限まで 1 時間以内」で `warning` の色 |
| 再開・時間を過ぎた | 端末の途中経過の経過時間が制限時間より長い | 同上 | 左側が「超過 +1:05、回答 2 / 4」 |
| 再開・ハイドレーションの前 | サーバーで描いた HTML | 同上 | 左側は空で行の高さだけ取る。右側の期限は出る |
| 動きを減らす | `prefers-reduced-motion: reduce` | 淡い地と線は不透明度の変化なしで切り替わる（`transition` は `motion-safe:` の変種だけに付ける） | 同上。フォーカスを送るスクロールも `instant` |

## 設計方針

- **張り付いている間だけ淡くする**。淡い地を常に重ねると、区画が本来の位置にあるとき（一番下までスクロールしたとき・640px 以上）に、区画のすぐ上の本文の最後の 1 行まで薄くなる。線が文字を横切るのは張り付いている間だけなので、その間だけ出す
- **上の線は張り付いている間は消す**。線が文字の途中を横切るのが「壊れたように見える」原因（D51）。淡い地だけで、後ろの本文が区画の下へ続いていることが分かる。影は足さない（暗い地では上向きの影が黒い帯に見え、切れ目がかえって目立つ。design-system.md）
- **淡い地の高さは 24px**。ロードマップの目安は 16px だが、本文の `text-sm` の 1 行の高さ（22.75px）に足りず、文字の上の部分がくっきり残ったまま途中で消える。24px なら 1 行が丸ごと淡くなる
- **淡い地の色は `surface` から作り、新しいトークンを足さない**。区画は `surface` の地（開始確認のカード・設定の目標のパネル）の中に置く前提で、区画の地（`surface` の 95%）とつながるように `from-surface/0 to-surface/95` にする。`from-transparent` にすると、地の色を変えたときに淡い地だけ取り残される
- **張り付いているかは、区画と親の要素の位置を比べて決める**。`position: sticky` の要素が今張り付いているかを CSS だけで見分ける方法は無い（`:stuck` のような擬似クラスが無い）。IntersectionObserver は区画の `bottom` の値（下のタブの高さ・端末の下の安全域）を `rootMargin` に毎回入れ直す必要があり、1px の印の要素を足すと `GoalForm` の `space-y-6` で区画の下に余白が増えるので、親の要素の下端から区画の本来の位置を出す
- **`data-resting` は DOM に直接付け、React の状態にしない**。スクロールのたびに状態を変えると、区画の中身（Server Action のフォーム）まで描き直す。見た目は CSS の `data-resting` の変種だけで変える
- **フォーカスした要素は区画の上 8px まで送る**。要素が画面の中にあるときは、ブラウザは Tab で移ってもスクロールしないので、今の `scroll-margin`（M1-12）は効かない（375×380 で設定の目標の欄が区画の裏に隠れた）。8px は M1-12 の完了条件（D31 (4)）と同じ間。区画が張り付いていないときは下のタブの上端を線にする（下のタブの裏も同じく隠れるため）
- **再開の 1 行は区画の中に置き、640px 未満だけに出す**。375×667 のファーストビューでは、カードの中の再開の知らせが区画の裏に入る。同じ数字を 2 か所で読ませないよう、640px 未満では知らせの数字の行を出さず（`max-sm:hidden`）、640px 以上では区画の 1 行を出さない（`sm:hidden`）。どちらかは `display: none` なので、読み上げでも 1 回だけ読まれる
- **ボタンの大きさは変えない**。区画は 1 行と間の分（区画の上の余白を 12px から 10px にして約 26px）高くなるが、主要ボタンの大きさを状態で変えない（押せる大きさを保つ）。高くなった分は ResizeObserver が `--bottom-action-bar-h` に入れ直す
- **期限は最初から、残り時間と回答数はハイドレーションの後に出す**。期限はサーバーの値（`expires_at` と `server_now`）だけで決まるので、サーバーとブラウザで同じ文になる。残り時間と回答数は端末の途中経過（localStorage）から出すので、今の `ResumeNotice` と同じく `useIsClient` の後に出し、行の高さは最初から取っておく（C10）
- **文の関数は `resume-text.ts` に、数字は `useResumeProgress` にまとめる**。区画の 1 行と知らせの文で、残り時間の「残り / 超過」と期限の時間の切り上げを同じ関数で、途中経過からの残り秒数・回答数と `expires_at − server_now` を同じ hook で出す（2 か所で数え方がずれないように。hook は実装で足した）
- 中黒で並べない（B5）。左右に分け、左の中は「、」でつなぐ
- **隠す線は、張り付いた位置での区画の上端にする（区画の今の上端を使わない）**（実装で直した）。375×380 のように低い画面では、区画は親の要素（目標のフォーム）の上端に押され、張り付く位置より 7px 下（下のタブに重なる位置）にある。今の上端で送る量を出すと、送るうちに区画も上がり、送った後の目標の欄と区画の間が 1px しか空かなかった。下のタブの上端 − 区画の高さを線にすると 8px 空く
- **隠す線を決めるのに `data-resting` を読まない**（実装で直した）。Tab で区画の外（タイムゾーンなど）へ移ると、ブラウザが要素を画面に入れるスクロールの後、`data-resting` の測り直し（次のフレーム）より先に focusin が来る。古い値（張り付いている）と、画面の上へ流れた区画の上端（負の値）で送る量を出し、タイムゾーンの欄を画面の上の外まで送ってしまった。区画の今の位置と下のタブの上端から、その場で決める（`resolveCoverTop`）
- **下のタブなど `position: fixed` の層の中の要素は送らない**（実装で足した）。下のタブの項目に Tab で移ると、項目の下端は区画の線より下にあるので、送る量が出てページだけが動いた（項目は固定なので動かない）
- **動きは `motion-safe:` の変種だけに付ける**（実装で直した）。`max-sm:transition-[border-color]` と `motion-reduce:transition-none` は同じ強さの規則で、生成される CSS の順で `max-sm:` の方が勝ち、動きを減らす設定でも線が 160ms で変わっていた（計算済みのスタイルで確かめた）。`max-sm:motion-safe:transition-[border-color]`・`motion-safe:transition-opacity` にして、動きを減らす設定では `transition` を付けない
- **張り付いた見た目を既定にし、本来の位置のときだけ `data-resting` で線を出す**（実装で直した）。張り付いている間に `data-stuck` を付ける形では、サーバーで描いた HTML とハイドレーションの前は線が出ていて、開くたびに線が文字を横切ってから 160ms で消えた。開いた直後はたいてい張り付いているので、既定を張り付いた見た目にし、本来の位置にあると測れたときだけ線を戻す。開いた直後から本来の位置にある画面（短いページ）では、ハイドレーションの後に線が出て淡い地が消える動きが 1 回見えるが、線が文字を横切ることは無い
- **親の要素の高さが変わったときも測り直す**（実装で足した）。区画の高さだけを見ていると、設定で週の目標を「問題数」にしてフォームが高くなっても、次にスクロールするまで線が残った（区画は張り付き直しているのに線が文字を横切る）。ResizeObserver に親の要素も見させる

## 対応内容

### `apps/web/src/components/features/navigation/sticky-bar-geometry.ts`（新規）

```ts
/**
 * フォーカスした要素の下端と、それを隠す線（張り付いた区画の上端・下のタブの上端）の間に空ける幅。
 * 主要ボタンと下のタブの間に最低限空ける 8px にそろえる
 */
const FOCUS_CLEARANCE = 8

/**
 * ずれが 1px 以下なら、小数の丸めのずれとみなして張り付いていない扱いにする
 */
export const isStuckToBottom = ({
  barBottom,
  isSticky,
  naturalBottom,
}: {
  barBottom: number
  isSticky: boolean
  naturalBottom: number
}): boolean => isSticky && naturalBottom - barBottom > 1

/**
 * フォーカスした要素を隠す線。区画が下のタブの上に重なっていれば、張り付いた位置での区画の上端（下のタブの上端 − 区画の高さ）、
 * そうでなければ下のタブの上端。区画の今の上端を使わないのは、低い画面では区画が親の要素の上端に押されて張り付く位置より下にあり、
 * 送ると区画も一緒に上がって、送った分が足りなくなるため
 */
export const resolveCoverTop = ({
  barBottom,
  barHeight,
  barTop,
  tabTop,
}: {
  barBottom: number
  barHeight: number
  barTop: number
  tabTop: number
}): number => (barTop < tabTop && barBottom >= tabTop - 1 ? tabTop - barHeight : tabTop)

/**
 * 小数は切り上げ、1px 足りずに線に触れないようにする
 */
export const calculateFocusScroll = ({ coverTop, targetBottom }: { coverTop: number, targetBottom: number }): number =>
  Math.max(0, Math.ceil(targetBottom + FOCUS_CLEARANCE - coverTop))

export const forTesting = { FOCUS_CLEARANCE }
```

### `apps/web/src/components/features/navigation/BottomActionBar.tsx`

`BAR_CLASS` に、`group`・上の線を既定で透明にし本来の位置（`data-resting`）のときだけ `line` にするクラス・線の切り替えの動き（`motion-safe:` だけ）を足し、淡い地の `FADE_CLASS`（既定で出し、`data-resting` のときだけ消す）を足す。今の `useEffect`（区画の高さを測る）を、張り付いているかも測る effect に置き換え、フォーカスした要素を区画の上まで送る effect を足す。区画や親の要素の高さが変わる（エラーの文が出る・週の目標の欄が出るなど）と区画の本来の位置も変わるので、高さを測る ResizeObserver に親の要素も見させ、張り付きの測り直しも呼ぶ。

```tsx
"use client"

import { type ReactNode, useEffect, useRef } from "react"

import { calculateFocusScroll, isStuckToBottom, resolveCoverTop } from "@/components/features/navigation/sticky-bar-geometry"
import { defineClassNames } from "@/libs/class-names"

/**
 * 止まる位置には、下のタブの上の線の 1px も足す。
 * 区画の中では `--bottom-action-bar-h` を 0 に戻し、中のボタンに Tab で移ったときに余計にスクロールさせない。
 * 上の線は、区画が本来の位置にあるとき（`data-resting`）だけ出す。張り付いている間に出すと、後ろの本文を文字の途中から横切り、壊れたように見えるため。
 * JS が動く前（hydration の前）は張り付いた見た目にしておく。開いた直後はたいてい張り付いているので、線が出てから消える動きを開くたびに見せない
 */
const BAR_CLASS = defineClassNames("group max-sm:sticky max-sm:bottom-[calc(var(--nav-bar-h)+1px+env(safe-area-inset-bottom))] max-sm:z-10 max-sm:rounded-b-xl max-sm:border-t max-sm:border-transparent max-sm:bg-surface/95 max-sm:py-3 max-sm:backdrop-blur max-sm:[--bottom-action-bar-h:0px] max-sm:data-resting:border-line max-sm:motion-safe:transition-[border-color] max-sm:motion-safe:duration-[160ms] max-sm:motion-safe:ease-out")

/**
 * 区画が本来の位置にないとき（張り付いている間と hydration の前）だけ、区画の上に後ろの本文を溶かす淡い地を重ねる。24px は本文の 1 行（22.75px）が丸ごと淡くなる高さ。
 * 区画の地と同じ `surface` から作り、地の色を変えたときに取り残されないようにする
 */
const FADE_CLASS = defineClassNames("pointer-events-none absolute inset-x-0 bottom-full h-6 bg-linear-to-b from-surface/0 to-surface/95 opacity-100 group-data-resting:opacity-0 motion-safe:transition-opacity motion-safe:duration-[160ms] motion-safe:ease-out sm:hidden")

/**
 * 下のタブなど固定の層の中の要素は、ページを送っても動かない
 */
const isInsideFixedLayer = (element: Element): boolean => {
  for (let node: Element | null = element; node !== null; node = node.parentElement) {
    if (getComputedStyle(node).position === "fixed") return true
  }
  return false
}

/**
 * 640px 未満で、主要ボタンの区画を下のタブの上に張り付かせる。
 * sticky の区画は親の要素の外に出ないので、親の要素が低いと下のタブの上まで上がらない
 */
export function BottomActionBar({ children, className = "" }: { children: ReactNode, className?: string }) {
  const barRef = useRef<HTMLDivElement>(null)

  /**
   * 張り付いているかを、区画と、親の要素の下端から出した区画の本来の位置とで比べ、張り付いていなければ `data-resting` を付ける。
   * CSS だけでは sticky の要素が今張り付いているかを見分けられない。スクロールのたびに描き直さないよう、React の状態にしない
   */
  useEffect(() => {
    const bar = barRef.current
    const parent = bar?.parentElement
    if (!bar || !parent) return
    let frame = 0
    const updateRestingAttribute = () => {
      frame = 0
      const parentStyle = getComputedStyle(parent)
      const naturalBottom = parent.getBoundingClientRect().bottom
        - Number.parseFloat(parentStyle.borderBottomWidth)
        - Number.parseFloat(parentStyle.paddingBottom)
      const isStuck = isStuckToBottom({
        barBottom: bar.getBoundingClientRect().bottom,
        isSticky: getComputedStyle(bar).position === "sticky",
        naturalBottom,
      })
      bar.toggleAttribute("data-resting", !isStuck)
    }
    /**
     * 次の描画の前に 1 回だけ測る（同じフレームの中で何度呼んでも 1 回）
     */
    const scheduleRestingUpdate = () => {
      if (frame === 0) frame = requestAnimationFrame(updateRestingAttribute)
    }
    /**
     * 区画の高さを `--bottom-action-bar-h` で親の要素に渡す。中身（エラーの文など）が折り返すと区画の高さが変わるので、固定の値にせず測り直す。
     * 区画や親の要素の高さが変わると本来の位置も変わるので、張り付いているかも測り直す
     */
    const remeasureAfterResize = () => {
      parent.style.setProperty("--bottom-action-bar-h", `${bar.offsetHeight}px`)
      scheduleRestingUpdate()
    }
    updateRestingAttribute()
    window.addEventListener("scroll", scheduleRestingUpdate, { passive: true })
    window.addEventListener("resize", scheduleRestingUpdate)
    /**
     * ResizeObserver の無い環境（テストの jsdom など）では測らず、変数は既定の 0 のままにする
     */
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(remeasureAfterResize)
    observer?.observe(bar)
    observer?.observe(parent)
    return () => {
      if (frame !== 0) cancelAnimationFrame(frame)
      window.removeEventListener("scroll", scheduleRestingUpdate)
      window.removeEventListener("resize", scheduleRestingUpdate)
      observer?.disconnect()
      parent.style.removeProperty("--bottom-action-bar-h")
    }
  }, [])

  /**
   * フォーカスした要素が区画や下のタブの裏にあれば、区画の上まで送る。
   * 要素が画面の中にあると、ブラウザは Tab で移ってもスクロールしないので、scroll-margin が効かない
   */
  useEffect(() => {
    const bar = barRef.current
    if (!bar) return
    const handleFocusIn = (event: FocusEvent) => {
      const target = event.target
      if (!(target instanceof Element) || bar.contains(target) || isInsideFixedLayer(target)) return
      const barStyle = getComputedStyle(bar)
      if (barStyle.position !== "sticky") return
      const barRect = bar.getBoundingClientRect()
      /**
       * `data-resting` は読まない。ブラウザが要素を画面に入れたスクロールの後、まだ測り直していないことがあるため
       */
      const coverTop = resolveCoverTop({
        barBottom: barRect.bottom,
        barHeight: barRect.height,
        barTop: barRect.top,
        tabTop: window.innerHeight - Number.parseFloat(barStyle.bottom),
      })
      const top = calculateFocusScroll({ coverTop, targetBottom: target.getBoundingClientRect().bottom })
      if (top === 0) return
      window.scrollBy({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", top })
    }
    document.addEventListener("focusin", handleFocusIn)
    return () => document.removeEventListener("focusin", handleFocusIn)
  }, [])

  return (
    <div ref={barRef} className={`${BAR_CLASS} ${className}`}>
      <span aria-hidden className={FADE_CLASS} />
      {children}
    </div>
  )
}
```

### `apps/web/src/components/features/passage/resume-text.ts`（新規）

```ts
import { formatSeconds } from "@/libs/format"

const HOUR_MS = 60 * 60 * 1000

export type RemainingParts = {
  label: "残り" | "超過"
  value: string
}

export type ExpirySummary = { hours: number, isSoon: false } | { isSoon: true }

export const describeRemaining = (remainingSeconds: number): RemainingParts =>
  remainingSeconds < 0
    ? { label: "超過", value: `+${formatSeconds(-remainingSeconds)}` }
    : { label: "残り", value: formatSeconds(remainingSeconds) }

export const buildRemainingText = (remainingSeconds: number): string => {
  const { label, value } = describeRemaining(remainingSeconds)
  return `${label} ${value}`
}

/**
 * 時間は切り上げる。1 時間未満は時間を出さず、期限が近いことにする
 */
export const summarizeExpiry = (remainingMs: number): ExpirySummary =>
  remainingMs < HOUR_MS ? { isSoon: true } : { hours: Math.ceil(remainingMs / HOUR_MS), isSoon: false }

export const buildExpiryText = (remainingMs: number): string => {
  const expiry = summarizeExpiry(remainingMs)
  return expiry.isSoon ? "あと 1 時間以内に期限切れになります。" : `あと ${expiry.hours} 時間で期限切れになります。`
}
```

### `apps/web/src/components/features/passage/ResumeSummary.tsx`（新規）

```tsx
"use client"

import { describeRemaining, summarizeExpiry } from "@/components/features/passage/resume-text"
import { useResumeProgress } from "@/components/features/passage/use-resume-progress"
import { defineClassNames } from "@/libs/class-names"

const NUMBER_CLASS = defineClassNames("font-semibold text-fg")

/**
 * 640px 未満で、張り付いた区画の中のボタンの上に出す再開の 1 行。375×667 のファーストビューでは、カードの中の再開の知らせが区画の裏に入るため。
 * 期限はサーバーの値だけで決まるので hydration の前から出す。残り時間と回答数は hydration の後に出すので、行の高さを最初から取る
 */
export function ResumeSummary({
  attemptId,
  expiresAt,
  questionCount,
  serverNow,
  timeLimitSeconds,
}: {
  attemptId: number
  expiresAt: string
  questionCount: number
  serverNow: string
  timeLimitSeconds: number
}) {
  const { answeredCount, expiryRemainingMs, isClient, remainingSeconds } = useResumeProgress({ attemptId, expiresAt, serverNow, timeLimitSeconds })
  const remaining = describeRemaining(remainingSeconds)
  const expiry = summarizeExpiry(expiryRemainingMs)

  return (
    <p className="mb-2 flex flex-wrap justify-between gap-x-3 text-[13px] leading-normal whitespace-nowrap text-fg-muted tabular-nums sm:hidden">
      <span className="min-h-[1lh]">
        {isClient && (
          <>
            {remaining.label}
            {" "}
            <span className={NUMBER_CLASS}>{remaining.value}</span>
            、回答
            {" "}
            <span className={NUMBER_CLASS}>{`${answeredCount} / ${questionCount}`}</span>
          </>
        )}
      </span>
      {expiry.isSoon
        ? <span className="text-warning">期限まで 1 時間以内</span>
        : (
          <span>
            期限まで
            {" "}
            <span className={NUMBER_CLASS}>{expiry.hours}</span>
            {" "}
            時間
          </span>
        )}
    </p>
  )
}
```

### `apps/web/src/components/features/passage/use-resume-progress.ts`（新規）

今の `ResumeNotice` の中の、途中経過から残り秒数と回答数を出す処理と、期限までの時間を出す処理を移す（区画の 1 行と知らせで数え方を 1 か所にする）。

```ts
import { readAttemptProgress } from "@/features/attempt/attempt-progress"
import { useIsClient } from "@/libs/use-is-client"

export type ResumeProgress = {
  answeredCount: number
  expiryRemainingMs: number
  isClient: boolean
  remainingSeconds: number
}

/**
 * 残り時間と回答数は端末に保存した途中経過から出す（別の端末で始めた挑戦は保存が無いので経過 0・回答 0）。
 * localStorage はサーバーで読めないので、hydration の前（`isClient` が false）は途中経過を読まず、経過 0・回答 0 として返す（サーバーの HTML とのずれを防ぐ）。
 * 期限までの時間は、端末の時計のずれを補正した現在時刻 `Date.now() + (server_now − 描画時の Date.now())` が描画時点では
 * server_now そのものになるので、`expires_at − server_now` で出す（端末の時計に依存しない）
 */
export const useResumeProgress = ({
  attemptId,
  expiresAt,
  serverNow,
  timeLimitSeconds,
}: {
  attemptId: number
  expiresAt: string
  serverNow: string
  timeLimitSeconds: number
}): ResumeProgress => {
  const isClient = useIsClient()
  const progress = isClient ? readAttemptProgress(attemptId) : null
  return {
    answeredCount: progress ? Object.keys(progress.answers).length : 0,
    expiryRemainingMs: Date.parse(expiresAt) - Date.parse(serverNow),
    isClient,
    remainingSeconds: timeLimitSeconds - (progress?.elapsedSeconds ?? 0),
  }
}
```

### `apps/web/src/components/features/passage/ResumeNotice.tsx`

ファイルの中の `HOUR_MS`・`buildExpiryText`・`buildRemainingText` を消し、`resume-text.ts` から読む。途中経過を読む処理（`readAttemptProgress`・`useIsClient`）と期限までの時間の計算を消し、`useResumeProgress` から読む。`formatSeconds` の import も消す。

```tsx
import { buildExpiryText, buildRemainingText } from "@/components/features/passage/resume-text"
import { useResumeProgress } from "@/components/features/passage/use-resume-progress"
```

```tsx
  const { answeredCount, expiryRemainingMs, isClient, remainingSeconds } = useResumeProgress({ attemptId, expiresAt, serverNow, timeLimitSeconds })
```

数字の行を 640px 未満で出さない（区画の中の `ResumeSummary` が出すため）。

```tsx
      <p className="mt-1 min-h-[1lh] text-fg-muted tabular-nums max-sm:hidden">
        {isClient
          ? `${buildRemainingText(remainingSeconds)}、回答 ${answeredCount} / ${questionCount}。${buildExpiryText(expiryRemainingMs)}`
          : null}
      </p>
```

### `apps/web/src/app/(with-nav)/passages/[id]/page.tsx`

import を足す。

```tsx
import { ResumeSummary } from "@/components/features/passage/ResumeSummary"
```

区画の中、`StartAttemptForm` の上に `ResumeSummary` を置き、再開のときは区画の上の余白を 10px にする。

```tsx
        {(canStart || inProgressAttempt !== null) && (
          <BottomActionBar className={`px-6 pb-6 sm:px-8 ${inProgressAttempt ? "max-sm:pt-2.5" : ""}`}>
            {inProgressAttempt && (
              <ResumeSummary
                attemptId={inProgressAttempt.id}
                expiresAt={inProgressAttempt.expires_at}
                questionCount={passage.question_count}
                serverNow={passage.server_now}
                timeLimitSeconds={passage.time_limit_seconds}
              />
            )}
            <StartAttemptForm action={startAttemptAction.bind(null, passage.id)} isResume={inProgressAttempt !== null} />
          </BottomActionBar>
        )}
```

`max-sm:pt-2.5` が `BAR_CLASS` の `max-sm:py-3` を上書きしていることを、開発ツールの計算済みのスタイル（`padding-top: 10px`）で確かめる。上書きされていなければ、`BottomActionBar` に区画の上の余白を変える props を足す。

## 動作確認

### テスト

#### `apps/web/test/components/features/navigation/sticky-bar-geometry.test.ts`（新規）

```ts
import { calculateFocusScroll, forTesting, isStuckToBottom, resolveCoverTop } from "@/components/features/navigation/sticky-bar-geometry"

const { FOCUS_CLEARANCE } = forTesting

describe("isStuckToBottom", () => {
  describe("正常系", () => {
    it("sticky で、本来の位置より 1px を超えて上にあれば張り付いている", () => {
      expect(isStuckToBottom({ barBottom: 553, isSticky: true, naturalBottom: 900 })).toBe(true)
    })

    it("本来の位置にあれば張り付いていない", () => {
      expect(isStuckToBottom({ barBottom: 553, isSticky: true, naturalBottom: 553 })).toBe(false)
    })

    it("ずれがちょうど 1px なら張り付いていない（小数の丸めのずれ。境界値）", () => {
      expect(isStuckToBottom({ barBottom: 553, isSticky: true, naturalBottom: 554 })).toBe(false)
    })
  })

  describe("異常系", () => {
    it("sticky でなければ（640px 以上）位置が離れていても張り付いていない", () => {
      expect(isStuckToBottom({ barBottom: 553, isSticky: false, naturalBottom: 900 })).toBe(false)
    })
  })
})

describe("calculateFocusScroll", () => {
  describe("正常系", () => {
    it("要素の下端と 8px の間が線より上なら送らない", () => {
      expect(calculateFocusScroll({ coverTop: 300, targetBottom: 300 - FOCUS_CLEARANCE })).toBe(0)
    })

    it("線の裏に入っていれば、要素の下端が線の 8px 上に来るまで送る", () => {
      expect(calculateFocusScroll({ coverTop: 300, targetBottom: 340 })).toBe(48)
    })

    it("小数は切り上げる（1px 足りずに線に触れないように。境界値）", () => {
      expect(calculateFocusScroll({ coverTop: 300, targetBottom: 292.2 })).toBe(1)
    })
  })
})

describe("resolveCoverTop", () => {
  describe("正常系", () => {
    it("区画が下のタブの上に張り付いていれば、区画の上端", () => {
      expect(resolveCoverTop({ barBottom: 610, barHeight: 73, barTop: 537, tabTop: 610 })).toBe(537)
    })

    it("低い画面で区画が張り付く位置より下に押されていても、張り付く位置での上端（送った後に区画が上がる分を見込む）", () => {
      expect(resolveCoverTop({ barBottom: 330, barHeight: 73, barTop: 257, tabTop: 323 })).toBe(250)
    })

    it("区画の下端が下のタブの上端から 1px 上でも、重なっているとみなす（小数の丸めのずれ。境界値）", () => {
      expect(resolveCoverTop({ barBottom: 609, barHeight: 73, barTop: 536, tabTop: 610 })).toBe(537)
    })
  })

  describe("異常系", () => {
    it("区画の下端が下のタブの上端から 2px 以上上なら、下のタブの上端（境界値）", () => {
      expect(resolveCoverTop({ barBottom: 608, barHeight: 73, barTop: 535, tabTop: 610 })).toBe(610)
    })

    it("区画が本来の位置で画面の中にあれば（一番下までスクロールした）、下のタブの上端", () => {
      expect(resolveCoverTop({ barBottom: 473, barHeight: 73, barTop: 400, tabTop: 610 })).toBe(610)
    })

    it("区画が下のタブより下（画面の外）や画面の上の外にあれば、下のタブの上端", () => {
      expect(resolveCoverTop({ barBottom: 773, barHeight: 73, barTop: 700, tabTop: 610 })).toBe(610)
      expect(resolveCoverTop({ barBottom: -127, barHeight: 73, barTop: -200, tabTop: 610 })).toBe(610)
    })
  })
})
```

#### `apps/web/test/components/features/passage/resume-text.test.ts`（新規）

```ts
import {
  buildExpiryText,
  buildRemainingText,
  describeRemaining,
  summarizeExpiry,
} from "@/components/features/passage/resume-text"

const HOUR_MS = 60 * 60 * 1000

describe("describeRemaining", () => {
  describe("正常系", () => {
    it("残りがあれば「残り」と分:秒", () => {
      expect(describeRemaining(252)).toEqual({ label: "残り", value: "4:12" })
      expect(buildRemainingText(252)).toBe("残り 4:12")
    })

    it("ちょうど 0 秒は残り 0:00（境界値）", () => {
      expect(describeRemaining(0)).toEqual({ label: "残り", value: "0:00" })
    })

    it("時間を過ぎたら「超過」と + を付ける", () => {
      expect(describeRemaining(-65)).toEqual({ label: "超過", value: "+1:05" })
      expect(buildRemainingText(-65)).toBe("超過 +1:05")
    })
  })
})

describe("summarizeExpiry", () => {
  describe("正常系", () => {
    it("時間は切り上げる", () => {
      expect(summarizeExpiry(22 * HOUR_MS + 1)).toEqual({ hours: 23, isSoon: false })
      expect(buildExpiryText(22 * HOUR_MS + 1)).toBe("あと 23 時間で期限切れになります。")
    })

    it("1 時間未満は「1 時間以内」で、期限が近い（境界値）", () => {
      expect(summarizeExpiry(HOUR_MS - 1)).toEqual({ isSoon: true })
      expect(buildExpiryText(HOUR_MS - 1)).toBe("あと 1 時間以内に期限切れになります。")
    })

    it("ちょうど 1 時間は 1 時間（期限が近い扱いにしない。境界値）", () => {
      expect(summarizeExpiry(HOUR_MS)).toEqual({ hours: 1, isSoon: false })
    })
  })
})
```

#### `apps/web/test/components/features/passage/use-resume-progress.test.tsx`（新規）

```tsx
import { renderHook } from "@testing-library/react"

import { useResumeProgress } from "@/components/features/passage/use-resume-progress"
import { ATTEMPT_PROGRESS_KEY_PREFIX } from "@/features/attempt/attempt-progress"

const HOUR_MS = 60 * 60 * 1000

const ATTEMPT = {
  attemptId: 159,
  expiresAt: "2026-12-05T03:00:00.000Z",
  serverNow: "2026-12-04T04:00:00.000Z",
  timeLimitSeconds: 360,
}

describe("useResumeProgress", () => {
  afterEach(() => {
    localStorage.clear()
  })

  describe("正常系", () => {
    it("残り時間と回答数は端末の途中経過から、期限までの時間はサーバーの時刻から出す", () => {
      localStorage.setItem(`${ATTEMPT_PROGRESS_KEY_PREFIX}159`, JSON.stringify({
        answers: { 239: 0, 240: 1 },
        elapsedSeconds: 108,
        translatedBlockIndexes: [],
        version: 1,
        wordLookups: [],
      }))

      const { result } = renderHook(() => useResumeProgress(ATTEMPT))

      expect(result.current).toEqual({ answeredCount: 2, expiryRemainingMs: 23 * HOUR_MS, isClient: true, remainingSeconds: 252 })
    })
  })

  describe("異常系", () => {
    it("端末に途中経過が無い（別の端末で始めた挑戦）ときは、経過 0・回答 0 として出す", () => {
      const { result } = renderHook(() => useResumeProgress(ATTEMPT))

      expect(result.current).toEqual({ answeredCount: 0, expiryRemainingMs: 23 * HOUR_MS, isClient: true, remainingSeconds: 360 })
    })
  })
})
```

`formatSeconds(252)` が `4:12` を返す前提（今の `ResumeNotice` の表示と同じ）。`BottomActionBar` の張り付きとフォーカスの送り方は DOM の位置とスクロールなので単体テストを書かず（隠す線と送る量の計算は純関数にしてテストする）、下の画面と画面録画で確かめる。今の `BottomActionBar.test.tsx`（jsdom で描ける）はそのまま通ること（jsdom では区画が sticky にならないので、張り付いていない扱いで `data-resting` が付く。`requestAnimationFrame` はスクロールの事が起きたときだけ呼び、片付けでは呼んでいたときだけ取り消す。ResizeObserver が無いので `--bottom-action-bar-h` も書かない）。

### コマンド

```bash
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
git -C "$(git rev-parse --show-toplevel)" diff main -- apps/web/src | grep -E '^\+.*(#[0-9a-fA-F]{3,8}\b|amber)'
```

- 最後のコマンドが何も返さない（C3）
- `verify-web-page` skill で `/passages/{id}`（ふつう・再開）と `/settings` を開き、`/sign-in` に飛ばされていない・コンソールの error が 0 件・主要ボタンが出ていること（D1）
- 開発ツールで、375×667 の開いた直後は区画に `data-resting` が無く（張り付いている）、一番下までスクロールすると付く。1280×800 では最初から付く（張り付かない）。JS を切って開くと、`data-resting` が無く張り付いた見た目のまま

before / after を `docs/screenshots/web-sticky-action-bar-edge/{before,after}-{番号}-{状態}-{幅}.png` に撮る（本番ビルドか dev サーバでアプリを起動し、実際のデータで）。

| 番号 | 状態 | 幅 | 作り方 |
| --- | --- | --- | --- |
| 01 | 開始確認・ふつう | 375×667 | bob（挑戦中が無い）で `/passages/{id}` |
| 02 | 開始確認・再開 | 375×667 | alice で問題を開始し、解答画面から問題一覧に戻ってから同じ `/passages/{id}` |
| 03 | 開始確認・137 文字の題名 | 375×667 | 題名が 137 文字の問題（D51 の (3)。dev の DB の収集した問題）の `/passages/{id}` |
| 04 | 開始確認・再開・期限が近い | 375×667 | 02 の挑戦の `reading_attempts` テーブルの `started_at` カラムを 23 時間 30 分前にする（下の SQL） |
| 05 | 設定・目標なし | 375×667 | alice の目標を空にして `/settings` |
| 06 | 設定・週の目標あり | 375×667 | 週の目標を「問題数」にして保存した後の `/settings` |
| 07 | 設定・エラー | 375×667 | 目標に 201 文字を入れて「目標を保存」 |
| 08 | 設定・低い画面で Tab | 375×380 | `/settings` で Tab を押して目標の欄・目標日・週の目標へ順に移る（移るたびに撮る） |
| 09 | 開始確認・再開・640px 以上 | 1280×800 | 02 と同じ（今と変わらないこと） |
| 12a・12b | 設定・フォームが高くなって張り付き直す（after だけ） | 375×667 | 目標なし・週の目標「設定しない」で、区画の本来の位置が下のタブの少し上に来るまでスクロールする（線が出る）→ スクロールせずに週の目標を「問題数」にする（目標値の欄が出てフォームが高くなり、張り付き直して線が消える） |
| 13 | 開始確認・JS が動く前（after だけ） | 375×667 | bob で JS を切って `/passages/{id}`（サーバーで描いた HTML のまま、張り付いた見た目） |

期限を近くする SQL（dev の DB。控えた `started_at` で戻す）。`reading_attempts` テーブルに `expires_at` カラムは無く、期限は api が `started_at` カラム + 24 時間（`ATTEMPT_EXPIRY_SECONDS`）で出すので、`started_at` を 23 時間 30 分前にする（`started_at` は UTC の時刻）：

```sql
UPDATE reading_attempts
SET started_at = (now() AT TIME ZONE 'UTC') - interval '23 hours 30 minutes'
WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local') AND status = 'in_progress'
RETURNING id, started_at;
```

画面録画（品質ゲートの D4・D44）：**本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で**、02（再開）を開いてから一番下までスクロールし、淡い地が消えて上の線が戻り、上に戻すと淡い地が出るまでを、通常と reduced motion（OS の「視差効果を減らす」）の両方、375px と 1280px で撮る（mp4 / webm / GIF）。1280px は 1280×800 だと開始確認がスクロールしないので、1280×560 で撮る（張り付かず淡い地も出ないことを見せる）。**相互レビューのエンジニアとディレクタも、自分でアプリを起動して録画して確かめる**（作者の録画を見るだけでは不可）。

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（ふつう） | bob、挑戦中なし | 375×667 で `/passages/{id}` を開く | 区画が下のタブの上に張り付き、上の線が無く、区画の上 24px が淡い。説明の文は淡い地の下へ溶け、線で途中から切れない |
| 正常（再開） | alice、挑戦中あり | 375×667 で同じ問題を開く | 区画の中のボタンの上に「残り 4:12、回答 2 / 4」と「期限まで 23 時間」が 1 行。カードの中の知らせは「前回の続きから再開できます。」だけ。スクロールせずに読める |
| 境界（長い題名） | 137 文字の題名の問題 | 375×667 で開く | 表の見出し（難易度・英単語数）が線で途中から切れない |
| 境界（期限が近い） | alice、SQL で `started_at` を 23 時間 30 分前 | 375×667 で開く | 右側が「期限まで 1 時間以内」で、色は `warning` |
| 境界（時間を過ぎた） | alice、開発ツールで localStorage の途中経過の経過時間を制限時間より長くする | 375×667 で開く | 左側が「超過 +1:05、回答 2 / 4」 |
| 境界（一番下） | 01 と同じ | 一番下までスクロールする | 区画が本来の位置に戻り、上の線が戻り、淡い地が消える。上に戻すとまた淡くなる |
| 境界（JS が動く前） | bob | JS を切って 375×667 で `/passages/{id}` を開く | 上の線が無く、区画の上 24px が淡い（張り付いた見た目）。JS を入れて開いても、開いた直後に線が出てから消える動きが無い |
| 境界（フォームが高くなる） | alice、目標なし | 375×667 の `/settings` で区画が本来の位置（線あり）に来るまでスクロールし、スクロールせずに週の目標を「問題数」にする | 目標値の欄が出てフォームが高くなると、区画が張り付き直し、線が消えて淡い地が出る |
| 正常（設定） | alice | 375×667 で `/settings` を開く（目標なし・週の目標あり） | 週の目標の選択（設定しない・問題数・学習時間）が線で途中から切れない |
| 境界（設定のエラー） | alice | 目標に 201 文字を入れて保存する | エラーの文で区画が高くなっても、後ろの欄が線で切れない |
| 境界（低い画面） | alice | 375×380 で `/settings` を開き、Tab で目標の欄に移る | 目標の欄の下端が区画の上端より 8px 以上上に見える（区画・下のタブの裏に隠れない）。移るたびに送られる |
| 境界（640px 以上） | alice、挑戦中あり | 1280×800 で開く | 区画は張り付かず、淡い地も 1 行も出ない。再開の数字はカードの中の知らせに出る（今と同じ） |
| 境界（動きを減らす） | OS の「視差効果を減らす」をオン | 01 で一番下までスクロールする | 淡い地と線が、不透明度の変化なしで切り替わる。Tab で送るスクロールも一瞬で動く |
| 読み上げ | VoiceOver | 02 で区画を読む | 残り・回答・期限は 1 回だけ読まれる（カードの中の数字の行は 640px 未満で `display: none`） |

データの戻し方：開始した挑戦は解答画面で提出するか、`started_at` を控えた値に戻す。目標は設定で元の値に戻す。localStorage の途中経過は開発ツールで元に戻す（消すと経過 0・回答 0 に戻る）。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 開始確認（ふつう・再開・137 文字の題名）と設定（目標なし・週の目標あり・エラー）で、文字や部品が線で途中から切れない | スクリーンショット 01〜03・05〜07（before / after） |
| 再開の残り時間と期限が 375×667 のファーストビューで読める | スクリーンショット 02・04 |
| 375×380 で Tab で移った要素が隠れない（区画の上端から 8px 以上上） | スクリーンショット 08 と D3 の「低い画面」 |
| 640px 以上は見た目が変わらない | スクリーンショット 09 |
| ★ 品質ゲートの C13（固定・張り付く区画が文字を切らない、低い画面でもフォーカスを隠さない） | 上の 4 つ |
| **本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で、通常と reduced motion の両方・375px と 1280px の画面録画を PR に載せる**（D4・D44）。相互レビューのエンジニアとディレクタも自分で起動して録画して確かめた | 画面録画と、PR 本文の「相互レビューの記録」・ディレクタの判定 |
| ★ 純関数（張り付きの判定・フォーカスを送る量・残り時間と期限の文）の全部の分岐にテストがある（E6）。今の `BottomActionBar.test.tsx` が通る | `sticky-bar-geometry.test.ts`・`resume-text.test.ts` |
| ★ 文言のルール（中黒で並べない、数字と単位の間に半角スペース）を守る（B5）。色の直書きが無い（C3）。期限が近いことを色だけで伝えない（C6） | 画面の文言と上のコマンド |
| ★ 読み込み後にレイアウトがずれない（C10） | 開始確認の再開の Lighthouse の CLS 0.1 以下 |

## 次の step での利用

- **`BottomActionBar` を使う次の画面**（文法の確認問題の「答え合わせ」M3-5、プランの画面 M5-5 など）：張り付いている間の淡い地とフォーカスの送り方が、`BottomActionBar` に置くだけで効く。区画は `surface` の地（カード・パネル）の中に置く。別の地の上に置くときは淡い地の色を合わせる（design-system.md の「張り付く主要ボタンの区画」）
- **M1-12a より先に切った web のブランチ**：`BottomActionBar` を使う画面を足すなら、この step のマージの後に rebase する（ロードマップの「`BottomActionBar` を使う次の画面より先に入れる」）
- **意図的に省いたもの**：上のバー（`AppShell` の上の固定のバー）の下端の切れ目。今回の判定では切れていなかったので変えない。品質ゲートの C13 は上のバーにも当たるので、上のバーを変える step で同じ作り（淡い地）にする
