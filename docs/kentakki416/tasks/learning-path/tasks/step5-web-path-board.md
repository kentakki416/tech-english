# step5: ホームのボード（M2-5）

ホームのボードの場所（M1-7 の `BoardPlaceholder`）を学習パスのボードに置き換える。ユニットの見出しの帯、キーキャップの形のマス、ユニットの最後の報酬のマス（閉じた蛍籠。O13）、マスどうしをつなぐ点線の弧、現在地のマスに立つルミと「スタート」の吹き出しを描き、ホームの主要ボタン「続きから」を現在地のマスへ向ける。仕様は [README の「学習パスの形」「マスの状態」](../README.md#学習パスの形)、見た目の値は [learning-path-motion.md](../../../relaunch/design/learning-path-motion.md) が正本。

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
| `GET /api/user/stats` ほか M1-7 の 3 つ | 同上（今のまま） | Server Component | 必須 |

`GET /api/path` のレスポンスは step2 の `getLearningPathResponseSchema`（型 `GetLearningPathResponse`）。

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/features/path/path.api.ts`（新規） | `pathApi.get` |
| `apps/web/src/features/path/path-layout.ts`（新規） | マスの横のずれ・縦の位置・線の弧・スクロールの位置の純関数 |
| `apps/web/src/features/path/path-labels.ts`（新規） | 読み上げのラベル・行き先の URL・アイコン・補足の文の純関数 |
| `apps/web/src/features/home/home-state.ts` | `resolveHomePrimaryAction` を現在地のマスを受ける形に変える。`getHourInTimeZone`・`shouldLumiSleep` を足す |
| `apps/web/src/components/features/path/PathBoard.tsx`（新規） | ボード（Client） |
| `apps/web/src/components/features/path/PathUnitHeader.tsx`（新規） | ユニットの見出しの帯 |
| `apps/web/src/components/features/path/PathTile.tsx`（新規） | マス（キーキャップ） |
| `apps/web/src/components/features/path/PathTileIcon.tsx`（新規） | マスのアイコン（SVG）。読解・単語・文法の形は `NAV_ICON_PATHS` から読む |
| `apps/web/src/components/features/navigation/nav-icon-paths.ts`（新規） | ナビ・マス・文法で共有するアイコンの形 `NAV_ICON_PATHS`（`NavIcon.tsx` から移し、`grammar` を足す） |
| `apps/web/src/components/features/navigation/NavIcon.tsx` | `ICON_PATHS` を消し、`NAV_ICON_PATHS` を読む（見た目は変わらない） |
| `apps/web/src/components/features/path/PathConnectors.tsx`（新規） | マスどうしの点線の弧（SVG） |
| `apps/web/src/components/features/path/PathLumi.tsx`（新規） | 現在地のルミ・影・吹き出し。報酬のマスでは籠の内側の手前に立つ |
| `apps/web/src/components/features/path/PathRewardCage.tsx`（新規） | 報酬のマスの外側の奥に蛍籠を置く |
| `apps/web/src/components/features/path/FireflyCage.tsx`（新規） | 閉じた籠・開いた籠の絵（M2-11 の WebP。開く動きは step6 が足す） |
| `apps/web/src/components/features/path/PathBoardUnavailable.tsx`（新規） | ボードを読み込めなかったとき |
| `apps/web/src/components/features/path/use-element-width.ts`（新規） | ボードの幅を測る hook |
| `apps/web/src/components/features/home/BoardPlaceholder.tsx` | 消す |
| `apps/web/src/components/ui/Lumi.tsx` | M1-15 がマージ済みなら変えない（`sleepy` の WebP と SVG、`resolveLumiSrc(pose, size)` が入っている）。M1-15 より先なら、ポーズ `sleepy` を今の形（SVG）で足し、M1-15 が WebP に替える（`isEager` は M1-8 で足してある） |
| `apps/web/test/components/ui/Lumi.test.tsx` | ポーズの一覧に `sleepy` を足す。ポーズの一覧は `satisfies Record<LumiPose, true>` で作ってあり、`LumiPose` にポーズを足すとこのテストに足すまで型エラーになる（足したポーズの SVG の `id` の頭と gzip 後の重さも同じテストが確かめる。M2-6・M2-7・M2-10 も同じ） |
| `apps/web/public/characters/lumi/lumi-sleepy.svg`（新規） | 試作の `lumi-sleepy.svg`（`id` を直す）。48px 以下で使う |
| `apps/web/src/app/globals.css` | ユニットの帯・吹き出し・ルミの影の色とマスの影のトークンを足す |
| `apps/web/src/app/(with-nav)/(home)/page.tsx` | パスと自分の取得を足し、ボードを置く |
| `apps/web/src/app/(with-nav)/(home)/loading.tsx` | ボードの場所の骨組みを帯とマスの形にする |
| `apps/web/test/features/path/path-layout.test.ts`（新規）・`path-labels.test.ts`（新規）・`test/features/home/home-state.test.ts` | テスト |
| `docs/screenshots/web-path-board/` | before / after と画面録画（D4） |

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| ボード | `relaunch/design/prototypes/index.html` の「学習パス」（`buildBoard`・`placeLumi`・`linkPath`、CSS の `.tile`・`.unit-banner`・`.lumi-*`・`.start-bubble`） | マスの大きさ・厚み・影、3 状態の色、点線の弧、ルミの足の位置、吹き出しの左右 |
| ホーム | `relaunch/design/screens.md` の「ホーム（学習パス）」 | 中央のパス（最大 480px）と右の今日のパネル、スマホはパスの上に今日のパネル |
| ルミ | M1-15 の WebP（48px 以下は `relaunch/design/prototypes/character/lumi-idle.svg`・`lumi-sleepy.svg`） | 待機と眠い |
| 報酬のマス | `relaunch/design/learning-path-motion.md` の「報酬のマス」と `relaunch/design/prototypes/3d/screenshots/board-last-tile-sequence.png` | 籠は外側の奥、ルミは内側の手前。重ならず、375px でもボードの枠に収まる |

モックとの違い：

- 「UNIT 1」「START」の英字は、品質ゲートの B5（英語の表示名を増やさない）に合わせて「ユニット 1」「スタート」にする。書体（Rubik の太字・字間）はモックのまま
- 見出しの帯の「文法ガイド」のボタンは、文法の章が無いので置かない（M3-7）
- 現在地のマスの中の段階の点（`.pips`）は、マスの「途中」を出さないので置かない（README の「M2 で作らないもの」）
- マスのアイコンは試作の本・カード・Aa ではなく、ナビと同じ形（読解は `< >` と 2 行、単語は傾いたカードと A、文法は開いた本）にする。1 つの意味に 1 つの形にするため（`design-system.md` の「アイコン」、D45 (5)）

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step2（M2-2） | `GET /api/path`、`@repo/api-schema` の `getLearningPathResponseSchema` | 前提 |
| M1-7（design-foundation step7） | `(with-nav)/(home)/page.tsx`・`TodayPanel`・`home-state.ts` の `resolveHomePrimaryAction`・`BoardPlaceholder` | 前提。`BoardPlaceholder` を消してボードに置き換える |
| M1-8（design-foundation step8） | `Lumi` | 前提。`sleepy` を足す |
| M1-9（design-foundation step9） | `(home)/loading.tsx`・`Skeleton` | 前提。ボードの場所の骨組みを変える |
| M1-3（design-foundation step3） | `Panel`・`ButtonLink`・`ProgressBar` | 前提 |
| M1-11（#176） | ナビのアイコンの線画（`NavIcon.tsx` の `ICON_PATHS`） | 前提。形を `nav-icon-paths.ts` に移してマスと共有する |
| M2-11 | 蛍籠の静止画 `firefly-cage-closed-240.webp`・`firefly-cage-opened-240.webp` | 前提 |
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
        P->>API: M1-7 の 3 つ（stats・単語帳・一覧）
    end
    API-->>P: path・user・stats ほか
    P->>H: findCurrentTile・resolveHomePrimaryAction
    H-->>P: 主要ボタン（現在地のマスへ）
    P->>H: getHourInTimeZone・shouldLumiSleep
    H-->>P: ルミのポーズ（idle / sleepy）
    P-->>U: 今日のパネルとボード（Server で描いた HTML）
    B->>B: ボードの幅を測り、点線の弧を描く
    B->>B: 現在地のマスが上から 40% に来るようにスクロール
    U->>B: マスを押す
    alt 完了・現在地
        B->>U: マスの行き先へ（読解・単語帳）
    else 未到達
        B-->>U: 「前のマスを終えると開きます」を 2.5 秒出す
    end
```

### 処理の流れ

1. `pathApi.get()` を、M1-7 の 3 つの取得と `getUser()` と並べて取得する。パスの取得の失敗は null にし、ボードの場所に「ボードを読み込めませんでした」を出す（ホームは落とさない）
2. `findCurrentTile` で現在地のマスを引き、`resolveHomePrimaryAction` で主要ボタンを決める（現在地のマスの行き先。全部完了なら「おすすめの 1 問を解く」。パスが取れなければ M1-7 のまま）
3. `getHourInTimeZone(new Date(), user.timezone)` と、今日学んだか（`isStudiedToday`）から `shouldLumiSleep` でルミのポーズを決める
4. `PathBoard` を描く。マスの横の位置は CSS（コンテナの幅の単位 `cqw`）で決めるので、サーバーで描いた HTML の時点で正しい位置に出る
5. ブラウザで、ボードの幅を測ってから点線の弧を描き、現在地のマスが画面の上から 40% あたりに来るようにスクロールする（もう見えていれば動かさない）
6. 完了・現在地のマスはリンク、未到達のマスはボタンにし、押すと小さな案内を出す

## 画面の状態

| 状態 | 条件 | ボード | 主要ボタン（今日のパネル） |
| --- | --- | --- | --- |
| 0 マス | 埋まったマスが無い | 最初のマスにルミと「スタート」。ほかは灰色 | 見出し「最初のマスから始めましょう」、「始める」、補足「読解を 1 問（約 10 分）」 |
| 途中 | 一部が埋まっている | 埋まったマスは黄緑、点線も黄緑。現在地にルミ | 「今日の 1 マスを進めましょう」「続きから」（今日の分を終えた人は「今日の分は終わりました」「もう 1 マス進める」） |
| ユニットの最後 | 現在地がユニットの最後のマス（報酬のマス） | 最後のマスの外側の奥に閉じた蛍籠、内側の手前にルミ。帯のバーが 4 / 5 | 同上。補足「仕上げの 1 問（約 10 分）」 |
| 全部完了 | `is_completed` が true | 全部のマスが黄緑。ルミは最後のマスに立ち、吹き出しは出さない。ボードの下に「次のユニットは文法の章ができたら出ます」 | 「すべてのマスを終えました」「おすすめの 1 問を解く」（`/passages/random`） |
| 夜 | ユーザーのタイムゾーンで 18 時以降、今日まだ学んでいない | 現在地のルミが `sleepy` | 変わらない |
| 読み込み中 | ― | 帯と 5 つのマスの形の骨組み（`(home)/loading.tsx`） | 骨組み |
| エラー | `GET /api/path` の失敗 | ボードの場所に考えるルミと「ボードを読み込めませんでした」「開き直す」 | M1-7 のまま（おすすめの 1 問） |

| マスの状態 | 見た目 | 要素 | 押したとき |
| --- | --- | --- | --- |
| 完了 | 黄緑のグラデーション、厚みは `primary-deep`、光、✓ | リンク | 中身をもう一度（読解は解いた問題の開始確認、消えていれば一覧。単語は単語帳のトップ） |
| 現在地 | `tile-current-*`、外に 3px の黄緑の輪が脈打つ、アイコンが黄緑 | リンク | 中身を開く（読解は `/passages/random`、単語は `/vocabulary/session`） |
| 未到達 | `tile-locked-*`、アイコンが `fg-faint` | ボタン | 「前のマスを終えると開きます」 |
| 鍵・取り残し | M2 では返らない。鍵は未到達と同じ見た目のボタン、取り残しは未到達の見た目のリンク | ― | 鍵は「Pro のプランで開きます」（M5-4 で案内に変える） |

## 設計方針

- **マスの横の位置は CSS で決める**。`left: calc(50% + {ずれ} * min(1px, (100cqw - 100px) / 260))` にし、ボードを `@container` にする。motion の「振れ幅は画面幅に合わせて縮める（`min(1, (幅 - 100) / 260)`）」を CSS で書いたもの。JS で幅を測ってから並べると、サーバーで描いた HTML の位置が違って読み込みの後にずれる（CLS）ので採らない
- **点線の弧だけは幅を測ってから描く**。SVG の道の座標は `cqw` で書けないので、`ResizeObserver` でボードの幅を測り、`calculateTilePoints` で CSS と同じ式から座標を出す。弧は飾りで、後から重ねても場所を取らない（`absolute`）のでずれない。CSS の式と JS の式が食い違わないことは `calculateSwing` のテストで見る
- **縦は 125px 間隔**、最初のマスは区画の上から 100px（ルミの頭が見出しの帯に重ならないように。試作の 60px から下げた）、最後のマスの下に 72px。ユニットごとに左右を反転する（motion）。ずれの値 `-30 / +40 / +68 / +10 / -70 / -104` は 6 つで繰り返す
- **ルミは現在地のマスと同じ CSS の位置に置く**。足をマスの上面の奥（中心から 20px 上）に合わせる。報酬のマスだけは、籠に重ならないよう籠の内側の手前（中心から横に ±24px・下に 6px）に立たせる（`resolveLumiStand`）。全部完了のときは最後のマスに立たせ、吹き出しを出さない。ルミは飾り（`alt=""`）で、情報はマスの読み上げのラベルで伝える。ルミの要素は「影・動かす箱・跳ねる箱・つぶれる箱」の入れ子にしておく（step6 が別々に動かす）
- **吹き出しは、マスが中央より右（ずれが 20px より大きい）なら左に、そうでなければ右に出す**（motion。画面の端で切れないように）
- **報酬のマス（ユニットの最後）**：上面を 96 × 80px にし、アイコンの代わりに閉じた蛍籠（M2-11 の WebP、高さ 52px）を置く（O13。learning-path-motion.md の「報酬のマス」）。籠はマスの外側（画面の端の側）の奥、ルミは内側（中央の側）の手前。外側の判定は吹き出しと同じ境目（ずれが 20px より大きければ籠が右）にし、吹き出しがいつも籠と反対側に出るようにする。完了したら籠は開いた形の静止画にし、上面の右上に小さな ✓（直径 18px）を出す。ルミの足のずれと籠の側は、step6 が跳ぶ距離を測れるようにマスの `data-lumi-stand-x`・`data-lumi-stand-y`・`data-cage-side` に書く
- **完了・現在地のマスはリンク（`next/link`）、未到達はボタン**。押せないマスもフォーカスでき、押すと理由を出す（何も起きないボタンにしない）。案内は `role="status"` で読み上げ、2.5 秒で消す
- **読み上げのラベル**は「ユニット 1 マス 3 読解 現在地 約 10 分」（ロードマップの完了条件の形）。ルミと吹き出しは `aria-hidden`
- **マスの行き先は api の `target` から web で URL にするだけ**（`resolveTileHref`）。どのマスが押せるか・現在地はどこかは api が決めた `state` を使い、web で判定しない（R5）
- **主要ボタンは現在地のマス**（M1-7 の「M2-5 で現在地のマスに置き換える」）。見出しと文言は M1-7 の 3 つの状態（初めて・学習中・今日の分を終えた）で変え、行き先と補足は現在地のマスで決める。補足は「読解を 1 問（約 10 分）」（B5 の中黒を使わない）。ただし期限のある挑戦中の問題があるときは、M1-7 と同じく現在地のマスより先にその挑戦に戻す（「挑戦を続ける」。D46 (2)）
- **640px 未満では今日のパネルを畳む**（D46 (4)。`screens.md` の案）。見出し・主要ボタン・連続学習日数だけを出し、残りの行（週の目標・今日の単語の復習・挑戦中の問題）は開閉にする。全部の行を出したままだと、375×667 でボードの場所の上端が約 540px まで下がり（M1-7 の実測。下のタブの上端は 610px）、現在地のマスがスクロールせずに見えなくなるため
- **現在地へのスクロール**：開いたときに現在地のマスが画面の上から 40% に来るようにする（screens.md）。すでにその位置より上に見えていれば動かさない。スマホでは今日のパネルがボードの上にあるので、現在地が 3 マス目より後だとパネルの主要ボタンが画面の上に隠れる。そのときは現在地のマスの「スタート」の吹き出しが同じ行き先の入口になる（C1 の判定はスクロールの後の画面でも主要な入口が 1 つで見えていること、として PR に書く）
- **夜のルミ**：ユーザーのタイムゾーンで 18 時以降、今日まだ学んでいなければ `sleepy`（README の未決 12）。時刻はサーバーで `Intl.DateTimeFormat` から求める（ブラウザの時計ではなく、学習記録と同じユーザーのタイムゾーン）
- **パスの取得の失敗ではホームを落とさない**。ボードの場所に理由と「開き直す」を出し、主要ボタンは M1-7 の「おすすめの 1 問」に戻す（B4 のエラーの状態）
- **色はトークンだけ**（C3）。デザインシステムの表に無い色（ユニットの帯の藍のグラデーション・帯の厚み・吹き出しの厚み・ルミの影）とマスの影を `globals.css` の `@theme` に足す。マスの影は側面の色（`--wall`）をマスごとに変えるので、影のトークンの中で `var(--wall)` を使い、マスの状態のクラスで `--wall` を決める
- **ボードは Client Component**（幅の測定・スクロール・案内の表示）。マス・帯・アイコンは `"use client"` を付けない部品にし、`PathBoard` の中で使う
- **マスの読解・単語・文法のアイコンはナビと同じ形を使い、形の `d` はナビのアイコンの置き場所の 1 か所（`navigation/nav-icon-paths.ts` の `NAV_ICON_PATHS`）にまとめる**（D45 (5)）。マスとナビで別に写すと、どちらかを直したときに形がずれ、「1 つの意味に 1 つの形」が崩れる。マスにしか出ない ✓・星は `PathTileIcon` に置く（ユニットの最後は蛍籠の絵にする）。アイコンの名前もナビの項目にそろえる（`passages`・`vocabulary`・`grammar`）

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

const BUBBLE_LEFT_THRESHOLD = 20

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

export const isBubbleOnLeft = (offset: number): boolean => offset > BUBBLE_LEFT_THRESHOLD

export type CageSide = "left" | "right"

const REWARD_LUMI_STAND = { x: 24, y: 6 }

const REWARD_CAGE_POINT = { x: 22, y: -12 }

/**
 * 籠は外側（画面の端の側）に置く。境目を吹き出しと同じにして、吹き出しがいつも籠と反対側に出るようにする
 */
export const resolveCageSide = (offset: number): CageSide => (isBubbleOnLeft(offset) ? "right" : "left")

export const resolveLumiStand = ({ isReward, offset }: { isReward: boolean, offset: number }): TilePoint => {
  if (!isReward) return { x: 0, y: -LUMI_LIFT }
  return { x: resolveCageSide(offset) === "left" ? REWARD_LUMI_STAND.x : -REWARD_LUMI_STAND.x, y: REWARD_LUMI_STAND.y }
}

export const resolveCagePoint = (offset: number): TilePoint => ({
  x: resolveCageSide(offset) === "left" ? -REWARD_CAGE_POINT.x : REWARD_CAGE_POINT.x,
  y: REWARD_CAGE_POINT.y,
})

export const calculateScrollTarget = ({
  elementTop,
  scrollY,
  viewportHeight,
}: {
  elementTop: number
  scrollY: number
  viewportHeight: number
}): number | null => {
  const target = Math.round(scrollY + elementTop - viewportHeight * SCROLL_ANCHOR_RATIO)
  return target > scrollY ? target : null
}
```

### `apps/web/src/features/path/path-labels.ts`（新規）

```ts
import type { GetLearningPathResponse } from "@repo/api-schema"

export type LearningPathUnit = GetLearningPathResponse["units"][number]

export type LearningPathTile = LearningPathUnit["tiles"][number]

export type PathTileIconName = "check" | "grammar" | "passages" | "reward" | "star" | "vocabulary"

const TILE_KIND_LABEL: Record<LearningPathTile["kind"], string> = {
  grammar_section: "文法",
  grammar_test: "章末テスト",
  reading: "読解",
  vocabulary: "単語",
}

const TILE_STATE_LABEL: Record<LearningPathTile["state"], string> = {
  completed: "完了",
  current: "現在地",
  locked: "鍵",
  stranded: "未完了",
  upcoming: "未到達",
}

/**
 * 読解・単語・文法はナビの項目と同じ名前にし、同じ形を使う
 */
const TILE_KIND_ICON: Record<LearningPathTile["kind"], PathTileIconName> = {
  grammar_section: "grammar",
  grammar_test: "star",
  reading: "passages",
  vocabulary: "vocabulary",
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
  `ユニット ${unitOrder} マス ${tileIndex + 1} ${TILE_KIND_LABEL[tile.kind]} ${TILE_STATE_LABEL[tile.state]} 約 ${tile.minutes} 分`

export const formatTileCaption = (tile: LearningPathTile): string => `${tile.title}（約 ${tile.minutes} 分）`

export const buildUnavailableTileHint = (tile: LearningPathTile): string =>
  tile.state === "locked" ? "Pro のプランで開きます" : `「${tile.title}」は前のマスを終えると開きます`

export const resolveTileIcon = ({
  isLastOfUnit,
  tile,
}: {
  isLastOfUnit: boolean
  tile: LearningPathTile
}): PathTileIconName => {
  if (isLastOfUnit) return "reward"
  if (tile.state === "completed") return "check"
  return TILE_KIND_ICON[tile.kind]
}

const convertSectionKeyToPath = (sectionKey: string): string => `/grammar/${sectionKey.replace(".", "/")}`

export const resolveTileHref = (tile: LearningPathTile): string | null => {
  if (tile.state === "locked" || tile.state === "upcoming") return null
  const isReview = tile.state === "completed"
  switch (tile.target.type) {
    case "grammar_section":
      return convertSectionKeyToPath(tile.target.section_key)
    case "grammar_test":
      return `/grammar/${tile.target.chapter_key}/test`
    case "reading":
      if (tile.target.passage_id !== null) return `/passages/${tile.target.passage_id}`
      return isReview ? "/passages" : "/passages/random"
    case "vocabulary":
      return isReview ? "/vocabulary" : "/vocabulary/session"
  }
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
```

### `apps/web/src/features/home/home-state.ts`

`HomePrimaryAction`・`HOME_PRIMARY_ACTIONS`・`RECOMMENDED_PASSAGE_PATH` は M1-7 のまま残し（パスが取れなかったときに使う）、次を足して `resolveHomePrimaryAction` を置き換える。

```ts
import { formatTileCaption, type LearningPathTile, resolveTileHref } from "@/features/path/path-labels"
```

```ts
export const HOME_EVENING_HOUR = 18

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

const PATH_COMPLETED_ACTION: HomePrimaryAction = {
  caption: "次のユニットは文法の章ができたら出ます",
  heading: "すべてのマスを終えました",
  href: RECOMMENDED_PASSAGE_PATH,
  label: "おすすめの 1 問を解く",
}

export const resolveHomePrimaryAction = ({
  currentTile,
  isPathCompleted,
  state,
}: {
  currentTile: LearningPathTile | null
  isPathCompleted: boolean
  state: HomeState
}): HomePrimaryAction => {
  if (isPathCompleted) return PATH_COMPLETED_ACTION
  if (!currentTile) return HOME_PRIMARY_ACTIONS[state]
  return {
    ...TILE_ACTION_TEXTS[state],
    caption: formatTileCaption(currentTile),
    href: resolveTileHref(currentTile) ?? RECOMMENDED_PASSAGE_PATH,
  }
}

export const getHourInTimeZone = (now: Date, timeZone: string): number =>
  Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone }).format(now))

