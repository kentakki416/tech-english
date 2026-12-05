# step5: ホームのボード（M2-5）

ホームのボードの場所（M1-7 の `BoardPlaceholder`）を学習パスのボードに置き換える。ユニットの見出しの帯、キーキャップの形のマス、ユニットの最後の報酬のマス（閉じた蛍籠。O13）、マスどうしをつなぐ点線の弧、現在地のマスに立つルミを描き、ホームの主要ボタン「続きから」を現在地のマスの隣の「次の 1 マス」のカードに置く（D55 (1)。主要ボタンとボードを離さない）。

O16 で、ボードは文法の章の 1 本道になった（`relaunch/decisions.md` の D68）。1 ユニット = 文法の 1 章で、マスは読む節 → 解く節 → 章末テスト（ユニットの最後。報酬のマス）。読解と単語のマスは無く、M2 の「準備運動」のユニットも無い（M2-2r）。次の 1 マスのカードはいつも文法の次のマスにし、期限のある挑戦中の読解の問題はボードの上の知らせ（副のボタン）に出す。見える章が無いときと全部の章を終えたときの主要ボタンは「読みたい記事を選ぶ」（D71 (1)）。挑戦中の知らせ・見える章が無いとき・全部の章を終えたときの見た目と文言、読解の一覧への副の入口の場所と見た目は**デザイナが決める**（M0-6）。この設計書のその部分の見た目と文言は仮で、デザイナの案に合わせて直してから着手する。仕様は [README の「学習パスの形」「マスの状態」](../README.md#学習パスの形)、見た目の値は [learning-path-motion.md](../../../relaunch/design/learning-path-motion.md) が正本。

この step では演出をしない。演出待ちのマス（`pending_celebration_tile_keys`）も、api の返す状態（完了）のまま描く。ジャンプは step6（M2-6）が足す。そのため `PathBoard` は「api が返した状態」をそのまま描く作りにし、step6 が「演出の前の状態に巻き戻して描き、順に進める」層を被せられるように、マス・ルミ・点線を状態を受けて描く小さな部品に分けておく。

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

| Route | コンポーネント | 概要 |
| --- | --- | --- |
| `/` | Server（`app/(with-nav)/(home)/page.tsx`）+ Client（`PathBoard`） | ホームのボード。今日のパネルの主要ボタンを現在地のマスへ |

### 呼び出す API

| メソッド / パス | 呼び出すタイミング | 経路 | 認証 |
| --- | --- | --- | --- |
| `GET /api/path` | ホームを描くとき | Server Component（`pathApi.get`） | 必須 |
| `GET /api/user` | 同上（タイムゾーン。ナビと 1 回の取得） | Server Component（`getUser`） | 必須 |
| `GET /api/user/stats`・`GET /api/vocabulary/summary`・`GET /api/attempt/in-progress`（M1-7・M2-5a） | 同上（今のまま） | Server Component | 必須 |

`GET /api/path` のレスポンスは `getLearningPathResponseSchema`（型 `GetLearningPathResponse`）を、M2-2r と M3-7a の後の形で使う。マスの `kind` は `grammar_section`・`grammar_test` の 2 つ、ユニットに `chapter_key`、節のマスの `target` に節の種類 `section_type`（`read`・`practice`。M3-7a が足す）。ローカルは下書きの章も見えるので、M3-1 の見本の章（受動態）が 1 つめのユニットになる。

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/features/path/path.api.ts`（新規） | `pathApi.get` |
| `apps/web/src/features/path/path-layout.ts`（新規） | マスの横のずれ・縦の位置・線の弧・スクロールの位置の純関数 |
| `apps/web/src/features/path/path-labels.ts`（新規） | 読み上げのラベル・行き先の URL・アイコン・補足の文の純関数 |
| `apps/web/src/features/home/home-state.ts` | `determineHomeState` の「初めて」をボードのマスで決める形に、`resolveHomePrimaryAction` を現在地のマスとパスの状態（見える章が無い・全部完了・読み込めない）を受ける形に変える。挑戦中は主要ボタンから外し、知らせの中身を `describeResumableAttempt` で作る。`getHourInTimeZone`・`shouldLumiSleep` を足す |
| `apps/web/src/components/features/path/PathBoard.tsx`（新規） | ボード（Client） |
| `apps/web/src/components/features/path/PathUnitHeader.tsx`（新規） | ユニットの見出しの帯 |
| `apps/web/src/components/features/path/PathTile.tsx`（新規） | マス（キーキャップ） |
| `apps/web/src/components/features/path/PathTileIcon.tsx`（新規） | マスのアイコン（SVG）。読解・単語・文法の形は `NAV_ICON_PATHS` から読む |
| `apps/web/src/components/features/navigation/nav-icon-paths.ts`（新規） | ナビ・マス・文法で共有するアイコンの形 `NAV_ICON_PATHS`（`NavIcon.tsx` から移し、`grammar` を足す） |
| `apps/web/src/components/features/navigation/NavIcon.tsx` | `ICON_PATHS` を消し、`NAV_ICON_PATHS` を読む（見た目は変わらない） |
| `apps/web/src/components/features/path/PathConnectors.tsx`（新規） | マスどうしの点線の弧（SVG） |
| `apps/web/src/components/features/path/PathLumi.tsx`（新規） | 現在地のルミと影。報酬のマスでは籠の内側の手前に立つ |
| `apps/web/src/components/features/path/PathNextCard.tsx`（新規） | 「次の 1 マス」のカード。ホームの主要ボタンを現在地のマスの横（ボードの列が 624px 未満ならマスの下）に置く。「スタート」の吹き出しの代わり（D55 (1)） |
| `apps/web/src/components/features/path/PathRewardCage.tsx`（新規） | 報酬のマスの外側の奥に蛍籠を置く |
| `apps/web/src/components/features/path/FireflyCage.tsx`（新規） | 閉じた籠・開いた籠の絵（M2-11 の WebP。開く動きは step6 が足す） |
| `apps/web/src/components/features/path/PathBoardUnavailable.tsx`（新規） | ボードを読み込めなかったとき。主要ボタン（おすすめの 1 問など）を持つ |
| `apps/web/src/components/features/path/PathBoardEmpty.tsx`（新規） | 見える章が無いとき（文法の章が 1 つも公開されていない）。主要ボタン「読みたい記事を選ぶ」を持つ。見た目と文言はデザイナ |
| `apps/web/src/components/features/home/ResumeAttemptNotice.tsx`（新規） | 期限のある挑戦中の読解の問題の知らせ（題・期限までの残り・副のボタン「続きを解く」）。ボードの上に置く。見た目と置き場所はデザイナ |
| `apps/web/src/components/features/path/use-element-width.ts`（新規） | ボードの幅を測る hook |
| `apps/web/src/components/features/home/BoardPlaceholder.tsx` | 消す |
| `apps/web/src/components/features/home/TodayPanel.tsx` | 主要ボタンを外し、見出しを「今日の記録」にする。1024px 以上は sticky、1024px 未満は週の目標と単語の復習を開閉にする（D55 (1)・D46 (4)）。読解の一覧への副の入口を足す（場所と見た目はデザイナ。D71 (1)） |
| `apps/web/src/components/ui/Lumi.tsx` | M1-15 がマージ済みなら変えない（`sleepy` の WebP と SVG、`resolveLumiSrc(pose, size)` が入っている）。M1-15 より先なら、ポーズ `sleepy` を今の形（SVG）で足し、M1-15 が WebP に替える（`isEager` は M1-8 で足してある） |
| `apps/web/test/components/ui/Lumi.test.tsx` | ポーズの一覧に `sleepy` を足す。ポーズの一覧は `satisfies Record<LumiPose, true>` で作ってあり、`LumiPose` にポーズを足すとこのテストに足すまで型エラーになる（足したポーズの SVG の `id` の頭と gzip 後の重さも同じテストが確かめる。M2-6・M2-7・M2-10 も同じ） |
| `apps/web/public/characters/lumi/lumi-sleepy.svg`（新規） | 試作の `lumi-sleepy.svg`（`id` を直す）。48px 以下で使う |
| `apps/web/src/app/globals.css` | ユニットの帯・ルミの影の色とマスの影のトークンを足す |
| `apps/web/src/app/(with-nav)/(home)/page.tsx` | パスと自分の取得を足し、ボードを置く |
| `apps/web/src/app/(with-nav)/(home)/loading.tsx` | ボードの場所の骨組みを帯とマスの形にする |
| `apps/web/test/features/path/path-layout.test.ts`（新規）・`path-labels.test.ts`（新規）・`test/features/home/home-state.test.ts` | テスト |
| `docs/screenshots/web-path-board/` | before / after と画面録画（D4） |

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| ボード | `relaunch/design/prototypes/index.html` の「学習パス」（`buildBoard`・`placeLumi`・`linkPath`、CSS の `.tile`・`.unit-banner`・`.lumi-*`） | マスの大きさ・厚み・影、3 状態の色、点線の弧、ルミの足の位置 |
| ホーム | `relaunch/design/screens.md` の「ホーム（学習パス）」 | 中央のパス（最大 480px）と右の今日のパネル、スマホはパスの上に今日のパネル |
| ホームの配置（主要ボタンの置き場所） | `relaunch/design/prototypes/home-board-layout/index.html?option=a` と `relaunch/design/learning-path-motion.md` の「ホームでの置き方（次の 1 マスのカード）」 | 主要ボタンを現在地のマスの隣のカードに置く。ボードの列が 624px 以上（1280px の画面）はマスの内側の横、未満はマスの下。今日のパネルは記録だけ（右の列で sticky）。デザイナが 1280×800・1024×768・375×667 で 3 案を比べた画像とその理由も同じ節にある |
| ルミ | M1-15 の WebP（48px 以下は `relaunch/design/prototypes/character/lumi-idle.svg`・`lumi-sleepy.svg`） | 待機と眠い |
| 報酬のマス | `relaunch/design/learning-path-motion.md` の「報酬のマス」と `relaunch/design/prototypes/3d/screenshots/board-last-tile-sequence.png` | 籠は外側の奥、ルミは内側の手前。重ならず、375px でもボードの枠に収まる。O16 で報酬のマスは章末テストのマスになる |
| 挑戦中の読解の知らせ・見える章が無いとき・全部の章を終えたとき・読解の一覧への副の入口（O16） | **デザイナが決める**（M0-6。`learning-path-motion.md` の「ホームでの置き方」と `home-board-layout` の見本に足す） | 決まるまで、この設計書の文言と見た目は仮。主要ボタンが 1 つ（カードの中）であることと、知らせのボタンが副であることは変えない |

モックとの違い：

- 「UNIT 1」の英字は、品質ゲートの B5（英語の表示名を増やさない）に合わせて「ユニット 1」にする。書体（Rubik の太字・字間）はモックのまま
- モックの「START」の吹き出しは置かず、次の 1 マスのカードに替える（D55 (1)。主要ボタンが 2 つに見えないように）
- 見出しの帯の「文法ガイド」（章のトップへ）は、章のトップ（M3-3）ができてから足す。M2-5 と M3-3 のうち後からマージする方が足す（D71 (1)）
- 現在地のマスの中の段階の点（`.pips`）は、マスの「途中」を出さないので置かない（README の「M2 で作らないもの」）
- マスのアイコンは試作の本・カード・Aa ではなく、ナビと同じ形にする。読む節は文法の開いた本、解く節は鉛筆、章末テストは星（1 つの意味に 1 つの形。`design-system.md` の「アイコン」、D45 (5)）。鉛筆の形はデザイナが `design-system.md` のアイコンに足す（文法の目次・章のトップの解く節の印と同じ形にする）

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step2（M2-2）・M2-2r | `GET /api/path`、`@repo/api-schema` の `getLearningPathResponseSchema`（マスは文法の 2 種類だけ） | 前提 |
| M3-7a（grammar の step7a） | `GET /api/path` が教材のカタログから文法のユニットを返す。`units[].chapter_key`、節のマスの `target.section_type` | **着手の前提**（これが無いとボードに描くユニットが無い） |
| M3-4（grammar の step4） | 文法の節のページ `/grammar/[chapter]/[section]`（現在地のマスと主要ボタンの行き先） | **マージの前提**（無いと現在地のマスが 404 になる）。章末テストのマス（M3-6）は未到達のうちは押せないので待たない |
| M2-5a（#183） | `GET /api/attempt/in-progress`・`findResumableAttempt` | 前提（マージ済み）。挑戦中の読解の知らせに使う |
| M1-7（design-foundation step7） | `(with-nav)/(home)/page.tsx`・`TodayPanel`・`home-state.ts` の `determineHomeState`・`resolveHomePrimaryAction`・`BoardPlaceholder` | 前提。`BoardPlaceholder` を消してボードに置き換える |
| M1-8（design-foundation step8） | `Lumi` | 前提。`sleepy` を足す |
| M1-9（design-foundation step9） | `(home)/loading.tsx`・`Skeleton` | 前提。ボードの場所の骨組みを変える |
| M1-3（design-foundation step3） | `Panel`・`ButtonLink`・`ProgressBar` | 前提 |
| M1-11（#176） | ナビのアイコンの線画（`NavIcon.tsx` の `ICON_PATHS`） | 前提。形を `nav-icon-paths.ts` に移してマスと共有する |
| M2-11 | 蛍籠の静止画 `firefly-cage-closed-240.webp`・`firefly-cage-opened-240.webp` | 前提。O15（ルミの作り方）が決まるまで止まっている（D67） |
| デザイナ（M0-6） | 挑戦中の読解の知らせ・見える章が無いとき・全部の章を終えたときの見た目と文言、読解の一覧への副の入口、解く節の鉛筆のアイコン | 前提。決まったらこの設計書の仮の部分を直してから着手する |
| M1-2（design-foundation step2） | 学習パスのトークン（`tile-*-top`・`tile-*-wall`・`rounded-tile`・`animate-ring-pulse`・`animate-bob`・`shadow-glow-primary`・`on-select`・`font-display`） | 前提。無いものだけ足す |

## 処理フロー

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant P as (home)/page.tsx
    participant API as Express API
    participant H as home-state.ts / path-labels.ts
    participant B as PathBoard（Client）

    U->>P: / を開く
    par
        P->>API: GET /api/path（失敗なら null）
    and
        P->>API: GET /api/user（getUser。ナビと 1 回）
    and
        P->>API: M1-7・M2-5a の 3 つ（stats・単語帳・挑戦中）
    end
    API-->>P: path・user・stats ほか
    P->>H: determineHomeState・findCurrentTile・resolveHomePrimaryAction
    H-->>P: 主要ボタン（現在地の文法のマスへ。見える章が無い・全部完了なら読解の一覧へ）
    P->>H: findResumableAttempt・describeResumableAttempt
    H-->>P: 挑戦中の読解の知らせ（無ければ出さない）
    P->>H: getHourInTimeZone・shouldLumiSleep
    H-->>P: ルミのポーズ（idle / sleepy）
    P-->>U: 今日のパネルとボード（Server で描いた HTML）
    B->>B: ボードの幅を測り、点線の弧を描く
    B->>B: 現在地のマスが上から 40% に来て、次の 1 マスのカードも画面に入るようにスクロール
    U->>B: マスを押す
    alt 完了・現在地
        B->>U: マスの行き先へ（読解・単語帳）
    else 未到達
        B-->>U: 「前のマスを終えると開きます」を 2.5 秒出す
    end
```

### 処理の流れ

1. `pathApi.get()` を、M1-7・M2-5a の 3 つの取得と `getUser()` と並べて取得する。パスの取得の失敗は null にし、ボードの場所に「ボードを読み込めませんでした」を出す（ホームは落とさない）
2. `determineHomeState` で状態（初めて・学習中・今日の分を終えた）を決める。「初めて」はボードのマスが 1 つも埋まっていないこと（パスが取れなければ M1-7 のまま読解の挑戦の数）。`findCurrentTile` で現在地のマスを引き、`resolveHomePrimaryAction` で主要ボタンを決める（現在地の文法のマスの行き先。見える章が無い・全部完了なら「読みたい記事を選ぶ」。パスが取れなければ M1-7 のまま）
3. 期限のある挑戦中の読解の問題があれば、`describeResumableAttempt` で知らせの中身（題・期限までの残り・行き先）を作り、ボードの上に `ResumeAttemptNotice` を出す。主要ボタンは変えない（D71 (1)）
4. `getHourInTimeZone(new Date(), user.timezone)` と、今日学んだか（`isStudiedToday`）から `shouldLumiSleep` でルミのポーズを決める
5. 見える章が無い（`units` が空）なら `PathBoardEmpty`、あれば `PathBoard` を描く。マスの横の位置は CSS（コンテナの幅の単位 `cqw`）で決めるので、サーバーで描いた HTML の時点で正しい位置に出る
6. ブラウザで、ボードの幅を測ってから点線の弧を描き、現在地のマスが画面の上から 40% あたりに来て、次の 1 マスのカード（主要ボタン）の下端も画面に入るようにスクロールする（もう見えていれば動かさない）
7. 完了・現在地のマスはリンク、未到達のマスはボタンにし、押すと小さな案内を出す

## 画面の状態

| 状態 | 条件 | ボード | 主要ボタン（次の 1 マスのカード） |
| --- | --- | --- | --- |
| 0 マス | 埋まったマスが無い | 最初のマス（1 章の 1 つめの読む節）にルミと次の 1 マスのカード。ほかは灰色 | 見出し「最初のマスから始めましょう」、「始める」、補足「受動態の基本（約 9 分）」 |
| 途中 | 一部が埋まっている | 埋まったマスは黄緑、点線も黄緑。現在地にルミ | 「今日の 1 マスを進めましょう」「続きから」（今日の分を終えた人は「今日の分は終わりました」「もう 1 マス進める」） |
| ユニットの最後 | 現在地がユニットの最後のマス（章末テスト。報酬のマス） | 最後のマスの外側の奥に閉じた蛍籠、内側の手前にルミ。帯のバーが 4 / 5 | 同上。補足「章末テストの名前（約 10 分）」 |
| 全部完了 | `is_completed` が true（見える章のマスを全部終えた） | 全部のマスが黄緑。ルミは最後のマスに立ち、カードも最後のマスに付ける。ボードの下に「次の章は準備ができたら出ます」（仮。デザイナ） | 「すべての章を終えました」（仮）「読みたい記事を選ぶ」（`/passages`。D71 (1)） |
| 見える章が無い | `units` が空（文法の章が 1 つも公開されていない） | ボードの場所に `PathBoardEmpty`：考えるルミと「文法の章を準備しています」（仮。デザイナ） | 「読みたい記事を選ぶ」（`/passages`）を `PathBoardEmpty` の中に置く |
| 挑戦中の読解がある | `GET /api/attempt/in-progress` が 1 つ以上 | ボードの上に `ResumeAttemptNotice`（「挑戦中の問題」「『題』の続き。あと N 時間で期限切れになります」、副のボタン「続きを解く」。仮。見た目と置き場所はデザイナ） | 変わらない（カードの文法の次のマス。D71 (1)） |
| 夜 | ユーザーのタイムゾーンで 18 時以降、今日まだ学んでいない | 現在地のルミが `sleepy` | 変わらない |
| 読み込み中 | ― | 帯と 5 つのマスの形の骨組み（`(home)/loading.tsx`） | 骨組み |
| エラー | `GET /api/path` の失敗 | ボードの場所に考えるルミと「ボードを読み込めませんでした」「開き直す」（文字のリンク） | ボードの場所のカードの中に M1-7 のまま（おすすめの 1 問）。挑戦中の読解の知らせは上に出る |

| マスの状態 | 見た目 | 要素 | 押したとき |
| --- | --- | --- | --- |
| 完了 | 黄緑のグラデーション、厚みは `primary-deep`、光、✓ | リンク | 中身をもう一度（節のページ・章末テスト。復習） |
| 現在地 | `tile-current-*`、外に 3px の黄緑の輪が脈打つ、アイコンが黄緑 | リンク | 中身を開く（節は `/grammar/{章}/{節}`、章末テストは `/grammar/{章}/test`） |
| 未到達 | `tile-locked-*`、アイコンが `fg-faint` | ボタン | 「前のマスを終えると開きます」（棚の `/grammar` からは今のまま読める。O3） |
| 鍵・取り残し | M3 の基礎編では返らない。鍵は未到達と同じ見た目のボタン、取り残しは未到達の見た目のリンク | ― | 鍵は「Pro のプランで開きます」（M5-4 で案内に変える） |

## 設計方針

- **マスの横の位置は CSS で決める**。`left: calc(50% + {ずれ} * min(1px, (100cqw - 100px) / 260))` にし、ボードを `@container` にする。motion の「振れ幅は画面幅に合わせて縮める（`min(1, (幅 - 100) / 260)`）」を CSS で書いたもの。JS で幅を測ってから並べると、サーバーで描いた HTML の位置が違って読み込みの後にずれる（CLS）ので採らない
- **点線の弧だけは幅を測ってから描く**。SVG の道の座標は `cqw` で書けないので、`ResizeObserver` でボードの幅を測り、`calculateTilePoints` で CSS と同じ式から座標を出す。弧は飾りで、後から重ねても場所を取らない（`absolute`）のでずれない。CSS の式と JS の式が食い違わないことは `calculateSwing` のテストで見る
- **縦は 125px 間隔**、最初のマスは区画の上から 100px（ルミの頭が見出しの帯に重ならないように。試作の 60px から下げた）、最後のマスの下に 72px。ユニットごとに左右を反転する（motion）。ずれの値 `-30 / +40 / +68 / +10 / -70 / -104` は 6 つで繰り返す
- **ルミは現在地のマスと同じ CSS の位置に置く**。足をマスの上面の奥（中心から 20px 上）に合わせる。報酬のマスだけは、籠に重ならないよう籠の内側の手前（中心から横に ±24px・下に 6px）に立たせる（`resolveLumiStand`）。全部完了のときは最後のマスに立たせる。ルミは飾り（`alt=""`）で、情報はマスの読み上げのラベルで伝える。ルミの要素は「影・動かす箱・跳ねる箱・つぶれる箱」の入れ子にしておく（step6 が別々に動かす）
- **主要ボタンは「次の 1 マス」のカードに入れ、現在地のマスに付ける**（D55 (1)。#179 のディレクタの判定：1280px でボードと右の列の主要ボタンが離れていた）。デザイナが 3 案（カードを付ける・右の列に残して印を付ける・ボードの上に帯）を 1280×800・375×667 で比べ、ボタンと現在地のマスが隣り合い、現在地へ送った後も必ず見えるこの案にした（比べた画像と数値は `learning-path-motion.md` の「ホームでの置き方」）。カードは上に「3 / 5 マス目」、主要ボタンの見出し・補足・ボタン（`HomePrimaryAction` をそのまま使う）。今日のパネルは記録だけにし、主要ボタンを持たない。「スタート」の吹き出しは置かない（同じ行き先の入口が 2 つに見えるため）
- **カードはいつも文法の次のマスにする**（D71 (1)）。期限のある挑戦中の読解の問題があっても主要ボタンを挑戦にしない（D46 (2)・D52・D64 (1) を改めた）。文法のマスに付いたカードから読解へ行くと、マスと行き先が食い違うため。挑戦中は `ResumeAttemptNotice`（副のボタン）で知らせ、期限が切れる前に戻れるようにする。挑戦中が 2 つ以上でも、知らせは先に期限が切れる 1 つだけ（D52 (1)。`findResumableAttempt` のまま）
- **「初めて」はボードのマスが 1 つも埋まっていないこと**で決める（D71 (1)）。読解を何問も解いた人でも、文法の 1 マス目の前なら「最初のマスから始めましょう」にする。パスが取れないときは M1-7 のまま読解の挑戦の数で決める
- **見える章が無いときと全部の章を終えたときは、主要ボタンを「読みたい記事を選ぶ」（`/passages`）にする**（D71 (1)）。どちらもボードに進めるマスが無く、読解は記事を自分で選ぶ（O16）。見える章が無いのは本番で文法の章を 1 つも公開していないときだけ（ローカルは下書きが見える。`GRAMMAR_SHOW_DRAFTS=false` で起こせる）
- **読解の一覧への副の入口を 1 つ置く**（D71 (1)）。ボードに読解が無くなったので、ホームから記事を選びに行ける道を残す。主要ボタンにしない（C1）。場所（今日の記録の行・ボードの下など）と見た目はデザイナが決める。この設計書では仮に今日の記録の連続学習日数の下に行を置く
- **カードの置き場所は CSS で決める**（マスと同じく、読み込みの後にずれないように）。ボードの列（`page.tsx` の列の要素）を `@container/board-column` にし、列が 624px 以上ならマスの内側の横（マスが中央より右＝ずれが 20px より大きいなら左、そうでなければ右。マスの端から 18px、上端はマスの中心より 56px 上、幅 240px）、624px 未満ならマスの下（上端はマスの中心から 52px 下、幅 `min(ボードの幅 − 8px, 300px)`、マスの中心に合わせてボードの 4px 内側に収める）。624px は、ボード（最大 480px）の外にカードがはみ出す分（最大 67px）を列が持てる幅。横に出すときはボードの外にはみ出してよい（`overflow` を切らない）。マスの下に出すときは、後ろのマス（未到達）の上に重ねる（`z-20`）
- **現在地が最後のマスで、カードをマスの下に出すときは、トラックの下に 176px の余白（`margin-bottom`）を足す**（カードの高さの分。足さないと送ってもカードが下のタブの裏に残る。トラックは高さを `style` で決めているので `padding` では伸びない）
- **報酬のマス（ユニットの最後）**：上面を 96 × 80px にし、アイコンの代わりに閉じた蛍籠（M2-11 の WebP、高さ 52px）を置く（O13。learning-path-motion.md の「報酬のマス」）。籠はマスの外側（画面の端の側）の奥、ルミは内側（中央の側）の手前。外側の判定はカードと同じ境目（ずれが 20px より大きければ籠が右）にし、カードがいつも籠と反対側に出るようにする。完了したら籠は開いた形の静止画にし、上面の右上に小さな ✓（直径 18px）を出す。ルミの足のずれと籠の側は、step6 が跳ぶ距離を測れるようにマスの `data-lumi-stand-x`・`data-lumi-stand-y`・`data-cage-side` に書く
- **完了・現在地のマスはリンク（`next/link`）、未到達はボタン**。押せないマスもフォーカスでき、押すと理由を出す（何も起きないボタンにしない）。案内は `role="status"` で読み上げ、2.5 秒で消す
- **読み上げのラベル**は「ユニット 1 マス 3 読解 現在地 約 10 分」（ロードマップの完了条件の形）。ルミは `aria-hidden`。カードは見出しを持つ `section` にし、主要ボタンはマスのリンクより後（読み上げの順で、マスの説明の後にボタン）に置く
- **マスの行き先は api の `target` から web で URL にするだけ**（`resolveTileHref`）。どのマスが押せるか・現在地はどこかは api が決めた `state` を使い、web で判定しない（R5）。完了したマスも同じ節のページ・章末テストを開く（復習。節のページは完了済みなら答えた問題と結果を並べる。M3-5）
- **読む節と解く節でアイコンを分ける**（grammar の README の「読む節と解く節」）。節の種類は api の `target.section_type`（M3-7a）で受け、web で節のキーから推測しない
- **主要ボタンの行き先は現在地のマス**（M1-7 の「M2-5 で現在地のマスに置き換える」）。見出しと文言は 3 つの状態（初めて・学習中・今日の分を終えた）で変え、行き先と補足は現在地のマスで決める。補足は「受動態の基本（約 9 分）」（B5 の中黒を使わない）
- **今日のパネルは「今日の記録」にし、1024px 未満では畳む**（D46 (4) から主要ボタンを抜いた形）。見出し「今日の記録」と連続学習日数の行だけを出し、週の目標と今日の単語の復習は開閉（`details`）にする。1024px 以上は右の列で全部の行を出し、`sticky`（`top-10`）にしてボードを送っても見えるようにする。主要ボタンはカードにあるので、パネルを畳んでもファーストビューの主要ボタンは減らない
- **現在地へのスクロール**：開いたときに現在地のマスが画面の上から 40% に来るようにし、あわせて**カードの下端が画面（1024px 未満は下のタブの上端から 16px 上）に入る**ようにする。両方を満たせないときはカードを優先する。すでにその位置より上に見えていれば動かさない。主要ボタンはカードにあるので、送った後もファーストビューに入る（C1。デザイナが見本で、1280×800・1024×768・375×667 × 1 マス目・3 マス目・最後のマス・挑戦中・今日の分を終えた、の全部で確かめた）
- **夜のルミ**：ユーザーのタイムゾーンで 18 時以降、今日まだ学んでいなければ `sleepy`（README の未決 12）。時刻はサーバーで `Intl.DateTimeFormat` から求める（ブラウザの時計ではなく、学習記録と同じユーザーのタイムゾーン）
- **パスの取得の失敗ではホームを落とさない**。ボードの場所に理由と「開き直す」（文字のリンク）を出し、同じカードに主要ボタン（M1-7 の「おすすめの 1 問」）を置く（B4 のエラーの状態）。挑戦中の読解の知らせはパスと別の取得なので、パスが取れなくても出る
- **色はトークンだけ**（C3）。デザインシステムの表に無い色（ユニットの帯の藍のグラデーション・帯の厚み・ルミの影）とマスの影を `globals.css` の `@theme` に足す。マスの影は側面の色（`--wall`）をマスごとに変えるので、影のトークンの中で `var(--wall)` を使い、マスの状態のクラスで `--wall` を決める
- **ボードは Client Component**（幅の測定・スクロール・案内の表示）。マス・帯・アイコンは `"use client"` を付けない部品にし、`PathBoard` の中で使う
- **読む節のアイコンはナビの文法と同じ形を使い、形の `d` はナビのアイコンの置き場所の 1 か所（`navigation/nav-icon-paths.ts` の `NAV_ICON_PATHS`）にまとめる**（D45 (5)）。マスとナビで別に写すと、どちらかを直したときに形がずれ、「1 つの意味に 1 つの形」が崩れる。マスにしか出ない ✓・星と、解く節の鉛筆（デザイナが `design-system.md` に足す形）は `PathTileIcon` に置く（ユニットの最後は蛍籠の絵にする）。アイコンの名前はナビの項目にそろえる（`grammar`）

## 対応内容

### `apps/web/src/features/path/path.api.ts`（新規）

```ts
import "server-only"

import { type GetLearningPathResponse, getLearningPathResponseSchema } from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

export const pathApi = {
  get: async (): Promise<GetLearningPathResponse> => {
    const raw = await apiClient.get<unknown>("/api/path")
    return getLearningPathResponseSchema.parse(raw)
  },
}
```

### `apps/web/src/features/path/path-layout.ts`（新規）

```ts
export type TilePoint = {
  x: number
  y: number
}

export const TILE_OFFSETS = [-30, 40, 68, 10, -70, -104] as const

export const TILE_SPACING = 125

export const TRACK_PADDING_TOP = 100

export const TRACK_PADDING_BOTTOM = 72

export const LUMI_LIFT = 20

const SWING_MIN_WIDTH = 100

const SWING_RANGE = 260

const NEXT_CARD_LEFT_THRESHOLD = 20

const SCROLL_ANCHOR_RATIO = 0.4

export const calculateSwing = (boardWidth: number): number =>
  Math.max(0, Math.min(1, (boardWidth - SWING_MIN_WIDTH) / SWING_RANGE))

export const resolveTileOffset = (tileIndex: number, unitIndex: number): number => {
  const offset = TILE_OFFSETS[tileIndex % TILE_OFFSETS.length]
  return unitIndex % 2 === 0 ? offset : -offset
}

export const calculateTileTop = (tileIndex: number): number => TRACK_PADDING_TOP + tileIndex * TILE_SPACING

export const calculateTrackHeight = (tileCount: number): number =>
  TRACK_PADDING_TOP + Math.max(0, tileCount - 1) * TILE_SPACING + TRACK_PADDING_BOTTOM

export const buildTileLeft = (offset: number): string =>
  `calc(50% + ${offset} * min(1px, (100cqw - ${SWING_MIN_WIDTH}px) / ${SWING_RANGE}))`

export const calculateTilePoints = ({
  boardWidth,
  tileCount,
  unitIndex,
}: {
  boardWidth: number
  tileCount: number
  unitIndex: number
}): TilePoint[] =>
  Array.from({ length: tileCount }, (_, tileIndex) => ({
    x: Math.round(boardWidth / 2 + resolveTileOffset(tileIndex, unitIndex) * calculateSwing(boardWidth)),
    y: calculateTileTop(tileIndex),
  }))

export const buildConnectorPath = (from: TilePoint, to: TilePoint): string => {
  const controlX = (from.x + to.x) / 2 + (to.x > from.x ? 26 : -26)
  const controlY = (from.y + to.y) / 2
  return `M${from.x} ${from.y + 34} Q${controlX} ${controlY} ${to.x} ${to.y - 36}`
}

export const isNextCardOnLeft = (offset: number): boolean => offset > NEXT_CARD_LEFT_THRESHOLD

export type CageSide = "left" | "right"

const REWARD_LUMI_STAND = { x: 24, y: 6 }

const REWARD_CAGE_POINT = { x: 22, y: -12 }

/**
 * 籠は外側（画面の端の側）に置く。境目を次の 1 マスのカードと同じにして、カードがいつも籠と反対側に出るようにする
 */
export const resolveCageSide = (offset: number): CageSide => (isNextCardOnLeft(offset) ? "right" : "left")

export const resolveLumiStand = ({ isReward, offset }: { isReward: boolean, offset: number }): TilePoint => {
  if (!isReward) return { x: 0, y: -LUMI_LIFT }
  return { x: resolveCageSide(offset) === "left" ? REWARD_LUMI_STAND.x : -REWARD_LUMI_STAND.x, y: REWARD_LUMI_STAND.y }
}

export const resolveCagePoint = (offset: number): TilePoint => ({
  x: resolveCageSide(offset) === "left" ? -REWARD_CAGE_POINT.x : REWARD_CAGE_POINT.x,
  y: REWARD_CAGE_POINT.y,
})

export const NEXT_CARD_BELOW_SPACE = 176

export const calculateScrollTarget = ({
  bottomInset,
  cardBottom,
  elementTop,
  scrollY,
  viewportHeight,
}: {
  bottomInset: number
  cardBottom: number
  elementTop: number
  scrollY: number
  viewportHeight: number
}): number | null => {
  const tileTarget = scrollY + elementTop - viewportHeight * SCROLL_ANCHOR_RATIO
  const cardTarget = scrollY + cardBottom - (viewportHeight - bottomInset)
  const target = Math.round(Math.max(tileTarget, cardTarget))
  return target > scrollY ? target : null
}
```

### `apps/web/src/features/path/path-labels.ts`（新規）

マスは文法の節と章末テストだけ（M2-2r）。節の種類（読む節・解く節）は api の `target.section_type`（M3-7a）で受ける。

```ts
import type { GetLearningPathResponse } from "@repo/api-schema"

export type LearningPathUnit = GetLearningPathResponse["units"][number]

export type LearningPathTile = LearningPathUnit["tiles"][number]

export type PathTileIconName = "check" | "grammar" | "practice" | "reward" | "star"

const TILE_STATE_LABEL: Record<LearningPathTile["state"], string> = {
  completed: "完了",
  current: "現在地",
  locked: "鍵",
  stranded: "未完了",
  upcoming: "未到達",
}

const describeTileKind = (tile: LearningPathTile): string => {
  if (tile.target.type === "grammar_test") return "章末テスト"
  return tile.target.section_type === "practice" ? "解く節" : "読む節"
}

export const buildTileAriaLabel = ({
  tile,
  tileIndex,
  unitOrder,
}: {
  tile: LearningPathTile
  tileIndex: number
  unitOrder: number
}): string =>
  `ユニット ${unitOrder} マス ${tileIndex + 1} ${describeTileKind(tile)} ${tile.title} ${TILE_STATE_LABEL[tile.state]} 約 ${tile.minutes} 分`

export const formatTileCaption = (tile: LearningPathTile): string => `${tile.title}（約 ${tile.minutes} 分）`

export const buildUnavailableTileHint = (tile: LearningPathTile): string =>
  tile.state === "locked" ? "Pro のプランで開きます" : `「${tile.title}」は前のマスを終えると開きます`

/**
 * 読む節はナビの文法と同じ開いた本、解く節は鉛筆、章末テストは星（1 つの意味に 1 つの形）
 */
export const resolveTileIcon = ({
  isLastOfUnit,
  tile,
}: {
  isLastOfUnit: boolean
  tile: LearningPathTile
}): PathTileIconName => {
  if (isLastOfUnit) return "reward"
  if (tile.state === "completed") return "check"
  if (tile.target.type === "grammar_test") return "star"
  return tile.target.section_type === "practice" ? "practice" : "grammar"
}

const convertSectionKeyToPath = (sectionKey: string): string => `/grammar/${sectionKey.replace(".", "/")}`

/**
 * 完了したマスも同じ節・章末テストを開く（復習）
 */
export const resolveTileHref = (tile: LearningPathTile): string | null => {
  if (tile.state === "locked" || tile.state === "upcoming") return null
  return tile.target.type === "grammar_section"
    ? convertSectionKeyToPath(tile.target.section_key)
    : `/grammar/${tile.target.chapter_key}/test`
}

export const findCurrentTile = (units: LearningPathUnit[], currentTileKey: string | null): LearningPathTile | null => {
  if (currentTileKey === null) return null
  for (const unit of units) {
    const tile = unit.tiles.find(candidate => candidate.key === currentTileKey)
    if (tile) return tile
  }
  return null
}

export const findLastTileKey = (units: LearningPathUnit[]): string | null => units.at(-1)?.tiles.at(-1)?.key ?? null

export const countCompletedTiles = (units: LearningPathUnit[]): number =>
  units.reduce((sum, unit) => sum + unit.completed_tile_count, 0)
```

- 節のキーは `{章のキー}.{節の名前}`（grammar の README）なので、URL は最初の `.` を `/` にするだけ
- 鍵（Pro の章）と取り残しは M3 の基礎編では返らない。返ったときの見た目は「マスの状態」の表のとおり（M5-4）

### `apps/web/src/features/home/home-state.ts`

`HomePrimaryAction`・`HOME_PRIMARY_ACTIONS`・`RECOMMENDED_PASSAGE_PATH`・`findResumableAttempt` は M1-7・M2-5a のまま残し（`HOME_PRIMARY_ACTIONS` はパスが取れなかったときに使う）、`determineHomeState` と `resolveHomePrimaryAction` を置き換え、`describeResumableAttempt`・`getHourInTimeZone`・`shouldLumiSleep` を足す。見える章が無いときと全部完了のときの見出しと補足は仮（デザイナが決める）。

```ts
import { formatTileCaption, type LearningPathTile, resolveTileHref } from "@/features/path/path-labels"
```

```ts
export const HOME_EVENING_HOUR = 18

const PASSAGE_LIST_PATH = "/passages"

/**
 * パスの状態。empty は見える章が無い（文法の章が 1 つも公開されていない）、unavailable はパスを読み込めなかった
 */
export type HomePathStatus = "available" | "completed" | "empty" | "unavailable"

export type ResumeNoticeContent = {
  caption: string
  href: string
  title: string
}

/**
 * 「初めて」はボードのマスが 1 つも埋まっていないこと（パスが取れなかったときは読解の挑戦の数で代える）
 */
export const determineHomeState = ({
  hasStarted,
  hasStudiedToday,
  vocabularyDueCount,
}: {
  hasStarted: boolean
  hasStudiedToday: boolean
  vocabularyDueCount: number | null
}): HomeState => {
  if (!hasStarted) return "first_time"
  if (hasStudiedToday && vocabularyDueCount === 0) return "finished_today"
  return "studying"
}

const TILE_ACTION_TEXTS: Record<HomeState, Pick<HomePrimaryAction, "heading" | "label">> = {
  finished_today: {
    heading: "今日の分は終わりました",
    label: "もう 1 マス進める",
  },
  first_time: {
    heading: "最初のマスから始めましょう",
    label: "始める",
  },
  studying: {
    heading: "今日の 1 マスを進めましょう",
    label: "続きから",
  },
}

/**
 * 進めるマスが無いときは、読解の記事を自分で選んでもらう（O16）
 */
const NO_TILE_ACTIONS: Record<"completed" | "empty", HomePrimaryAction> = {
  completed: {
    caption: "次の章は準備ができたら出ます。その間は読みたい記事を選んで読めます",
    heading: "すべての章を終えました",
    href: PASSAGE_LIST_PATH,
    label: "読みたい記事を選ぶ",
  },
  empty: {
    caption: "その間は、読みたい記事を選んで読めます",
    heading: "文法の章を準備しています",
    href: PASSAGE_LIST_PATH,
    label: "読みたい記事を選ぶ",
  },
}

export const resolveHomePrimaryAction = ({
  currentTile,
  pathStatus,
  state,
}: {
  currentTile: LearningPathTile | null
  pathStatus: HomePathStatus
  state: HomeState
}): HomePrimaryAction => {
  if (pathStatus === "completed" || pathStatus === "empty") return NO_TILE_ACTIONS[pathStatus]
  if (pathStatus === "unavailable" || !currentTile) return HOME_PRIMARY_ACTIONS[state]
  return {
    ...TILE_ACTION_TEXTS[state],
    caption: formatTileCaption(currentTile),
    href: resolveTileHref(currentTile) ?? PASSAGE_LIST_PATH,
  }
}

export const describeResumableAttempt = (resumable: ResumableAttempt): ResumeNoticeContent => ({
  caption: `「${resumable.title}」の続き。${describeAttemptExpiry(resumable.remainingMs)}`,
  href: `/attempts/${resumable.attemptId}`,
  title: "挑戦中の問題",
})

export const getHourInTimeZone = (now: Date, timeZone: string): number =>
  Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone }).format(now))

export const shouldLumiSleep = ({ hasStudiedToday, hour }: { hasStudiedToday: boolean, hour: number }): boolean =>
  !hasStudiedToday && hour >= HOME_EVENING_HOUR
```

- M1-7 の `resolveHomePrimaryAction` の `resumable` の分岐（挑戦中は主要ボタンを挑戦にする）は消す（D71 (1)）。挑戦中の文は `describeResumableAttempt` に移し、知らせに出す
- `determineHomeState` の引数を `attemptCount` から `hasStarted` にする。ページが、パスが取れればボードの埋まったマスの数、取れなければ読解の挑戦の数から決めて渡す

### `apps/web/src/app/globals.css`

`@theme` の、デザインシステムの学習パスのマス（`--color-tile-current-wall`）の次に色を、`--shadow-glow-primary-md` の次に影を足す（名前の順）。

```css
  --color-bubble-lip: #b9bbd0;
  --color-lumi-shadow: rgb(5 6 15 / 0.38);
  --color-unit-band-from: #2b2d5c;
  --color-unit-band-lip: #17183a;
  --color-unit-band-to: #22244a;
```

```css
  --shadow-tile: 0 9px 0 var(--wall), 0 18px 22px -10px rgb(0 0 0 / 0.7), inset 0 2px 0 rgb(255 255 255 / 0.07);
  --shadow-tile-done: 0 9px 0 var(--wall), 0 0 30px 2px color-mix(in srgb, var(--color-primary) 28%, transparent), 0 18px 22px -10px rgb(0 0 0 / 0.6), inset 0 2px 0 rgb(255 255 255 / 0.5);
  --shadow-tile-pressed: 0 4px 0 var(--wall), 0 10px 14px -8px rgb(0 0 0 / 0.7), inset 0 2px 0 rgb(255 255 255 / 0.07);
```

足したトークンはデザイナに design-system.md の表へ写してもらう（M1-2 で足したトークンと同じ扱い）。

### `apps/web/src/components/ui/Lumi.tsx`

ポーズの名前と URL に `sleepy` を足す。`isEager`（遅らせずに読む）は M1-8 で足してあり、現在地のルミは `isEager` で置く（ボードの現在地はファーストビューにあるため）。

```tsx
export type LumiPose = "idle" | "read" | "sleepy" | "think"

const LUMI_SRC: Record<LumiPose, string> = {
  idle: "/characters/lumi/lumi-idle.svg",
  read: "/characters/lumi/lumi-read.svg",
  sleepy: "/characters/lumi/lumi-sleepy.svg",
  think: "/characters/lumi/lumi-think.svg",
}
```

### `apps/web/public/characters/lumi/lumi-sleepy.svg`（新規）

```bash
git fetch origin kentakki416
git show origin/kentakki416:docs/kentakki416/relaunch/design/prototypes/character/lumi-sleepy.svg > apps/web/public/characters/lumi/lumi-sleepy.svg
perl -pi -e 's/id="title"/id="lumi-sleepy-title"/; s/aria-labelledby="title"/aria-labelledby="lumi-sleepy-title"/' apps/web/public/characters/lumi/lumi-sleepy.svg
```

試作は character.md の「書き出しの決まり」に合わせて `id` を直してある。`grep -o 'id="[^"]*"'` で、すべての `id` が `lumi-sleepy-` で始まることを確かめる（直っていなければ同じ perl で直す）。

### `apps/web/src/components/features/path/use-element-width.ts`（新規）

```ts
"use client"

import { type RefObject, useEffect, useState } from "react"

export function useElementWidth(ref: RefObject<HTMLElement | null>): number | null {
  const [width, setWidth] = useState<number | null>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])

  return width
}
```

### `apps/web/src/components/features/path/PathTileIcon.tsx`（新規）

読む節（文法）の形は、ナビのアイコンと同じ `NAV_ICON_PATHS` から読む（下の「ナビのアイコンの形を 1 か所にまとめる」）。✓・星はマスにしか出ないので、この部品に置く。解く節の鉛筆は、デザイナが `design-system.md` のアイコンに足した形の `d` を写す（文法の目次・章のトップの解く節の印〈M3-3・M3-4〉も同じ形を使うので、M3-3・M3-4 が先なら、そちらが置いた場所から読む）。ユニットの最後（`reward`）はアイコンを描かず、閉じた蛍籠の絵（`PathRewardCage`）を置く（O13）。

```tsx
import { NAV_ICON_PATHS } from "@/components/features/navigation/nav-icon-paths"
import type { PathTileIconName } from "@/features/path/path-labels"

const ICON_PATHS: Record<Exclude<PathTileIconName, "reward">, string[]> = {
  check: ["m5 12.5 4.5 4.5L19 7.5"],
  grammar: [NAV_ICON_PATHS.grammar],
  practice: [PRACTICE_ICON_PATH],
  star: ["m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"],
}

export function PathTileIcon({ className = "", name }: { className?: string, name: PathTileIconName }) {
  if (name === "reward") return null
  return (
    <svg
      aria-hidden
      className={`relative size-[30px] ${className}`}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={name === "check" ? 3 : 2}
      viewBox="0 0 24 24"
    >
      {ICON_PATHS[name].map(d => <path key={d} d={d} />)}
    </svg>
  )
}
```

- 線の太さは、ナビのアイコンと同じデザインの決まり（`viewBox` 24 で線 2。30px で 2.5px）にする。試作の 2.2 にすると、同じ形がナビとマスで違う太さに見える。✓ だけは試作どおり 3
- 試作のマスのアイコン（本・カード・Aa）は使わない（D45 (5)）。O16 でボードに読解と単語のマスが無くなったので、ナビの読解・単語の形はマスに出ない
- `PRACTICE_ICON_PATH` はデザイナの鉛筆の形の `d`（M0-6 で決まる）

### ナビのアイコンの形を 1 か所にまとめる（`apps/web/src/components/features/navigation/nav-icon-paths.ts`（新規）・`NavIcon.tsx`）

ナビ・マス・文法の画面で 1 つの意味に 1 つの形を使う（`design-system.md` の「アイコン」、D45 (5)）ため、M1-11（#176）で `NavIcon.tsx` の `ICON_PATHS` に置いた線画の `d` を、同じ置き場所（`components/features/navigation/`）の `nav-icon-paths.ts` に移す。マスの読む節に文法の形を使うので、この step で `grammar`（`nav-grammar.svg` の `d`）も足す（M3-3 が先なら、M3-3 が足したものを使う）。`d` はデザインの SVG から丸めずに写す（M1-11 と同じく、文字列の一致を確かめる）。

```ts
/**
 * 1 つの意味に 1 つの形にするため、線画の形（d）はここにだけ置き、ほかの部品もここから読む。
 * 丸めると、20〜32px で見分けを確かめた形からずれるので、デザインの SVG からそのまま写す
 */
export type NavIconName = "grammar" | "home" | "passages" | "progress" | "vocabulary"

export const NAV_ICON_PATHS: Record<NavIconName, string> = {
  grammar: "M12 6.5c-2-1.5-5-2-9-1.5v13c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5zm0 0v13",
  home: "M4 10.5 12 4l8 6.5v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM10 20.5V16a2 2 0 0 1 4 0v4.5",
  passages: "M7.5 3.5 3.5 7.5l4 4M12.5 3.5l4 4-4 4M3.5 15.5h17M3.5 20h11",
  progress: "M4 4v14a2 2 0 0 0 2 2h14M7.5 16l3-3.5 2.5 2 2.75-4M16.5 6a2.25 2.25 0 1 0 4.5 0 2.25 2.25 0 1 0-4.5 0",
  vocabulary: "M7.33 6.5 7.72 4.66A2 2 0 0 1 10.09 3.12l9.29 1.97a2 2 0 0 1 1.54 2.37l-.42 2M3 11.5a2 2 0 0 1 2-2h10.5a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM7.75 17.75l2.5-5 2.5 5M8.85 16h2.8",
}
```

`NavIcon.tsx` は `ICON_PATHS` を消し、`NAV_ICON_PATHS` を読む（見た目は変わらない）。`name` は `NavItemKey` のまま（ナビの項目は M3-3 で `grammar` が足されるまで 4 つ）。

```tsx
import { NAV_ICON_PATHS } from "./nav-icon-paths"
import type { NavItemKey } from "./nav-items"

export function NavIcon({ name }: { name: NavItemKey }) {
  return (
    <svg aria-hidden className="size-6 shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
      <path d={NAV_ICON_PATHS[name]} />
    </svg>
  )
}
```

- import の形：同じ置き場所の `NavIcon.tsx` は `./nav-icon-paths`、ほかの置き場所（`components/features/path/`・M3-3 の文法の画面）は `@/components/features/navigation/nav-icon-paths`。`d` をほかのファイルに写さない
- 文法のアイコンを使う画面（M3-3 のナビの「文法」など）は、ここの `grammar` を使い、`d` を足し直さない

### `apps/web/src/components/features/path/PathTile.tsx`（新規）

```tsx
import Link from "next/link"

import { PathTileIcon } from "@/components/features/path/PathTileIcon"
import { buildTileLeft, resolveCageSide, resolveLumiStand } from "@/features/path/path-layout"
import type { LearningPathTile, PathTileIconName } from "@/features/path/path-labels"

const TILE_SIZE_CLASS = "-mt-[33px] -ml-[39px] h-[66px] w-[78px]"

const REWARD_TILE_SIZE_CLASS = "-mt-10 -ml-12 h-20 w-24"

const REWARD_DONE_BADGE_CLASS = "absolute -top-1.5 -right-1.5 grid size-[18px] place-items-center rounded-full bg-primary text-[11px] font-black text-on-primary ring-2 ring-on-primary"

const TILE_BASE_CLASS = "absolute grid place-items-center rounded-tile outline-none transition-[translate,box-shadow] duration-[80ms] ease-out focus-visible:outline-2 focus-visible:outline-offset-[6px] focus-visible:outline-focus active:translate-y-[5px] active:shadow-tile-pressed"

const TILE_STATE_CLASS: Record<LearningPathTile["state"], string> = {
  completed: "bg-linear-to-b from-primary-bright from-0% to-primary to-55% text-on-primary shadow-tile-done [--wall:var(--color-primary-deep)]",
  current: "bg-tile-current-top text-primary shadow-tile [--wall:var(--color-tile-current-wall)] before:absolute before:-inset-[9px] before:rounded-[30px] before:shadow-[0_0_0_3px_var(--color-primary)] motion-safe:before:animate-ring-pulse",
  locked: "bg-tile-locked-top text-fg-faint shadow-tile [--wall:var(--color-tile-locked-wall)]",
  stranded: "bg-tile-locked-top text-fg-faint shadow-tile [--wall:var(--color-tile-locked-wall)]",
  upcoming: "bg-tile-locked-top text-fg-faint shadow-tile [--wall:var(--color-tile-locked-wall)]",
}

type PathTileProps = {
  ariaLabel: string
  href: string | null
  icon: PathTileIconName
  isReward: boolean
  offset: number
  state: LearningPathTile["state"]
  tileKey: string
  top: number
  onUnavailablePress: () => void
}

export function PathTile({ ariaLabel, href, icon, isReward, offset, state, tileKey, top, onUnavailablePress }: PathTileProps) {
  const className = `${TILE_BASE_CLASS} ${isReward ? REWARD_TILE_SIZE_CLASS : TILE_SIZE_CLASS} ${TILE_STATE_CLASS[state]}`
  const style = { left: buildTileLeft(offset), top }
  const stand = resolveLumiStand({ isReward, offset })
  const dataProps = {
    "data-cage-side": isReward ? resolveCageSide(offset) : undefined,
    "data-lumi-stand-x": stand.x,
    "data-lumi-stand-y": stand.y,
    "data-tile-key": tileKey,
  }
  const content = (
    <>
      <PathTileIcon className={state === "current" ? "-translate-y-1" : ""} name={icon} />
      {isReward && state === "completed" && <span aria-hidden className={REWARD_DONE_BADGE_CLASS}>✓</span>}
    </>
  )

  if (href === null) {
    return (
      <button aria-label={ariaLabel} className={className} style={style} type="button" onClick={onUnavailablePress} {...dataProps}>
        {content}
      </button>
    )
  }

  return (
    <Link aria-label={ariaLabel} className={className} href={href} style={style} {...dataProps}>
      {content}
    </Link>
  )
}
```

### `apps/web/src/components/features/path/PathConnectors.tsx`（新規）

```tsx
import { buildConnectorPath, calculateTilePoints } from "@/features/path/path-layout"
import type { LearningPathTile } from "@/features/path/path-labels"

const CONNECTOR_BASE_CLASS = "fill-none [stroke-dasharray:0_13] [stroke-linecap:round]"

export function PathConnectors({
  boardWidth,
  tiles,
  unitIndex,
}: {
  boardWidth: number
  tiles: LearningPathTile[]
  unitIndex: number
}) {
  const points = calculateTilePoints({ boardWidth, tileCount: tiles.length, unitIndex })

  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
      {points.slice(1).map((point, index) => (
        <path
          key={tiles[index + 1].key}
          className={tiles[index].state === "completed"
            ? `${CONNECTOR_BASE_CLASS} stroke-primary stroke-7 drop-shadow-[0_0_4px_var(--color-primary)]`
            : `${CONNECTOR_BASE_CLASS} stroke-line-strong stroke-5`}
          d={buildConnectorPath(points[index], point)}
        />
      ))}
    </svg>
  )
}
```

### `apps/web/src/components/features/path/PathLumi.tsx`（新規）

```tsx
import { Lumi, type LumiPose } from "@/components/ui/Lumi"
import { buildTileLeft, type TilePoint } from "@/features/path/path-layout"

export function PathLumi({
  offset,
  pose,
  stand,
  top,
}: {
  offset: number
  pose: LumiPose
  stand: TilePoint
  top: number
}) {
  return (
    <div aria-hidden className="pointer-events-none absolute z-10" style={{ left: `calc(${buildTileLeft(offset)} + ${stand.x}px)`, top: top + stand.y }}>
      <span className="absolute top-0.5 -mt-[4.5px] -ml-5 h-[9px] w-10 rounded-full bg-lumi-shadow blur-[2.5px]" data-lumi-part="shadow" />
      <div className="absolute -mt-[77px] -ml-[42px] size-[84px]" data-lumi-part="mover">
        <div className="size-full" data-lumi-part="hop">
          <div className="size-full origin-[50%_86%] motion-safe:animate-bob" data-lumi-part="squash">
            <Lumi isEager pose={pose} size={84} />
          </div>
        </div>
      </div>
    </div>
  )
}
```

`stand` はルミの足のずれ（`resolveLumiStand`。ふつうのマスは (0, -20)、報酬のマスは籠の内側の手前）。「スタート」の吹き出しは置かない（次の 1 マスのカードに替えた）。

### `apps/web/src/components/features/path/PathNextCard.tsx`（新規）

マスの位置（`--tile-x`）・上端（`--tile-top`）・マスの幅の半分（`--tile-half`。ふつうのマス 39px、報酬のマス 48px）を `style` で渡し、置き場所は CSS で決める。`--tile-x` は `buildTileLeft` と同じ式を `50%` ではなく `50cqw` で書いたもの（`::before` の三角の中でも同じ値になるように。`%` は三角の中ではカードの幅になる）。任意値の中の数式の空白は Tailwind が補うが、効かなければ `_` で書く。

```tsx
import type { CSSProperties } from "react"

import { ButtonLink } from "@/components/ui/Button"
import type { HomePrimaryAction } from "@/features/home/home-state"
import { buildTileX, isNextCardOnLeft } from "@/features/path/path-layout"

const BASE_CLASS = [
  "absolute z-20 rounded-card border border-line-strong bg-overlay p-3.5 shadow-float",
  "[--card-w:min(100cqw-8px,300px)] [--card-left:clamp(4px,calc(var(--tile-x)-var(--card-w)/2),calc(100cqw-4px-var(--card-w)))]",
  "left-(--card-left) top-[calc(var(--tile-top)+52px)] w-(--card-w)",
  "before:absolute before:-top-1.5 before:left-[calc(var(--tile-x)-var(--card-left)-7px)] before:size-3.5 before:rotate-45 before:bg-overlay before:content-['']",
  "@min-[624px]/board-column:top-[calc(var(--tile-top)-56px)] @min-[624px]/board-column:w-60 @min-[624px]/board-column:before:top-10",
].join(" ")

const SIDE_CLASS = {
  left: "@min-[624px]/board-column:left-[calc(var(--tile-x)-var(--tile-half)-258px)] @min-[624px]/board-column:before:left-auto @min-[624px]/board-column:before:-right-1.5",
  right: "@min-[624px]/board-column:left-[calc(var(--tile-x)+var(--tile-half)+18px)] @min-[624px]/board-column:before:-left-1.5",
} as const

export function PathNextCard({
  action,
  eyebrow,
  isReward,
  offset,
  top,
}: {
  action: HomePrimaryAction
  eyebrow: string
  isReward: boolean
  offset: number
  top: number
}) {
  const side = isNextCardOnLeft(offset) ? "left" : "right"
  const style = { "--tile-half": isReward ? "48px" : "39px", "--tile-top": `${top}px`, "--tile-x": buildTileX(offset) } as CSSProperties

  return (
    <section aria-labelledby="next-tile-heading" className={`${BASE_CLASS} ${SIDE_CLASS[side]}`} data-next-card-side={side} style={style}>
      <p className="font-display text-[11px] leading-none font-extrabold tracking-[0.08em] text-select">{eyebrow}</p>
      <h2 className="mt-1.5 text-base font-bold text-fg" id="next-tile-heading">{action.heading}</h2>
      <p className="mt-0.5 mb-3 text-xs text-balance text-fg-muted [word-break:auto-phrase]">{action.caption}</p>
      <ButtonLink isBlock href={action.href} size="lg">{action.label}</ButtonLink>
    </section>
  )
}
```

`path-layout.ts` に `buildTileX` を足す（`buildTileLeft` の `50%` を `50cqw` にしたもの）。

```ts
export const buildTileX = (offset: number): string =>
  `calc(50cqw + ${offset} * min(1px, (100cqw - ${SWING_MIN_WIDTH}px) / ${SWING_RANGE}))`
```

### `apps/web/src/components/features/path/FireflyCage.tsx`（新規）

報酬の箱の蛍籠の絵（M2-11 が 3D から書き出した透明の WebP）。この step では閉じた籠と開いた籠だけを出す（開く動きは step6 が `opening` として足す）。

```tsx
import Image from "next/image"

export type FireflyCageState = "closed" | "opened"

const CAGE_HEIGHT = 52

const CAGE_SRC: Record<FireflyCageState, string> = {
  closed: "/characters/firefly-cage/firefly-cage-closed-240.webp",
  opened: "/characters/firefly-cage/firefly-cage-opened-240.webp",
}

export function FireflyCage({ state }: { state: FireflyCageState }) {
  return (
    <Image
      unoptimized
      alt=""
      className="block w-auto transition-opacity duration-200"
      draggable={false}
      height={CAGE_HEIGHT}
      src={CAGE_SRC[state]}
      width={CAGE_HEIGHT}
    />
  )
}
```

### `apps/web/src/components/features/path/PathRewardCage.tsx`（新規）

籠の台の中心を、報酬のマスの上面の中心から外側の奥（`resolveCagePoint`）に置く。ルミ（`z-10`）より奥に描く。

```tsx
import { FireflyCage, type FireflyCageState } from "@/components/features/path/FireflyCage"
import { buildTileLeft, resolveCagePoint } from "@/features/path/path-layout"

export function PathRewardCage({ offset, state, top }: { offset: number, state: FireflyCageState, top: number }) {
  const point = resolveCagePoint(offset)

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute z-[5] -translate-x-1/2 -translate-y-full"
      style={{ left: `calc(${buildTileLeft(offset)} + ${point.x}px)`, top: top + point.y }}
    >
      <FireflyCage state={state} />
    </div>
  )
}
```

### `apps/web/src/components/features/path/PathUnitHeader.tsx`（新規）

```tsx
import { ProgressBar } from "@/components/ui/ProgressBar"
import type { LearningPathUnit } from "@/features/path/path-labels"

export function PathUnitHeader({
  completedTileCount,
  unit,
}: {
  completedTileCount: number
  unit: LearningPathUnit
}) {
  const tileCount = unit.tiles.length

  return (
    <header className="grid gap-2.5 rounded-card bg-linear-135 from-unit-band-from to-unit-band-to px-[18px] py-4 shadow-[0_4px_0_var(--color-unit-band-lip)] ring-1 ring-select/25 ring-inset">
      <p className="font-display text-xs font-extrabold tracking-[0.12em] text-select">ユニット {unit.order}</p>
      <h3 className="text-[17px] font-bold text-fg">{unit.title}</h3>
      <p className="text-sm text-fg-muted">{unit.description}</p>
      <div className="flex items-center gap-2.5 text-xs text-fg-muted">
        <ProgressBar className="flex-1" label={`ユニット ${unit.order} の進み具合`} value={completedTileCount / Math.max(tileCount, 1)} />
        <span className="tabular-nums">{completedTileCount} / {tileCount}</span>
      </div>
    </header>
  )
}
```

### `apps/web/src/components/features/path/PathBoard.tsx`（新規）

```tsx
"use client"

import { type CSSProperties, useEffect, useRef, useState } from "react"

import { PathConnectors } from "@/components/features/path/PathConnectors"
import { PathLumi } from "@/components/features/path/PathLumi"
import { PathNextCard } from "@/components/features/path/PathNextCard"
import { PathRewardCage } from "@/components/features/path/PathRewardCage"
import { PathTile } from "@/components/features/path/PathTile"
import { PathUnitHeader } from "@/components/features/path/PathUnitHeader"
import { useElementWidth } from "@/components/features/path/use-element-width"
import type { LumiPose } from "@/components/ui/Lumi"
import type { HomePrimaryAction } from "@/features/home/home-state"
import {
  calculateScrollTarget,
  calculateTileTop,
  calculateTrackHeight,
  NEXT_CARD_BELOW_SPACE,
  resolveLumiStand,
  resolveTileOffset,
} from "@/features/path/path-layout"
import {
  buildTileAriaLabel,
  buildUnavailableTileHint,
  findLastTileKey,
  type LearningPathUnit,
  resolveTileHref,
  resolveTileIcon,
} from "@/features/path/path-labels"

const HINT_DURATION_MS = 2500

const BOTTOM_TABS_INSET = 72

const WIDE_MIN_WIDTH = 1024

type PathBoardProps = {
  currentTileKey: string | null
  isCompleted: boolean
  lumiPose: LumiPose
  primaryAction: HomePrimaryAction
  units: LearningPathUnit[]
}

export function PathBoard({ currentTileKey, isCompleted, lumiPose, primaryAction, units }: PathBoardProps) {
  const boardRef = useRef<HTMLDivElement>(null)
  const boardWidth = useElementWidth(boardRef)
  const [hint, setHint] = useState<{ message: string, tileKey: string } | null>(null)
  const lumiTileKey = currentTileKey ?? findLastTileKey(units)

  useEffect(() => {
    if (lumiTileKey === null) return
    const tile = boardRef.current?.querySelector<HTMLElement>(`[data-tile-key="${lumiTileKey}"]`)
    const card = boardRef.current?.querySelector<HTMLElement>("[data-next-card-side]")
    if (!tile) return
    const top = calculateScrollTarget({
      bottomInset: window.innerWidth < WIDE_MIN_WIDTH ? BOTTOM_TABS_INSET : 16,
      cardBottom: card?.getBoundingClientRect().bottom ?? tile.getBoundingClientRect().bottom,
      elementTop: tile.getBoundingClientRect().top,
      scrollY: window.scrollY,
      viewportHeight: window.innerHeight,
    })
    if (top !== null) window.scrollTo({ behavior: "instant", top })
  }, [lumiTileKey])

  useEffect(() => {
    if (!hint) return
    const timer = window.setTimeout(() => setHint(null), HINT_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [hint])

  return (
    <section aria-labelledby="path-heading" className="mx-auto w-full max-w-[480px]">
      <h2 className="sr-only" id="path-heading">学習パス</h2>
      <div ref={boardRef} className="@container relative">
        {units.map((unit, unitIndex) => {
          const lastIndex = unit.tiles.length - 1
          const hasCardOnLast = unit.tiles[lastIndex]?.key === lumiTileKey
          return (
            <div key={unit.key} className="mt-10 first:mt-0">
              <PathUnitHeader completedTileCount={unit.completed_tile_count} unit={unit} />
              <div
                className={`relative select-none ${hasCardOnLast ? "@max-[623px]/board-column:mb-(--next-card-space)" : ""}`}
                style={{ "--next-card-space": `${NEXT_CARD_BELOW_SPACE}px`, "height": calculateTrackHeight(unit.tiles.length) } as CSSProperties}
              >
                {boardWidth !== null && <PathConnectors boardWidth={boardWidth} tiles={unit.tiles} unitIndex={unitIndex} />}
                {unit.tiles.map((tile, tileIndex) => (
                  <PathTile
                    key={tile.key}
                    ariaLabel={buildTileAriaLabel({ tile, tileIndex, unitOrder: unit.order })}
                    href={resolveTileHref(tile)}
                    icon={resolveTileIcon({ isLastOfUnit: tileIndex === lastIndex, tile })}
                    isReward={tileIndex === lastIndex}
                    offset={resolveTileOffset(tileIndex, unitIndex)}
                    state={tile.state}
                    tileKey={tile.key}
                    top={calculateTileTop(tileIndex)}
                    onUnavailablePress={() => setHint({ message: buildUnavailableTileHint(tile), tileKey: tile.key })}
                  />
                ))}
                {unit.tiles.map((tile, tileIndex) => tile.key === lumiTileKey && (
                  <PathLumi
                    key={tile.key}
                    offset={resolveTileOffset(tileIndex, unitIndex)}
                    pose={lumiPose}
                    stand={resolveLumiStand({ isReward: tileIndex === lastIndex, offset: resolveTileOffset(tileIndex, unitIndex) })}
                    top={calculateTileTop(tileIndex)}
                  />
                ))}
                <PathRewardCage
                  offset={resolveTileOffset(lastIndex, unitIndex)}
                  state={unit.is_completed ? "opened" : "closed"}
                  top={calculateTileTop(lastIndex)}
                />
                {unit.tiles.map((tile, tileIndex) => tile.key === lumiTileKey && (
                  <PathNextCard
                    key={tile.key}
                    action={primaryAction}
                    eyebrow={`${tileIndex + 1} / ${unit.tiles.length} マス目`}
                    isReward={tileIndex === lastIndex}
                    offset={resolveTileOffset(tileIndex, unitIndex)}
                    top={calculateTileTop(tileIndex)}
                  />
                ))}
                {unit.tiles.map((tile, tileIndex) => hint?.tileKey === tile.key && (
                  <p
                    key={tile.key}
                    className="absolute z-30 -translate-x-1/2 rounded-control bg-overlay px-3 py-2 text-xs whitespace-nowrap text-fg shadow-float"
                    role="status"
                    style={{ left: `calc(50% + ${resolveTileOffset(tileIndex, unitIndex)}px)`, top: calculateTileTop(tileIndex) + 52 }}
                  >
                    {hint.message}
                  </p>
                ))}
              </div>
            </div>
          )
        })}
      </div>
      {isCompleted && (
        <p className="mt-4 text-center text-sm text-fg-muted">次の章は準備ができたら出ます。</p>
      )}
    </section>
  )
}
```

案内の横の位置は、マスの位置に近ければよいので振れ幅の縮小を掛けない（375px でもはみ出さないことは画面で確かめる。はみ出すときは `buildTileLeft` を使う）。カードの下に未到達のマスがあり、押したときの案内はカードより上（`z-30`）に出す。

### `apps/web/src/components/features/path/PathBoardUnavailable.tsx`（新規）

```tsx
import Link from "next/link"

import { ButtonLink } from "@/components/ui/Button"
import { Lumi } from "@/components/ui/Lumi"
import { Panel } from "@/components/ui/Panel"
import type { HomePrimaryAction } from "@/features/home/home-state"

export function PathBoardUnavailable({ className = "", primaryAction }: { className?: string, primaryAction: HomePrimaryAction }) {
  return (
    <Panel className={`flex min-h-80 flex-col items-center justify-center gap-4 text-center ${className}`}>
      <Lumi pose="think" size={96} />
      <h2 className="text-base font-semibold text-fg">学習パスを読み込めませんでした</h2>
      <p className="max-w-sm text-sm leading-relaxed text-fg-muted">時間をおいて<Link className="font-medium text-fg underline decoration-line-strong underline-offset-4" href="/">開き直して</Link>ください。下のボタンから学習は続けられます。</p>
      <div className="w-full max-w-xs">
        <ButtonLink isBlock href={primaryAction.href} size="lg">{primaryAction.label}</ButtonLink>
        <p className="mt-2 text-xs text-fg-muted">{primaryAction.caption}</p>
      </div>
    </Panel>
  )
}
```

### `apps/web/src/components/features/path/PathBoardEmpty.tsx`（新規）

見える章が無いとき（`units` が空）。見た目と文言は仮で、デザイナの案に合わせて直す（M0-6）。主要ボタンは `resolveHomePrimaryAction` の `empty`（「読みたい記事を選ぶ」）。

```tsx
import { ButtonLink } from "@/components/ui/Button"
import { Lumi } from "@/components/ui/Lumi"
import { Panel } from "@/components/ui/Panel"
import type { HomePrimaryAction } from "@/features/home/home-state"

export function PathBoardEmpty({ className = "", primaryAction }: { className?: string, primaryAction: HomePrimaryAction }) {
  return (
    <Panel className={`flex min-h-80 flex-col items-center justify-center gap-4 text-center ${className}`}>
      <Lumi pose="think" size={96} />
      <h2 className="text-base font-semibold text-fg">{primaryAction.heading}</h2>
      <div className="w-full max-w-xs">
        <ButtonLink isBlock href={primaryAction.href} size="lg">{primaryAction.label}</ButtonLink>
        <p className="mt-2 text-xs text-fg-muted">{primaryAction.caption}</p>
      </div>
    </Panel>
  )
}
```

### `apps/web/src/components/features/home/ResumeAttemptNotice.tsx`（新規）

期限のある挑戦中の読解の問題の知らせ。ボタンは副（`secondary`）にし、ホームの主要ボタン（カード）を 1 つに保つ（C1）。見た目と置き場所（ボードの上・今日の記録の中など）は仮で、デザイナの案に合わせて直す（M0-6）。

```tsx
import { ButtonLink } from "@/components/ui/Button"
import type { ResumeNoticeContent } from "@/features/home/home-state"

export function ResumeAttemptNotice({ className = "", notice }: { className?: string, notice: ResumeNoticeContent }) {
  return (
    <section aria-labelledby="resume-notice-heading" className={`flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-3 ${className}`}>
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-fg" id="resume-notice-heading">{notice.title}</h2>
        <p className="mt-0.5 text-xs text-fg-muted">{notice.caption}</p>
      </div>
      <ButtonLink href={notice.href} size="sm" variant="secondary">続きを解く</ButtonLink>
    </section>
  )
}
```

### `apps/web/src/app/(with-nav)/(home)/page.tsx`

#179（M1-7）・#183（M2-5a）の後の形に、パス・自分・次の 1 マスのカード・挑戦中の読解の知らせを足したもの。主要ボタン（`primaryAction`）は今日のパネルではなくボード（カード）に渡す。挑戦中は主要ボタンにせず、ボードの上の知らせにする（D71 (1)）。知らせの置き場所は仮（デザイナ）。

```tsx
import type { Metadata } from "next"

import { ResumeAttemptNotice } from "@/components/features/home/ResumeAttemptNotice"
import { TodayPanel } from "@/components/features/home/TodayPanel"
import { hasStudiedToday } from "@/components/features/navigation/streak-status"
import { PathBoard } from "@/components/features/path/PathBoard"
import { PathBoardEmpty } from "@/components/features/path/PathBoardEmpty"
import { PathBoardUnavailable } from "@/components/features/path/PathBoardUnavailable"
import { attemptApi } from "@/features/attempt/attempt.api"
import {
  describeResumableAttempt,
  determineHomeState,
  findResumableAttempt,
  getHourInTimeZone,
  type HomePathStatus,
  resolveHomePrimaryAction,
  shouldLumiSleep,
  summarizeWeeklyGoal,
} from "@/features/home/home-state"
import { getUserStats } from "@/features/learning-record/get-user-stats"
import { pathApi } from "@/features/path/path.api"
import { countCompletedTiles, findCurrentTile } from "@/features/path/path-labels"
import { getUser } from "@/features/user/get-user"
import { vocabularyApi } from "@/features/vocabulary/vocabulary.api"
import { redirectIfSessionRejected } from "@/libs/session"

export const metadata: Metadata = {
  title: "ホーム",
}

const resolvePathStatus = (path: Awaited<ReturnType<typeof pathApi.get>> | null): HomePathStatus => {
  if (!path) return "unavailable"
  if (path.units.length === 0) return "empty"
  return path.is_completed ? "completed" : "available"
}

export default async function HomePage() {
  const [stats, vocabularySummary, inProgress, path, user] = await Promise.all([
    getUserStats(),
    vocabularyApi.getSummary().catch(() => null),
    attemptApi.getInProgressList().catch(() => null),
    pathApi.get().catch(() => null),
    getUser(),
  ]).catch(redirectIfSessionRejected)

  const isTodayStudied = hasStudiedToday(stats.streak)
  const vocabularyDueCount = vocabularySummary?.due_count ?? null
  const pathStatus = resolvePathStatus(path)
  const state = determineHomeState({
    hasStarted: path ? countCompletedTiles(path.units) > 0 : stats.totals.attempt_count > 0,
    hasStudiedToday: isTodayStudied,
    vocabularyDueCount,
  })
  const currentTile = path ? findCurrentTile(path.units, path.current_tile_key) : null
  const primaryAction = resolveHomePrimaryAction({ currentTile, pathStatus, state })
  const resumable = inProgress ? findResumableAttempt(inProgress) : null
  const lumiPose = shouldLumiSleep({ hasStudiedToday: isTodayStudied, hour: getHourInTimeZone(new Date(), user.timezone) }) ? "sleepy" : "idle"

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
      <h1 className="sr-only">ホーム</h1>
      <TodayPanel
        className="lg:col-start-2 lg:row-start-1"
        hasStudiedToday={isTodayStudied}
        streakDays={stats.streak.current}
        vocabularyDueCount={vocabularyDueCount}
        weeklyGoal={summarizeWeeklyGoal(stats.goal)}
      />
      <div className="@container/board-column grid gap-4 lg:col-start-1 lg:row-start-1">
        {resumable && <ResumeAttemptNotice className="mx-auto w-full max-w-[480px]" notice={describeResumableAttempt(resumable)} />}
        {path === null && <PathBoardUnavailable primaryAction={primaryAction} />}
        {pathStatus === "empty" && <PathBoardEmpty primaryAction={primaryAction} />}
        {path && path.units.length > 0 && (
          <PathBoard
            currentTileKey={path.current_tile_key}
            isCompleted={path.is_completed}
            lumiPose={lumiPose}
            primaryAction={primaryAction}
            units={path.units}
          />
        )}
      </div>
    </main>
  )
}
```

- 知らせはボードの列の中、ボードの上に置く（ボードを開いた直後のスクロールで、現在地のマスとカードを優先して画面に入れるので、知らせは上に送られることがある。375×667 で知らせとカードの両方がファーストビューに入らないときは、デザイナが置き場所を決め直す）

### `apps/web/src/components/features/home/TodayPanel.tsx`

#179 の部品から主要ボタン（`primaryAction`）を外し、見出しを「今日の記録」にする。行の見た目（`ROW_CLASS`・`ROW_LINK_CLASS`）は #179 のまま。1024px 以上は全部の行を出して `sticky`、1024px 未満は連続学習日数だけを出し、週の目標と今日の単語の復習を開閉にする（同じ行の部品を 2 か所で使い、見えない方は `display: none` で読み上げからも外れる）。

```tsx
import Link from "next/link"

import { StreakIndicator } from "@/components/features/navigation/StreakIndicator"
import { Panel } from "@/components/ui/Panel"
import { ProgressBar } from "@/components/ui/ProgressBar"
import type { WeeklyGoalSummary } from "@/features/home/home-state"
import { defineClassNames } from "@/libs/class-names"

const ROW_CLASS = defineClassNames("flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line py-1.5 text-sm")

const ROW_LINK_CLASS = defineClassNames("-mr-2 inline-flex min-h-11 shrink-0 items-center rounded-md px-2 font-medium text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus")

type TodayPanelProps = {
  className?: string
  hasStudiedToday: boolean
  streakDays: number
  vocabularyDueCount: number | null
  weeklyGoal: WeeklyGoalSummary | null
}

function TodayDetailRows({ vocabularyDueCount, weeklyGoal }: Pick<TodayPanelProps, "vocabularyDueCount" | "weeklyGoal">) {
  return (
    <>
      <div className={ROW_CLASS}>
        <dt className="text-fg-muted">週の目標</dt>
        {weeklyGoal ? (
          <dd className="ml-auto flex min-w-36 flex-1 items-center gap-3">
            <ProgressBar className="flex-1" label="週の目標の進み" size="sm" value={weeklyGoal.progress / Math.max(weeklyGoal.target, 1)} />
            <span className="shrink-0 text-fg tabular-nums">{weeklyGoal.progress} / {weeklyGoal.target} {weeklyGoal.unit}</span>
          </dd>
        ) : (
          <dd className="ml-auto flex items-center gap-2">
            <span className="text-fg-muted">まだありません</span>
            <Link className={ROW_LINK_CLASS} href="/settings">目標を決める</Link>
          </dd>
        )}
      </div>
      {vocabularyDueCount !== null && (
        <div className={ROW_CLASS}>
          <dt className="text-fg-muted">今日の単語の復習</dt>
          {vocabularyDueCount > 0 ? (
            <dd className="ml-auto flex items-center gap-2">
              <span className="text-fg tabular-nums">{vocabularyDueCount} 枚</span>
              <Link className={ROW_LINK_CLASS} href="/vocabulary">復習する</Link>
            </dd>
          ) : (
            <dd className="ml-auto text-fg-muted">ありません</dd>
          )}
        </div>
      )}
    </>
  )
}

export function TodayPanel({ className = "", hasStudiedToday, streakDays, vocabularyDueCount, weeklyGoal }: TodayPanelProps) {
  return (
    <Panel aria-labelledby="today-panel-heading" className={`self-start lg:sticky lg:top-10 ${className}`}>
      <h2 className="text-base font-bold text-fg" id="today-panel-heading">今日の記録</h2>
      <dl className="mt-3">
        <div className={ROW_CLASS}>
          <dt className="text-fg-muted">連続学習日数</dt>
          <dd className="ml-auto"><StreakIndicator current={streakDays} hasStudiedToday={hasStudiedToday} /></dd>
        </div>
        {/**
          * 読解の一覧への副の入口（D71 (1)）。場所と文言は仮で、デザイナの案に合わせて直す
          */}
        <div className={ROW_CLASS}>
          <dt className="text-fg-muted">読解</dt>
          <dd className="ml-auto"><Link className={ROW_LINK_CLASS} href="/passages">記事を選ぶ</Link></dd>
        </div>
      </dl>
      <dl className="hidden lg:block">
        <TodayDetailRows vocabularyDueCount={vocabularyDueCount} weeklyGoal={weeklyGoal} />
      </dl>
      <details className="group border-t border-line lg:hidden">
        <summary className="flex min-h-11 cursor-pointer items-center justify-between text-sm text-fg-muted marker:content-none">
          週の目標と単語の復習
          <span aria-hidden className="transition-transform group-open:rotate-180">⌄</span>
        </summary>
        <dl>
          <TodayDetailRows vocabularyDueCount={vocabularyDueCount} weeklyGoal={weeklyGoal} />
        </dl>
      </details>
    </Panel>
  )
}
```

```bash
git rm apps/web/src/components/features/home/BoardPlaceholder.tsx
```

### `apps/web/src/app/(with-nav)/(home)/loading.tsx`

M1-9 のボードの場所の `Panel`（ルミと文の骨組み）を、帯と 5 つのマスの形に置き換える。

```tsx
import { Panel } from "@/components/ui/Panel"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"
import { buildTileLeft, calculateTileTop, calculateTrackHeight, resolveTileOffset } from "@/features/path/path-layout"

const SKELETON_TILE_COUNT = 5

export default function HomeLoading() {
  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
      <LoadingStatus />
      <Panel as="div" className="self-start lg:col-start-2 lg:row-start-1">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="mt-4 mb-[5px] h-[54px] w-full" radius="control" />
        <Skeleton className="mx-auto h-4 w-40" />
        <div className="mt-4 space-y-px">
          {[0, 1, 2].map(row => (
            <div key={row} className="flex min-h-11 items-center justify-between border-t border-line py-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
        </div>
      </Panel>
      <div className="mx-auto w-full max-w-[480px] lg:col-start-1 lg:row-start-1">
        <Skeleton className="h-[130px] w-full" radius="card" />
        <div className="@container relative" style={{ height: calculateTrackHeight(SKELETON_TILE_COUNT) }}>
          {Array.from({ length: SKELETON_TILE_COUNT }, (_, tileIndex) => (
            <div
              key={tileIndex}
              className="absolute -mt-[33px] -ml-[39px]"
              style={{ left: buildTileLeft(resolveTileOffset(tileIndex, 0)), top: calculateTileTop(tileIndex) }}
            >
              <Skeleton className="h-[66px] w-[78px]" radius="xl" />
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}
```

帯の骨組みの高さ（130px）は、帯の実際の高さ（見出し・説明・バー）を画面で測って合わせる（CLS 0.1 以下。C10）。

## 動作確認

### テスト

#### `apps/web/test/features/path/path-layout.test.ts`（新規）

```ts
import {
  buildConnectorPath,
  buildTileLeft,
  calculateScrollTarget,
  calculateSwing,
  calculateTilePoints,
  calculateTrackHeight,
  isNextCardOnLeft,
  resolveCagePoint,
  resolveCageSide,
  resolveLumiStand,
  resolveTileOffset,
} from "@/features/path/path-layout"

describe("calculateSwing", () => {
  describe("正常系", () => {
    it("幅 360px 以上は振れ幅を縮めない", () => {
      expect(calculateSwing(360)).toBe(1)
      expect(calculateSwing(480)).toBe(1)
    })

    it("幅 328px（375px の画面の左右 16px を除いた幅）は約 0.88 倍に縮める", () => {
      expect(calculateSwing(328)).toBeCloseTo(0.877, 3)
    })
  })

  describe("異常系", () => {
    it("100px 以下でも負にしない", () => {
      expect(calculateSwing(80)).toBe(0)
    })
  })
})

describe("resolveTileOffset", () => {
  describe("正常系", () => {
    it("6 つのずれを繰り返す", () => {
      expect([0, 1, 2, 3, 4, 5, 6].map(index => resolveTileOffset(index, 0))).toEqual([-30, 40, 68, 10, -70, -104, -30])
    })

    it("奇数番目のユニットは左右を反転する", () => {
      expect(resolveTileOffset(0, 1)).toBe(30)
      expect(resolveTileOffset(5, 1)).toBe(104)
    })
  })
})

describe("calculateTilePoints", () => {
  describe("正常系", () => {
    it("CSS の式と同じく中央からのずれに振れ幅を掛け、縦は 125px 間隔", () => {
      expect(calculateTilePoints({ boardWidth: 480, tileCount: 3, unitIndex: 0 })).toEqual([
        { x: 210, y: 100 },
        { x: 280, y: 225 },
        { x: 308, y: 350 },
      ])
    })
  })
})

describe("buildTileLeft", () => {
  describe("正常系", () => {
    it("コンテナの幅で振れ幅を縮める calc を返す", () => {
      expect(buildTileLeft(-30)).toBe("calc(50% + -30 * min(1px, (100cqw - 100px) / 260))")
    })
  })
})

describe("calculateTrackHeight", () => {
  describe("正常系", () => {
    it("上 100px・間 125px・下 72px", () => {
      expect(calculateTrackHeight(5)).toBe(672)
    })
  })

  describe("異常系", () => {
    it("マスが 0 でも負にしない", () => {
      expect(calculateTrackHeight(0)).toBe(172)
    })
  })
})

describe("buildConnectorPath", () => {
  describe("正常系", () => {
    it("右へ進むときは弧を右に膨らませ、マスの下端から次のマスの上端へつなぐ", () => {
      expect(buildConnectorPath({ x: 210, y: 100 }, { x: 280, y: 225 })).toBe("M210 134 Q271 162.5 280 189")
    })

    it("左へ進むときは左に膨らませる", () => {
      expect(buildConnectorPath({ x: 308, y: 350 }, { x: 250, y: 475 })).toBe("M308 384 Q253 412.5 250 439")
    })
  })
})

describe("resolveLumiStand・resolveCagePoint", () => {
  describe("正常系", () => {
    it("ふつうのマスは中心から 20px 上", () => {
      expect(resolveLumiStand({ isReward: false, offset: -70 })).toEqual({ x: 0, y: -20 })
    })

    it("左の報酬のマスは籠が左奥、ルミが右手前", () => {
      expect(resolveCagePoint(-70)).toEqual({ x: -22, y: -12 })
      expect(resolveLumiStand({ isReward: true, offset: -70 })).toEqual({ x: 24, y: 6 })
    })

    it("右の報酬のマスは籠が右奥、ルミが左手前", () => {
      expect(resolveCagePoint(70)).toEqual({ x: 22, y: -12 })
      expect(resolveLumiStand({ isReward: true, offset: 70 })).toEqual({ x: -24, y: 6 })
    })
  })

  describe("境界値", () => {
    it("籠の側の境目はカードと同じ（ずれ 20px までは籠が左、カードは右）", () => {
      expect(resolveCageSide(20)).toBe("left")
      expect(isNextCardOnLeft(20)).toBe(false)
      expect(resolveCageSide(21)).toBe("right")
      expect(isNextCardOnLeft(21)).toBe(true)
    })
  })
})

describe("isNextCardOnLeft", () => {
  describe("正常系", () => {
    it("中央より 20px を超えて右のマスはカードを左に出す", () => {
      expect(isNextCardOnLeft(40)).toBe(true)
      expect(isNextCardOnLeft(20)).toBe(false)
      expect(isNextCardOnLeft(-104)).toBe(false)
    })
  })
})

describe("calculateScrollTarget", () => {
  describe("正常系", () => {
    it("マスが画面の上から 40% に来るスクロールの位置を返す", () => {
      expect(calculateScrollTarget({ bottomInset: 0, cardBottom: 1000, elementTop: 900, scrollY: 0, viewportHeight: 800 })).toBe(580)
    })

    it("40% に送ってもカードの下端が画面に入らないときは、カードが入るまで送る", () => {
      expect(calculateScrollTarget({ bottomInset: 72, cardBottom: 1300, elementTop: 900, scrollY: 0, viewportHeight: 667 })).toBe(705)
    })
  })

  describe("異常系", () => {
    it("マスもカードも見えていれば動かさない", () => {
      expect(calculateScrollTarget({ bottomInset: 0, cardBottom: 420, elementTop: 200, scrollY: 0, viewportHeight: 800 })).toBeNull()
    })
  })
})
```

#### `apps/web/test/features/path/path-labels.test.ts`（新規）

```ts
import {
  buildTileAriaLabel,
  buildUnavailableTileHint,
  countCompletedTiles,
  findCurrentTile,
  findLastTileKey,
  formatTileCaption,
  type LearningPathTile,
  type LearningPathUnit,
  resolveTileHref,
  resolveTileIcon,
} from "@/features/path/path-labels"

const buildTile = (overrides: Partial<LearningPathTile> = {}): LearningPathTile => ({
  completed_at: null,
  key: "passive-voice.basics",
  kind: "grammar_section",
  minutes: 9,
  state: "current",
  target: { section_key: "passive-voice.basics", section_type: "read", type: "grammar_section" },
  title: "受動態の基本",
  ...overrides,
})

const TEST_TILE = buildTile({
  key: "passive-voice.test",
  kind: "grammar_test",
  minutes: 10,
  target: { chapter_key: "passive-voice", type: "grammar_test" },
  title: "第 6 章 章末テスト",
})

const buildUnit = (tiles: LearningPathTile[]): LearningPathUnit => ({
  chapter_key: "passive-voice",
  completed_tile_count: tiles.filter(tile => tile.state === "completed").length,
  description: "API の説明でよく出る受動態を読む",
  is_completed: tiles.every(tile => tile.state === "completed"),
  key: "passive-voice",
  order: 1,
  tiles,
  title: "受動態",
})

describe("buildTileAriaLabel", () => {
  describe("正常系", () => {
    it("ユニット・マスの番号・節の種類・名前・状態・時間を読み上げる", () => {
      expect(buildTileAriaLabel({ tile: buildTile(), tileIndex: 0, unitOrder: 1 })).toBe("ユニット 1 マス 1 読む節 受動態の基本 現在地 約 9 分")
      expect(buildTileAriaLabel({ tile: TEST_TILE, tileIndex: 4, unitOrder: 1 })).toBe("ユニット 1 マス 5 章末テスト 第 6 章 章末テスト 現在地 約 10 分")
    })

    it("解く節は解く節と読む", () => {
      const tile = buildTile({ state: "completed", target: { section_key: "passive-voice.practice", section_type: "practice", type: "grammar_section" }, title: "練習" })
      expect(buildTileAriaLabel({ tile, tileIndex: 3, unitOrder: 1 })).toBe("ユニット 1 マス 4 解く節 練習 完了 約 9 分")
    })
  })
})

describe("resolveTileHref", () => {
  describe("正常系", () => {
    it("節は節のページ、章末テストは章末テストの URL", () => {
      expect(resolveTileHref(buildTile())).toBe("/grammar/passive-voice/basics")
      expect(resolveTileHref(TEST_TILE)).toBe("/grammar/passive-voice/test")
    })

    it("完了したマスも同じ URL（復習）", () => {
      expect(resolveTileHref(buildTile({ state: "completed" }))).toBe("/grammar/passive-voice/basics")
    })
  })

  describe("異常系", () => {
    it("未到達と鍵のマスは開かない", () => {
      expect(resolveTileHref(buildTile({ state: "upcoming" }))).toBeNull()
      expect(resolveTileHref(buildTile({ state: "locked" }))).toBeNull()
    })
  })
})

describe("resolveTileIcon", () => {
  describe("正常系", () => {
    it("完了は ✓、ユニットの最後は完了でも reward（籠の絵を置く）", () => {
      expect(resolveTileIcon({ isLastOfUnit: false, tile: buildTile({ state: "completed" }) })).toBe("check")
      expect(resolveTileIcon({ isLastOfUnit: true, tile: TEST_TILE })).toBe("reward")
      expect(resolveTileIcon({ isLastOfUnit: true, tile: { ...TEST_TILE, state: "completed" } })).toBe("reward")
    })

    it("読む節は文法、解く節は鉛筆、章末テストは星", () => {
      expect(resolveTileIcon({ isLastOfUnit: false, tile: buildTile() })).toBe("grammar")
      expect(resolveTileIcon({ isLastOfUnit: false, tile: buildTile({ target: { section_key: "passive-voice.practice", section_type: "practice", type: "grammar_section" } }) })).toBe("practice")
      expect(resolveTileIcon({ isLastOfUnit: false, tile: TEST_TILE })).toBe("star")
    })
  })
})

describe("formatTileCaption / buildUnavailableTileHint", () => {
  describe("正常系", () => {
    it("名前と時間を中黒を使わずに並べる", () => {
      expect(formatTileCaption(buildTile())).toBe("受動態の基本（約 9 分）")
    })

    it("未到達は前のマスを終えると開くこと、鍵は Pro で開くことを伝える", () => {
      expect(buildUnavailableTileHint(buildTile({ state: "upcoming", title: "時制と助動詞の受動態" }))).toBe("「時制と助動詞の受動態」は前のマスを終えると開きます")
      expect(buildUnavailableTileHint(buildTile({ state: "locked" }))).toBe("Pro のプランで開きます")
    })
  })
})

describe("findCurrentTile / findLastTileKey / countCompletedTiles", () => {
  describe("正常系", () => {
    it("現在地のキーのマスを返す", () => {
      const tile = buildTile({ key: "passive-voice.tenses-and-modals" })
      expect(findCurrentTile([buildUnit([buildTile({ state: "completed" }), tile])], "passive-voice.tenses-and-modals")).toBe(tile)
    })

    it("最後のユニットの最後のマスのキーを返す", () => {
      expect(findLastTileKey([buildUnit([buildTile(), TEST_TILE])])).toBe("passive-voice.test")
    })

    it("全部のユニットの埋まったマスを数える", () => {
      expect(countCompletedTiles([buildUnit([buildTile({ state: "completed" }), TEST_TILE]), buildUnit([buildTile({ state: "completed" })])])).toBe(2)
    })
  })

  describe("異常系", () => {
    it("全部完了（現在地が null）や、定義に無いキーは null。ユニットが無ければ null と 0", () => {
      expect(findCurrentTile([buildUnit([buildTile()])], null)).toBeNull()
      expect(findCurrentTile([buildUnit([buildTile()])], "removed.tile")).toBeNull()
      expect(findLastTileKey([])).toBeNull()
      expect(countCompletedTiles([])).toBe(0)
    })
  })
})
```

#### `apps/web/test/features/home/home-state.test.ts`（変える）

M1-7 の `determineHomeState`・`resolveHomePrimaryAction` の `describe` を置き換え、`describeResumableAttempt`・`getHourInTimeZone`・`shouldLumiSleep` を足す。

```ts
import type { LearningPathTile } from "@/features/path/path-labels"

const sectionTile: LearningPathTile = {
  completed_at: null,
  key: "passive-voice.basics",
  kind: "grammar_section",
  minutes: 9,
  state: "current",
  target: { section_key: "passive-voice.basics", section_type: "read", type: "grammar_section" },
  title: "受動態の基本",
}

describe("determineHomeState", () => {
  describe("正常系", () => {
    it("ボードのマスが埋まっていなければ初めて（読解を解いていても）", () => {
      expect(determineHomeState({ hasStarted: false, hasStudiedToday: true, vocabularyDueCount: 0 })).toBe("first_time")
    })

    it("今日学び、今日の単語の復習が 0 枚なら今日の分を終えた。それ以外は学習中", () => {
      expect(determineHomeState({ hasStarted: true, hasStudiedToday: true, vocabularyDueCount: 0 })).toBe("finished_today")
      expect(determineHomeState({ hasStarted: true, hasStudiedToday: true, vocabularyDueCount: 3 })).toBe("studying")
      expect(determineHomeState({ hasStarted: true, hasStudiedToday: false, vocabularyDueCount: 0 })).toBe("studying")
    })
  })

  describe("異常系", () => {
    it("単語帳の枚数が取れなければ学習中", () => {
      expect(determineHomeState({ hasStarted: true, hasStudiedToday: true, vocabularyDueCount: null })).toBe("studying")
    })
  })
})

describe("resolveHomePrimaryAction", () => {
  describe("正常系", () => {
    it("現在地の文法のマスへ向け、文言は状態で変える", () => {
      expect(resolveHomePrimaryAction({ currentTile: sectionTile, pathStatus: "available", state: "first_time" })).toEqual({
        caption: "受動態の基本（約 9 分）",
        heading: "最初のマスから始めましょう",
        href: "/grammar/passive-voice/basics",
        label: "始める",
      })
      expect(resolveHomePrimaryAction({ currentTile: sectionTile, pathStatus: "available", state: "studying" })).toEqual(expect.objectContaining({ label: "続きから" }))
      expect(resolveHomePrimaryAction({ currentTile: sectionTile, pathStatus: "available", state: "finished_today" })).toEqual(expect.objectContaining({ label: "もう 1 マス進める" }))
    })

    it("全部の章を終えたとき・見える章が無いときは読解の一覧へ", () => {
      expect(resolveHomePrimaryAction({ currentTile: null, pathStatus: "completed", state: "studying" })).toEqual(expect.objectContaining({ href: "/passages", label: "読みたい記事を選ぶ" }))
      expect(resolveHomePrimaryAction({ currentTile: null, pathStatus: "empty", state: "first_time" })).toEqual(expect.objectContaining({ href: "/passages", label: "読みたい記事を選ぶ" }))
    })
  })

  describe("異常系", () => {
    it("パスが取れなかったときは M1-7 の文言でおすすめの 1 問", () => {
      expect(resolveHomePrimaryAction({ currentTile: null, pathStatus: "unavailable", state: "first_time" })).toEqual(expect.objectContaining({
        href: "/passages/random",
        label: "最初の 1 問を解く",
      }))
    })
  })
})

describe("describeResumableAttempt", () => {
  describe("正常系", () => {
    it("題と期限までの残りと、挑戦の解答の URL", () => {
      expect(describeResumableAttempt({ attemptId: 159, remainingMs: 3 * 60 * 60 * 1000, title: "Responding to events" })).toEqual({
        caption: "「Responding to events」の続き。あと 3 時間で期限切れになります。",
        href: "/attempts/159",
        title: "挑戦中の問題",
      })
    })
  })
})

describe("getHourInTimeZone", () => {
  describe("正常系", () => {
    it("ユーザーのタイムゾーンの時（0〜23）を返す", () => {
      const now = new Date("2026-12-04T09:30:00Z")
      expect(getHourInTimeZone(now, "Asia/Tokyo")).toBe(18)
      expect(getHourInTimeZone(now, "UTC")).toBe(9)
      expect(getHourInTimeZone(new Date("2026-12-04T15:00:00Z"), "Asia/Tokyo")).toBe(0)
    })
  })
})

describe("shouldLumiSleep", () => {
  describe("正常系", () => {
    it("18 時以降で今日まだ学んでいなければ眠る", () => {
      expect(shouldLumiSleep({ hasStudiedToday: false, hour: 18 })).toBe(true)
      expect(shouldLumiSleep({ hasStudiedToday: false, hour: 17 })).toBe(false)
      expect(shouldLumiSleep({ hasStudiedToday: true, hour: 22 })).toBe(false)
    })
  })
})
```

`describeAttemptExpiry` の文（「あと 3 時間で期限切れになります。」）は M2-5a の `features/attempt/attempt-expiry.ts` のまま。期待値は実装の文に合わせる。

### コマンド

```bash
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
git -C "$(git rev-parse --show-toplevel)" diff main -- apps/web/src ':!apps/web/src/app/globals.css' | grep -E '^\+.*(#[0-9a-fA-F]{3,8}\b|amber)'
```

- 最後のコマンドが何も返さない（C3）
- Lighthouse（モバイル、本番ビルド）で `/` を main と 3 回ずつ測り、中央値で Performance と Accessibility が下がっていない（C11）
- `verify-web-page` skill で 01〜04・08・09 の `/` を開き、`/sign-in` に飛ばされていない・コンソールの error が 0 件・ボードと主要ボタンが出ていること（D1）

before（M1-7 のボードの場所）/ after を `docs/screenshots/web-path-board/{before,after}-{番号}-{状態}-{1280,375}.png` に撮る。

画面録画（品質ゲートの D4・D44）：**本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で**、02（途中）と 03（ユニットの最後）を、通常と reduced motion（OS の「視差効果を減らす」）の両方、375px と 1280px で録画し（mp4 / webm / GIF）、`docs/screenshots/web-path-board/` に置く。この step の動きは現在地の輪の脈打ちとルミの待機の揺れで、reduced motion では止まっていることを録画で見せる。**相互レビューのエンジニアとディレクタも、自分でアプリを起動して録画して確かめる**（作者の録画を見るだけでは不可）。

ローカルは下書きの章も見えるので、M3-1 の見本の章（受動態。`passive-voice`）が 1 つめのユニットになる（M3-C0 で下書きを取り込んでいれば、第 1 章から並ぶ。そのときは下の SQL のキーを `GET /api/path` の 1 つめのユニットのキーに読み替える）。

| 番号 | 状態 | 作り方 |
| --- | --- | --- |
| 01 | 0 マス | bob（`learning_path_completions` テーブルに行が無い） |
| 02 | 途中 | alice に 2 マス（下の SQL の `('passive-voice.basics', 'grammar_section', 1), ('passive-voice.tenses-and-modals', 'grammar_section', 2)`） |
| 03 | ユニットの最後 | alice に 4 マス（`passive-voice.by-and-phrases`・`passive-voice.practice` を足す） |
| 04 | 全部完了 | alice に 5 マス（`('passive-voice.test', 'grammar_test', 5)` を足す）。見える章が 1 つのときだけ全部完了になる（章が 2 つ以上なら、全部の章のマスを入れる） |
| 05 | 夜（sleepy） | alice。設定でタイムゾーンを今が 18 時以降の地域にし、今日の記録を昨日に動かす（M1-7 の D3 の SQL） |
| 06 | 読み込み中 | `DEV_API_DELAY_MS=2000 pnpm --filter web dev`（M1-9） |
| 07 | エラー | `pathApi.get` を一時的に throw させる（確かめたら戻す） |
| 08 | 見える章が無い | api を `GRAMMAR_SHOW_DRAFTS=false` で起動する（ローカルの章は全部下書きなので、`units` が空になる。M3-9） |
| 09 | 挑戦中の読解がある | alice が問題を開始して提出しない（`GET /api/attempt/in-progress` に 1 つ）。02 のデータで |

状態を作る SQL（dev の DB。`celebrated_at` を入れて演出待ちにしない）：

```sql
DELETE FROM learning_path_completions
WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local');

INSERT INTO learning_path_completions (user_id, tile_key, tile_kind, completed_at, celebrated_at, created_at, updated_at)
SELECT u.id, t.tile_key, t.tile_kind, now() - ((10 - t.ord) || ' minutes')::interval, now(), now(), now()
FROM users u
CROSS JOIN (VALUES
  ('passive-voice.basics', 'grammar_section', 1),
  ('passive-voice.tenses-and-modals', 'grammar_section', 2)
) AS t(tile_key, tile_kind, ord)
WHERE u.email = 'alice@dev.local';
```

M3-2 の後は `learning_path_completions` テーブルに `grammar_activity_id` カラムがあるが、NULL でよい（活動の参照を持たない行として入る）。

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（0 マス） | bob、何もしない | `/` を開き、主要ボタンを押す | 最初のマスにルミ、マスの右に次の 1 マスのカード（「1 / 5 マス目」「最初のマスから始めましょう」「受動態の基本（約 9 分）」「始める」）。押すと `/grammar/passive-voice/basics`（M3-4 の節のページ） |
| 正常（読解を解いていても初めて） | alice、マスは 0（読解の提出はある） | `/` | 「最初のマスから始めましょう」「始める」（D71 (1)） |
| 正常（途中） | alice、2 マス | `/` を開き、現在地のマスを押す | 2 マスが黄緑、点線も 2 本黄緑。現在地（3 つめの読む節）にルミ。押すと `/grammar/passive-voice/by-and-phrases` |
| 正常（完了したマス） | alice、2 マス | 完了したマスを押す | その節のページ（復習） |
| 境界（ユニットの最後） | alice、4 マス | `/` | 最後のマス（章末テスト）が報酬のマス（96 × 80px）で、外側の奥に閉じた蛍籠、内側の手前にルミ、内側に次の 1 マスのカード（「5 / 5 マス目」）。ルミと籠が重ならず、375px でもボードの枠に収まる。帯のバーが 4 / 5。4 つめ（解く節）のマスは鉛筆のアイコンだった |
| 境界（全部完了） | alice、5 マス | `/` | 全部が黄緑で、報酬のマスの籠は開いた形、右上に ✓。ルミは籠の内側の手前に立ち、同じマスのカードに「すべての章を終えました」「読みたい記事を選ぶ」（`/passages`）。ボードの下に「次の章は準備ができたら出ます」 |
| 境界（見える章が無い） | alice、08 | `/` | ボードの場所に考えるルミと「文法の章を準備しています」、主要ボタン「読みたい記事を選ぶ」（`/passages`）。今日の記録は出る |
| 挑戦中の読解 | alice、09 | 1280×800・375×667 で `/` | ボードの上に「挑戦中の問題」と題・期限までの残り、副のボタン「続きを解く」（`/attempts/{id}`）。主要ボタンはカードの「続きから」（文法のマス）の 1 つだけ（C1） |
| 未到達を押す | alice、2 マス | 未到達のマスを押す | マスの下に「『練習』は前のマスを終えると開きます」が出て、2.5 秒で消える。画面は移らない |
| キーボード | alice、2 マス | Tab でマスに移り、Enter | フォーカスの輪が見える。現在地で Enter を押すと開く。スクリーンリーダで「ユニット 1 マス 3 読む節 by と決まった言い回し 現在地 約 9 分」（名前は教材の節の名前） |
| スクロール | alice、4 マス | 375×667 で `/` を開く | 現在地のマス（ルミ）が画面の上から 40% あたりに見え、カード（主要ボタン）が下のタブの上まで全部見える。横スクロールが出ない |
| 配置（D55 (1)） | alice、0・2・4 マスと挑戦中 | 1280×800・1024×768・375×667 で `/` を開く | 主要ボタンは 1 つで、現在地のマスの隣のカードにある。1280px はマスの内側の横、1024px と 375px はマスの下。開いた直後にマスとボタンがファーストビューに入る。カードがボードの列からはみ出さない。右の列（1280px）は「今日の記録」で、ボードを送っても見えている |
| 読解への副の入口 | alice | 今日の記録の「記事を選ぶ」（仮。デザイナの案の場所）を押す | `/passages`。主要ボタンの見た目ではない |
| 夜 | alice、05 の状態 | `/` | 現在地のルミが眠っている。学んだ後に開くと待機に戻る |
| 読み込み中 | alice、`DEV_API_DELAY_MS=2000` | `/` | 帯とマスの骨組みが出て、読み込み後にずれない（CLS 0.1 以下） |
| エラー | alice、`pathApi.get` を throw | `/` | ボードの場所に「学習パスを読み込めませんでした」と「開き直して」の文字のリンク、同じカードに主要ボタン（おすすめの 1 問）。今日のパネル（今日の記録）と挑戦中の知らせは出る |
| reduced motion | alice | OS の「視差効果を減らす」をオン | 現在地の輪が脈打たず、ルミが揺れない（画面録画） |

データの戻し方：`DELETE FROM learning_path_completions WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local');`。タイムゾーンは設定で元に戻す。昨日に動かした記録は M1-7 の D3 のとおり戻す。09 で始めた挑戦は、提出するか期限（24 時間）が切れれば一覧から消える（自分の worktree の dev DB を作り直してもよい）。

参考のサービスとの比較（C-2 の「進み（ホーム・ボード）」）：

| 観点 | 参考 | この step での判定の目安 |
| --- | --- | --- |
| ★ 開いた瞬間に「次にやること」が 1 つに決まっている | Duolingo の学習パス、TryHackMe のダッシュボード | 主要ボタンは現在地のマスの隣のカードの 1 つだけ（Duolingo の現在地のノードの吹き出しの「始める」と同じ置き方） |
| ★ 現在地がスクロールせずに見える | 同上 | 開いたときに現在地へスクロールする（自分でスクロールしなくてよい）。カードも一緒に見える |
| ★ マスの完了が演出で分かる | 同上 | 「該当なし（M2-6）」 |
| 連続日数と XP が常に見える | Duolingo | ナビ（M1-5・M2-4） |
| 鍵のマスで止まらない | TryHackMe | 「該当なし（M5-4）」 |
| マスに所要時間が出る | TryHackMe・HTB のパス | 主要ボタンの補足と読み上げのラベル |
| 次にやることが 1 本の道で決まり、選ばせない（O16 の文法） | Duolingo の学習パス | ボードは文法の章の順だけで、読解と単語のマスを混ぜない。読解は副の入口から自分で選ぶ |

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 0 マス・途中・ユニットの最後・全部完了・見える章が無いの 5 つの状態の画面（SQL と `GRAMMAR_SHOW_DRAFTS` で作る） | スクリーンショット 01〜04・08 |
| 挑戦中の読解の問題があるときも、主要ボタンはカードの文法の次のマスで 1 つ。知らせの「続きを解く」でその挑戦に戻れる（C1・D71 (1)） | スクリーンショット 09 と D3 の「挑戦中の読解」 |
| 現在地のマスと主要ボタンを押すと、文法の節のページ（M3-4）が開く（404 にならない） | D3 の「正常（0 マス）」「正常（途中）」 |
| 挑戦中の知らせ・見える章が無いとき・全部の章を終えたとき・読解への副の入口が、デザイナの案（M0-6）どおり | デザイナの見本とスクリーンショットを並べた画像 |
| 375px でボードが横にはみ出さず、現在地が最初から見える位置にスクロールしている | スクリーンショットと D3 の「スクロール」。DOM の実測（`document.documentElement.scrollWidth <= innerWidth`） |
| マスをキーボードで選んで開ける。各マスに読み上げ用のラベル | D3 の「キーボード」 |
| 主要ボタンが現在地のマスの隣のカードにあり、1280×800・1024×768・375×667 の開いた直後のファーストビューに、マスと一緒に入る（D55 (1)・C1） | D3 の「配置」のスクリーンショット（0・2・4 マスと挑戦中） |
| Duolingo の学習パスとの比較表 | 上の表を PR に載せる |
| ★ 表示の計算の純関数（並べ方・ラベル・行き先・主要ボタン・夜）の全部の分岐にテストがある（E6） | `path-layout.test.ts`・`path-labels.test.ts`・`home-state.test.ts` |
| ★ 読み込み中とエラーの状態がある（B4）。読み込みでずれない（C10） | スクリーンショット 06・07 と Lighthouse の CLS |
| ★ 色の直書きが無い（C3）。Lighthouse が main より下がっていない（C11） | 上のコマンドと Lighthouse の結果 |
| ユニットの最後で、ルミと蛍籠が重ならず、375px と 1280px でボードの枠に収まる | スクリーンショット 03・04 |
| **本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で、通常と reduced motion の両方・375px と 1280px の画面録画を PR に載せる**（D4・D44）。相互レビューのエンジニアとディレクタも自分で起動して録画して確かめた | 画面録画と、PR 本文の「相互レビューの記録」・ディレクタの判定 |

## 次の step での利用

- **step6（M2-6 ジャンプ）**: 跳ぶのは文法のマス（節の完了・章末テストの採点の後）。`PathBoard` に `pendingCelebrationTileKeys` を足し、演出待ちのマスを「まだ」に巻き戻して描いてから順に進める。`PathTile` に塗りの層（`data-tile-part="light"`）、`PathConnectors` に光る点線の層、`PathLumi` の入れ子の箱（`data-lumi-part`）を動かし、`PathUnitHeader` の `completedTileCount` を演出に合わせて変える。`PathNextCard` を踏み切り（160ms）で 120ms かけて消し、着地の後（960ms）に着いたマスの横に出す（`learning-path-motion.md` の「時間の流れ」）。`PathLumi` のいちばん内側の箱にスプライトシートの枠を足し、`FireflyCage` に開く動き（`opening`）を足す。跳ぶ距離はマスの `data-lumi-stand-x`・`data-lumi-stand-y` から測る
- **M3-5・M3-6（文法の節の完了・章末テストの結果）**: マスが埋まったら「ボードに戻る」で `/` へ。ここでボードが演出待ちのマスを受け取る（D71 (3)。読解の結果と単語帳のふりかえりからは戻らない）
- **step10（M2-10）**: 今日のパネルに救済の残りと知らせを足す（ボードは触らない）
- **M3-3（文法の章の一覧）**: ナビに「文法」を足すときは、この step で `NAV_ICON_PATHS` に足した `grammar` を使う（`d` を足し直さない）。M2-5 より後にマージするなら、見出しの帯に「文法ガイド」（`/grammar/{chapter_key}`）を足す
- **M3-7b（文法の活動でマスを埋める）**: 節を完了すると現在地のマスが埋まり、ホームで黄緑になる（この step の描き方のまま）
- **M5-4（鍵のマス）**: 鍵のマスを押したときの「Pro のプランで開きます」を、Pro の案内と「飛ばして先へ」のダイアログに変える
- **意図的に省いたもの**: 演出（step6）、マスの「途中」の段階の点と「つづき」、満点の印、「文法ガイド」のボタン（M3-3 と後の方）