export const shouldLumiSleep = ({ hasStudiedToday, hour }: { hasStudiedToday: boolean, hour: number }): boolean =>
  !hasStudiedToday && hour >= HOME_EVENING_HOUR
```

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

読解・単語・文法の形は、ナビのアイコンと同じ `NAV_ICON_PATHS` から読む（下の「ナビのアイコンの形を 1 か所にまとめる」）。✓・星はマスにしか出ないので、この部品に置く。ユニットの最後（`reward`）はアイコンを描かず、閉じた蛍籠の絵（`PathRewardCage`）を置く（O13）。

```tsx
import { NAV_ICON_PATHS } from "@/components/features/navigation/nav-icon-paths"
import type { PathTileIconName } from "@/features/path/path-labels"

const ICON_PATHS: Record<Exclude<PathTileIconName, "reward">, string[]> = {
  check: ["m5 12.5 4.5 4.5L19 7.5"],
  grammar: [NAV_ICON_PATHS.grammar],
  passages: [NAV_ICON_PATHS.passages],
  star: ["m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"],
  vocabulary: [NAV_ICON_PATHS.vocabulary],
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
- 試作のマスのアイコン（本・カード・Aa）は使わない。本は文法だけの形で、読解に使うとナビの読解（`< >` と 2 行）と食い違う（D45 (5)）

### ナビのアイコンの形を 1 か所にまとめる（`apps/web/src/components/features/navigation/nav-icon-paths.ts`（新規）・`NavIcon.tsx`）

ナビ・マス・文法の画面で 1 つの意味に 1 つの形を使う（`design-system.md` の「アイコン」、D45 (5)）ため、M1-11（#176）で `NavIcon.tsx` の `ICON_PATHS` に置いた線画の `d` を、同じ置き場所（`components/features/navigation/`）の `nav-icon-paths.ts` に移す。マスに文法のマスがあるので、この step で `grammar`（`nav-grammar.svg` の `d`）も足す。`d` はデザインの SVG から丸めずに写す（M1-11 と同じく、文字列の一致を確かめる）。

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
import { buildTileLeft, isBubbleOnLeft, type TilePoint } from "@/features/path/path-layout"

export function PathLumi({
  offset,
  pose,
  showsBubble,
  stand,
  top,
}: {
  offset: number
  pose: LumiPose
  showsBubble: boolean
  stand: TilePoint
  top: number
}) {
  const isLeft = isBubbleOnLeft(offset)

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
      {showsBubble && (
        <span
          className={`absolute -top-11 -translate-y-1/2 rounded-[10px] bg-fg px-3 py-1.5 font-display text-[13px] leading-none font-black tracking-[0.06em] whitespace-nowrap text-on-select shadow-[0_3px_0_var(--color-bubble-lip)] after:absolute after:top-1/2 after:-mt-1.5 after:border-y-6 after:border-y-transparent motion-safe:animate-bob ${isLeft ? BUBBLE_LEFT_CLASS : BUBBLE_RIGHT_CLASS}`}
          data-lumi-part="bubble"
        >
          スタート
        </span>
      )}
    </div>
  )
}
```

`BUBBLE_LEFT_CLASS`・`BUBBLE_RIGHT_CLASS` は部品の上に置く。`stand` はルミの足のずれ（`resolveLumiStand`。ふつうのマスは (0, -20)、報酬のマスは籠の内側の手前）。報酬のマスでも、吹き出しは籠と反対側（内側）に出る（`resolveCageSide` と `isBubbleOnLeft` の境目が同じ）。

```tsx
const BUBBLE_LEFT_CLASS = "right-10 after:-right-1.5 after:border-l-6 after:border-l-fg"

const BUBBLE_RIGHT_CLASS = "left-10 after:-left-1.5 after:border-r-6 after:border-r-fg"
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

import { useEffect, useRef, useState } from "react"

import { PathConnectors } from "@/components/features/path/PathConnectors"
import { PathLumi } from "@/components/features/path/PathLumi"
import { PathRewardCage } from "@/components/features/path/PathRewardCage"
import { PathTile } from "@/components/features/path/PathTile"
import { PathUnitHeader } from "@/components/features/path/PathUnitHeader"
import { useElementWidth } from "@/components/features/path/use-element-width"
import type { LumiPose } from "@/components/ui/Lumi"
import { calculateScrollTarget, calculateTileTop, calculateTrackHeight, resolveLumiStand, resolveTileOffset } from "@/features/path/path-layout"
import {
  buildTileAriaLabel,
  buildUnavailableTileHint,
  findLastTileKey,
  type LearningPathUnit,
  resolveTileHref,
  resolveTileIcon,
} from "@/features/path/path-labels"

const HINT_DURATION_MS = 2500

type PathBoardProps = {
  currentTileKey: string | null
  isCompleted: boolean
  lumiPose: LumiPose
  units: LearningPathUnit[]
}

export function PathBoard({ currentTileKey, isCompleted, lumiPose, units }: PathBoardProps) {
  const boardRef = useRef<HTMLDivElement>(null)
  const boardWidth = useElementWidth(boardRef)
  const [hint, setHint] = useState<{ message: string, tileKey: string } | null>(null)
  const lumiTileKey = currentTileKey ?? findLastTileKey(units)

  useEffect(() => {
    if (lumiTileKey === null) return
    const element = boardRef.current?.querySelector<HTMLElement>(`[data-tile-key="${lumiTileKey}"]`)
    if (!element) return
    const top = calculateScrollTarget({
      elementTop: element.getBoundingClientRect().top,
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
        {units.map((unit, unitIndex) => (
          <div key={unit.key} className="mt-10 first:mt-0">
            <PathUnitHeader completedTileCount={unit.completed_tile_count} unit={unit} />
            <div className="relative select-none" style={{ height: calculateTrackHeight(unit.tiles.length) }}>
              {boardWidth !== null && <PathConnectors boardWidth={boardWidth} tiles={unit.tiles} unitIndex={unitIndex} />}
              {unit.tiles.map((tile, tileIndex) => (
                <PathTile
                  key={tile.key}
                  ariaLabel={buildTileAriaLabel({ tile, tileIndex, unitOrder: unit.order })}
                  href={resolveTileHref(tile)}
                  icon={resolveTileIcon({ isLastOfUnit: tileIndex === unit.tiles.length - 1, tile })}
                  isReward={tileIndex === unit.tiles.length - 1}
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
                  showsBubble={tile.key === currentTileKey}
                  stand={resolveLumiStand({ isReward: tileIndex === unit.tiles.length - 1, offset: resolveTileOffset(tileIndex, unitIndex) })}
                  top={calculateTileTop(tileIndex)}
                />
              ))}
              <PathRewardCage
                offset={resolveTileOffset(unit.tiles.length - 1, unitIndex)}
                state={unit.is_completed ? "opened" : "closed"}
                top={calculateTileTop(unit.tiles.length - 1)}
              />
              {unit.tiles.map((tile, tileIndex) => hint?.tileKey === tile.key && (
                <p
                  key={tile.key}
                  className="absolute z-20 -translate-x-1/2 rounded-control bg-overlay px-3 py-2 text-xs whitespace-nowrap text-fg shadow-float"
                  role="status"
                  style={{ left: `calc(50% + ${resolveTileOffset(tileIndex, unitIndex)}px)`, top: calculateTileTop(tileIndex) + 52 }}
                >
                  {hint.message}
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>
      {isCompleted && (
        <p className="mt-4 text-center text-sm text-fg-muted">次のユニットは文法の章ができたら出ます。</p>
      )}
    </section>
  )
}
```

案内の横の位置は、マスの位置に近ければよいので振れ幅の縮小を掛けない（375px でもはみ出さないことは画面で確かめる。はみ出すときは `buildTileLeft` を使う）。

### `apps/web/src/components/features/path/PathBoardUnavailable.tsx`（新規）

```tsx
import { ButtonLink } from "@/components/ui/Button"
import { Lumi } from "@/components/ui/Lumi"
import { Panel } from "@/components/ui/Panel"

export function PathBoardUnavailable({ className = "" }: { className?: string }) {
  return (
    <Panel className={`flex min-h-80 flex-col items-center justify-center gap-4 text-center ${className}`}>
      <Lumi pose="think" size={96} />
      <h2 className="text-base font-semibold text-fg">学習パスを読み込めませんでした</h2>
      <p className="max-w-sm text-sm leading-relaxed text-fg-muted">時間をおいて開き直してください。今日のパネルのボタンから、おすすめの 1 問を解いて学習は続けられます。</p>
      <ButtonLink href="/" variant="secondary">開き直す</ButtonLink>
    </Panel>
  )
}
```

### `apps/web/src/app/(with-nav)/(home)/page.tsx`

```tsx
import type { Metadata } from "next"

import { TodayPanel } from "@/components/features/home/TodayPanel"
import { PathBoard } from "@/components/features/path/PathBoard"
import { PathBoardUnavailable } from "@/components/features/path/PathBoardUnavailable"
import {
  determineHomeState,
  findResumableAttempt,
  getHourInTimeZone,
  isStudiedToday,
  resolveHomePrimaryAction,
  RESUMABLE_SCAN_LIMIT,
  shouldLumiSleep,
  summarizeWeeklyGoal,
} from "@/features/home/home-state"
import { getUserStats } from "@/features/learning-record/get-user-stats"
import { EMPTY_PASSAGE_FILTER } from "@/features/passage/passage-query"
import { passageApi } from "@/features/passage/passage.api"
import { pathApi } from "@/features/path/path.api"
import { findCurrentTile } from "@/features/path/path-labels"
import { getUser } from "@/features/user/get-user"
import { vocabularyApi } from "@/features/vocabulary/vocabulary.api"
import { redirectIfSessionRejected } from "@/libs/session"

export const metadata: Metadata = {
  title: "ホーム",
}

export default async function HomePage() {
  const [stats, vocabularySummary, passagePage, path, user] = await Promise.all([
    getUserStats(),
    vocabularyApi.getSummary().catch(() => null),
    passageApi.getList({ ...EMPTY_PASSAGE_FILTER, limit: RESUMABLE_SCAN_LIMIT }).catch(() => null),
    pathApi.get().catch(() => null),
    getUser(),
  ]).catch(redirectIfSessionRejected)

  const hasStudiedToday = isStudiedToday(stats.streak.recent_days)
  const vocabularyDueCount = vocabularySummary?.due_count ?? null
  const state = determineHomeState({ attemptCount: stats.totals.attempt_count, hasStudiedToday, vocabularyDueCount })
  const currentTile = path ? findCurrentTile(path.units, path.current_tile_key) : null
  const lumiPose = shouldLumiSleep({ hasStudiedToday, hour: getHourInTimeZone(new Date(), user.timezone) }) ? "sleepy" : "idle"

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
      <h1 className="sr-only">ホーム</h1>
      <TodayPanel
        className="lg:col-start-2 lg:row-start-1"
        hasStudiedToday={hasStudiedToday}
        primaryAction={resolveHomePrimaryAction({ currentTile, isPathCompleted: path?.is_completed ?? false, state })}
        resumable={passagePage ? findResumableAttempt(passagePage.passages) : null}
        streakDays={stats.streak.current}
        vocabularyDueCount={vocabularyDueCount}
        weeklyGoal={summarizeWeeklyGoal(stats.goal)}
      />
      <div className="lg:col-start-1 lg:row-start-1">
        {path
          ? <PathBoard currentTileKey={path.current_tile_key} isCompleted={path.is_completed} lumiPose={lumiPose} units={path.units} />
          : <PathBoardUnavailable />}
      </div>
    </main>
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
  isBubbleOnLeft,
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
    it("籠の側の境目は吹き出しと同じ（ずれ 20px までは籠が左、吹き出しは右）", () => {
      expect(resolveCageSide(20)).toBe("left")
      expect(isBubbleOnLeft(20)).toBe(false)
      expect(resolveCageSide(21)).toBe("right")
      expect(isBubbleOnLeft(21)).toBe(true)
    })
  })
})

describe("isBubbleOnLeft", () => {
  describe("正常系", () => {
    it("中央より 20px を超えて右のマスは吹き出しを左に出す", () => {
      expect(isBubbleOnLeft(40)).toBe(true)
      expect(isBubbleOnLeft(20)).toBe(false)
      expect(isBubbleOnLeft(-104)).toBe(false)
    })
  })
})

describe("calculateScrollTarget", () => {
  describe("正常系", () => {
    it("マスが画面の上から 40% に来るスクロールの位置を返す", () => {
      expect(calculateScrollTarget({ elementTop: 900, scrollY: 0, viewportHeight: 800 })).toBe(580)
    })
  })

  describe("異常系", () => {
    it("すでに 40% より上に見えていれば動かさない", () => {
      expect(calculateScrollTarget({ elementTop: 200, scrollY: 0, viewportHeight: 800 })).toBeNull()
    })
  })
})
```

#### `apps/web/test/features/path/path-labels.test.ts`（新規）

```ts
import {
  buildTileAriaLabel,
  buildUnavailableTileHint,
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
  key: "warmup.reading-1",
  kind: "reading",
  minutes: 10,
  state: "current",
  target: { passage_id: null, type: "reading" },
  title: "読解を 1 問",
  ...overrides,
})

const buildUnit = (tiles: LearningPathTile[]): LearningPathUnit => ({
  completed_tile_count: tiles.filter(tile => tile.state === "completed").length,
  description: "技術文書の英文に慣れる",
  is_completed: tiles.every(tile => tile.state === "completed"),
  key: "warmup",
  order: 1,
  tiles,
  title: "準備運動",
})

describe("buildTileAriaLabel", () => {
  describe("正常系", () => {
    it("ユニット・マスの番号・種類・状態・時間を読み上げる", () => {
      expect(buildTileAriaLabel({ tile: buildTile(), tileIndex: 2, unitOrder: 1 })).toBe("ユニット 1 マス 3 読解 現在地 約 10 分")
      expect(buildTileAriaLabel({ tile: buildTile({ kind: "vocabulary", minutes: 4, state: "completed" }), tileIndex: 1, unitOrder: 1 })).toBe("ユニット 1 マス 2 単語 完了 約 4 分")
    })
  })
})

describe("resolveTileHref", () => {
  describe("正常系", () => {
    it("現在地の読解はおすすめの 1 問、単語は単語帳の 1 回分", () => {
      expect(resolveTileHref(buildTile())).toBe("/passages/random")
      expect(resolveTileHref(buildTile({ kind: "vocabulary", target: { type: "vocabulary" } }))).toBe("/vocabulary/session")
    })

    it("完了した読解は解いた問題の開始確認、単語は単語帳のトップ", () => {
      expect(resolveTileHref(buildTile({ state: "completed", target: { passage_id: 12, type: "reading" } }))).toBe("/passages/12")
      expect(resolveTileHref(buildTile({ kind: "vocabulary", state: "completed", target: { type: "vocabulary" } }))).toBe("/vocabulary")
    })

    it("文法のマスは節と章末テストの URL", () => {
      expect(resolveTileHref(buildTile({ kind: "grammar_section", target: { section_key: "sentence-core.subject-verb", type: "grammar_section" } }))).toBe("/grammar/sentence-core/subject-verb")
      expect(resolveTileHref(buildTile({ kind: "grammar_test", target: { chapter_key: "sentence-core", type: "grammar_test" } }))).toBe("/grammar/sentence-core/test")
    })
  })

  describe("異常系", () => {
    it("完了した読解の問題が消えていれば一覧へ", () => {
      expect(resolveTileHref(buildTile({ state: "completed", target: { passage_id: null, type: "reading" } }))).toBe("/passages")
    })

    it("未到達と鍵のマスは開かない", () => {
      expect(resolveTileHref(buildTile({ state: "upcoming" }))).toBeNull()
      expect(resolveTileHref(buildTile({ state: "locked" }))).toBeNull()
    })
  })
})

describe("resolveTileIcon", () => {
  describe("正常系", () => {
    it("完了は ✓、ユニットの最後は完了でも reward（籠の絵を置く）、ほかは種類のアイコン（読解・単語・文法はナビの項目と同じ名前）", () => {
      expect(resolveTileIcon({ isLastOfUnit: false, tile: buildTile({ state: "completed" }) })).toBe("check")
      expect(resolveTileIcon({ isLastOfUnit: true, tile: buildTile() })).toBe("reward")
      expect(resolveTileIcon({ isLastOfUnit: true, tile: buildTile({ state: "completed" }) })).toBe("reward")
      expect(resolveTileIcon({ isLastOfUnit: false, tile: buildTile() })).toBe("passages")
      expect(resolveTileIcon({ isLastOfUnit: false, tile: buildTile({ kind: "vocabulary" }) })).toBe("vocabulary")
      expect(resolveTileIcon({ isLastOfUnit: false, tile: buildTile({ kind: "grammar_section" }) })).toBe("grammar")
    })
  })
})

describe("formatTileCaption / buildUnavailableTileHint", () => {
  describe("正常系", () => {
    it("名前と時間を中黒を使わずに並べる", () => {
      expect(formatTileCaption(buildTile())).toBe("読解を 1 問（約 10 分）")
    })

    it("未到達は前のマスを終えると開くこと、鍵は Pro で開くことを伝える", () => {
      expect(buildUnavailableTileHint(buildTile({ state: "upcoming", title: "単語帳を 1 回" }))).toBe("「単語帳を 1 回」は前のマスを終えると開きます")
      expect(buildUnavailableTileHint(buildTile({ state: "locked" }))).toBe("Pro のプランで開きます")
    })
  })
})

describe("findCurrentTile / findLastTileKey", () => {
  describe("正常系", () => {
    it("現在地のキーのマスを返す", () => {
      const tile = buildTile({ key: "warmup.vocabulary-1" })
      expect(findCurrentTile([buildUnit([buildTile({ state: "completed" }), tile])], "warmup.vocabulary-1")).toBe(tile)
    })

    it("最後のユニットの最後のマスのキーを返す", () => {
      expect(findLastTileKey([buildUnit([buildTile(), buildTile({ key: "warmup.reading-3" })])])).toBe("warmup.reading-3")
    })
  })

  describe("異常系", () => {
    it("全部完了（現在地が null）や、定義に無いキーは null", () => {
      expect(findCurrentTile([buildUnit([buildTile()])], null)).toBeNull()
      expect(findCurrentTile([buildUnit([buildTile()])], "removed.tile")).toBeNull()
      expect(findLastTileKey([])).toBeNull()
    })
  })
})
```

#### `apps/web/test/features/home/home-state.test.ts`（変える）

M1-7 の `resolveHomePrimaryAction` の `describe` を置き換え、`getHourInTimeZone`・`shouldLumiSleep` を足す。

```ts
import type { LearningPathTile } from "@/features/path/path-labels"

const readingTile: LearningPathTile = {
  completed_at: null,
  key: "warmup.reading-1",
  kind: "reading",
  minutes: 10,
  state: "current",
  target: { passage_id: null, type: "reading" },
  title: "読解を 1 問",
}

describe("resolveHomePrimaryAction", () => {
  describe("正常系", () => {
    it("現在地のマスへ向け、文言は状態で変える", () => {
      expect(resolveHomePrimaryAction({ currentTile: readingTile, isPathCompleted: false, state: "first_time" })).toEqual({
        caption: "読解を 1 問（約 10 分）",
        heading: "最初のマスから始めましょう",
        href: "/passages/random",
        label: "始める",
      })
      expect(resolveHomePrimaryAction({ currentTile: readingTile, isPathCompleted: false, state: "studying" })).toEqual(expect.objectContaining({ label: "続きから" }))
      expect(resolveHomePrimaryAction({ currentTile: readingTile, isPathCompleted: false, state: "finished_today" })).toEqual(expect.objectContaining({ label: "もう 1 マス進める" }))
    })

    it("単語のマスは単語帳の 1 回分へ", () => {
      const vocabularyTile: LearningPathTile = { ...readingTile, key: "warmup.vocabulary-1", kind: "vocabulary", minutes: 4, target: { type: "vocabulary" }, title: "単語帳を 1 回" }
      expect(resolveHomePrimaryAction({ currentTile: vocabularyTile, isPathCompleted: false, state: "studying" })).toEqual(expect.objectContaining({ href: "/vocabulary/session" }))
    })

    it("全部完了はおすすめの 1 問", () => {
      expect(resolveHomePrimaryAction({ currentTile: null, isPathCompleted: true, state: "studying" })).toEqual(expect.objectContaining({
        heading: "すべてのマスを終えました",
        href: "/passages/random",
        label: "おすすめの 1 問を解く",
      }))
    })
  })

  describe("異常系", () => {
    it("パスが取れなかったときは M1-7 の文言でおすすめの 1 問", () => {
      expect(resolveHomePrimaryAction({ currentTile: null, isPathCompleted: false, state: "first_time" })).toEqual(expect.objectContaining({
        href: "/passages/random",
        label: "最初の 1 問を解く",
      }))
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
- `verify-web-page` skill で 4 つの状態の `/` を開き、`/sign-in` に飛ばされていない・コンソールの error が 0 件・ボードと主要ボタンが出ていること（D1）

before（M1-7 のボードの場所）/ after を `docs/screenshots/web-path-board/{before,after}-{番号}-{状態}-{1280,375}.png` に撮る。

画面録画（品質ゲートの D4・D44）：**本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で**、02（途中）と 03（ユニットの最後）を、通常と reduced motion（OS の「視差効果を減らす」）の両方、375px と 1280px で録画し（mp4 / webm / GIF）、`docs/screenshots/web-path-board/` に置く。この step の動きは現在地の輪の脈打ちとルミの待機の揺れで、reduced motion では止まっていることを録画で見せる。**相互レビューのエンジニアとディレクタも、自分でアプリを起動して録画して確かめる**（作者の録画を見るだけでは不可）。

| 番号 | 状態 | 作り方 |
| --- | --- | --- |
| 01 | 0 マス | bob（`learning_path_completions` テーブルに行が無い） |
| 02 | 途中 | alice に 2 マス（下の SQL の `('warmup.reading-1', 'reading', 1), ('warmup.vocabulary-1', 'vocabulary', 2)`） |
| 03 | ユニットの最後 | alice に 4 マス（`warmup.reading-2`・`warmup.vocabulary-2` を足す） |
| 04 | 全部完了 | alice に 5 マス（`warmup.reading-3` を足す） |
| 05 | 夜（sleepy） | alice。設定でタイムゾーンを今が 18 時以降の地域にし、今日の記録を昨日に動かす（M1-7 の D3 の SQL） |
| 06 | 読み込み中 | `DEV_API_DELAY_MS=2000 pnpm --filter web dev`（M1-9） |
| 07 | エラー | `pathApi.get` を一時的に throw させる（確かめたら戻す） |

状態を作る SQL（dev の DB。`celebrated_at` を入れて演出待ちにしない）：

```sql
DELETE FROM learning_path_completions
WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local');

INSERT INTO learning_path_completions (user_id, tile_key, tile_kind, completed_at, celebrated_at, created_at, updated_at)
SELECT u.id, t.tile_key, t.tile_kind, now() - ((10 - t.ord) || ' minutes')::interval, now(), now(), now()
FROM users u
CROSS JOIN (VALUES
  ('warmup.reading-1', 'reading', 1),
  ('warmup.vocabulary-1', 'vocabulary', 2)
) AS t(tile_key, tile_kind, ord)
WHERE u.email = 'alice@dev.local';
```

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（0 マス） | bob、何もしない | `/` を開き、主要ボタンを押す | 最初のマスにルミと「スタート」。主要ボタン「始める」、補足「読解を 1 問（約 10 分）」。押すと `/passages/random` の開始確認 |
| 正常（途中） | alice、2 マス | `/` を開き、現在地のマスを押す | 2 マスが黄緑、点線も 2 本黄緑。現在地（単語）にルミ。押すと `/vocabulary/session` |
| 正常（完了したマス） | alice、2 マス | 完了した読解のマスを押す | 解いた問題の開始確認（問題が無いときは `/passages`） |
| 境界（ユニットの最後） | alice、4 マス | `/` | 最後のマスが報酬のマス（96 × 80px）で、外側の奥に閉じた蛍籠、内側の手前にルミと「スタート」の吹き出し。ルミと籠が重ならず、375px でもボードの枠に収まる。帯のバーが 4 / 5 |
| 境界（全部完了） | alice、5 マス | `/` | 全部が黄緑で、報酬のマスの籠は開いた形、右上に ✓。ルミは籠の内側の手前に立ち吹き出しが無い。「次のユニットは文法の章ができたら出ます」。主要ボタン「おすすめの 1 問を解く」 |
| 未到達を押す | alice、2 マス | 未到達のマスを押す | マスの下に「『単語帳を 1 回』は前のマスを終えると開きます」が出て、2.5 秒で消える。画面は移らない |
| キーボード | alice、2 マス | Tab でマスに移り、Enter | フォーカスの輪が見える。現在地で Enter を押すと開く。スクリーンリーダで「ユニット 1 マス 3 読解 現在地 約 10 分」 |
| スクロール | alice、4 マス | 375×667 で `/` を開く | 現在地のマス（ルミと吹き出し）が画面の上から 40% あたりに見える。横スクロールが出ない |
| 夜 | alice、05 の状態 | `/` | 現在地のルミが眠っている。学んだ後に開くと待機に戻る |
| 読み込み中 | alice、`DEV_API_DELAY_MS=2000` | `/` | 帯とマスの骨組みが出て、読み込み後にずれない（CLS 0.1 以下） |
| エラー | alice、`pathApi.get` を throw | `/` | ボードの場所に「学習パスを読み込めませんでした」「開き直す」。今日のパネルは出て、主要ボタンは「続きから」（おすすめの 1 問） |
| reduced motion | alice | OS の「視差効果を減らす」をオン | 現在地の輪が脈打たず、ルミと吹き出しが揺れない（画面録画） |

データの戻し方：`DELETE FROM learning_path_completions WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local');`（M2 の前の状態に戻る）。タイムゾーンは設定で元に戻す。昨日に動かした記録は M1-7 の D3 のとおり戻す。

参考のサービスとの比較（C-2 の「進み（ホーム・ボード）」）：

| 観点 | 参考 | この step での判定の目安 |
| --- | --- | --- |
| ★ 開いた瞬間に「次にやること」が 1 つに決まっている | Duolingo の学習パス、TryHackMe のダッシュボード | 主要ボタンと現在地のマスの吹き出しが同じ行き先 |
| ★ 現在地がスクロールせずに見える | 同上 | 開いたときに現在地へスクロールする（自分でスクロールしなくてよい） |
| ★ マスの完了が演出で分かる | 同上 | 「該当なし（M2-6）」 |
| 連続日数と XP が常に見える | Duolingo | ナビ（M1-5・M2-4） |
| 鍵のマスで止まらない | TryHackMe | 「該当なし（M5-4）」 |
| マスに所要時間が出る | TryHackMe・HTB のパス | 主要ボタンの補足と読み上げのラベル |

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 0 マス・途中・ユニットの最後・全部完了の 4 つの状態の画面（SQL で作る） | スクリーンショット 01〜04 |
| 375px でボードが横にはみ出さず、現在地が最初から見える位置にスクロールしている | スクリーンショットと D3 の「スクロール」。DOM の実測（`document.documentElement.scrollWidth <= innerWidth`） |
| マスをキーボードで選んで開ける。各マスに読み上げ用のラベル | D3 の「キーボード」 |
| Duolingo の学習パスとの比較表 | 上の表を PR に載せる |
| ★ 表示の計算の純関数（並べ方・ラベル・行き先・主要ボタン・夜）の全部の分岐にテストがある（E6） | `path-layout.test.ts`・`path-labels.test.ts`・`home-state.test.ts` |
| ★ 読み込み中とエラーの状態がある（B4）。読み込みでずれない（C10） | スクリーンショット 06・07 と Lighthouse の CLS |
| ★ 色の直書きが無い（C3）。Lighthouse が main より下がっていない（C11） | 上のコマンドと Lighthouse の結果 |
| ユニットの最後で、ルミと蛍籠が重ならず、375px と 1280px でボードの枠に収まる | スクリーンショット 03・04 |
| **本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で、通常と reduced motion の両方・375px と 1280px の画面録画を PR に載せる**（D4・D44）。相互レビューのエンジニアとディレクタも自分で起動して録画して確かめた | 画面録画と、PR 本文の「相互レビューの記録」・ディレクタの判定 |

## 次の step での利用

- **step6（M2-6 ジャンプ）**: `PathBoard` に `pendingCelebrationTileKeys` を足し、演出待ちのマスを「まだ」に巻き戻して描いてから順に進める。`PathTile` に塗りの層（`data-tile-part="light"`）、`PathConnectors` に光る点線の層、`PathLumi` の入れ子の箱（`data-lumi-part`）を動かし、`PathUnitHeader` の `completedTileCount` を演出に合わせて変える。`PathLumi` のいちばん内側の箱にスプライトシートの枠を足し、`FireflyCage` に開く動き（`opening`）を足す。跳ぶ距離はマスの `data-lumi-stand-x`・`data-lumi-stand-y` から測る
- **step7（M2-7 結果）**: 「ボードに戻る」は `/` へ。ここでボードが演出待ちのマスを受け取る
- **step10（M2-10）**: 今日のパネルに救済の残りと知らせを足す（ボードは触らない）
- **M3-3（文法の章の一覧）**: ナビに「文法」を足すときは、この step で `NAV_ICON_PATHS` に足した `grammar` を使う（`d` を足し直さない）
- **M3-7（文法のユニット）**: 文法のマスの行き先（`resolveTileHref` の文法の分岐）を、M3 の URL と合わせて確かめる。見出しの帯に「文法ガイド」を足す
- **M4-1（おすすめの 1 問）**: api が現在地の読解のマスに `passage_id` を入れたら、`resolveTileHref` がそのまま `/passages/{id}` を返す（web の変更は無い）
- **M5-4（鍵のマス）**: 鍵のマスを押したときの「Pro のプランで開きます」を、Pro の案内と「飛ばして先へ」のダイアログに変える
- **意図的に省いたもの**: 演出（step6）、マスの「途中」の段階の点と「つづき」、満点の印、「文法ガイド」のボタン
