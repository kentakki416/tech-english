# apps/web

利用者が使う Next.js 16（App Router）の web アプリ。画面と、api を呼ぶサーバー側の薄い処理だけを持ち、業務の処理は api に任せる。作業するときの決まり（API の呼び方・Server Action の置き方・動作確認）は [`CLAUDE.md`](./CLAUDE.md)。

## 目次

- [アーキテクチャ](#アーキテクチャ)
  - [ディレクトリ構成](#ディレクトリ構成)
  - [依存の方向](#依存の方向)
  - [API型の利用ルール](#api型の利用ルール)
  - [設計原則](#設計原則)
  - [コンポーネントの分類基準](#コンポーネントの分類基準)
  - [Server Action の配置](#server-action-の配置)
  - [hooks の配置](#hooks-の配置)
- [データフェッチ戦略](#データフェッチ戦略)
  - [前提](#前提)
  - [4つの手段は2ペアで捉える](#4つの手段は2ペアで捉える)
  - [読み取りの分岐点](#読み取りの分岐点)
  - [判断フロー](#判断フロー)
  - [使い分け早見表](#使い分け早見表)
  - [取ったデータの持ち方](#取ったデータの持ち方)

## アーキテクチャ

### ディレクトリ構成

```
src/
  app/                        # ルーティング + ページ構成（薄く保つ）
    {route}/                  # 1 route = 1 ディレクトリ
      page.tsx                #   ページ（薄いグルー。componentsを組むだけ）
      actions.ts              #   Server Action（このページ専用・featuresに委譲）
    api/                      # Route Handler（認証cookie/redirect・Client Component から fetch する private な BFF）
  components/
    ui/                       # 汎用UIコンポーネント（ドメイン知識なしで動く）
    features/{feature}/       # 機能固有のUIコンポーネントと、その機能の画面で使うフック（use-*.ts）
  features/{feature}/         # ロジックのみ（API通信・型・表示のための計算。レンダリングと state なし）
  libs/                       # ユーティリティ（APIクライアント・機能に依らないフック等）
  proxy.ts                    # リクエストの前の認証の確認
```

### 依存の方向

```
app/ → components/ → features/(ロジック)
```

上位から下位への一方向のみ。`features/`（ロジック）はUIに依存しない。

例外は、`components/` から `app/` の Server Action（`app/**/actions.ts`）への import だけ（決まりは [`CLAUDE.md`](./CLAUDE.md#アーキテクチャ)）。Server Action はページと同じディレクトリに置くので `app/` にあり、Client Component は `"use server"` のファイルから import して呼べる（Next.js の文書も、import して呼ぶ形と、ページから props で渡す形の両方を載せている）。`actions.ts` は画面の部品を使わない薄い処理なので、部品から import しても循環しない。

### API型の利用ルール

API のリクエスト・レスポンスの型は、ローカルで定義せず `@repo/api-schema` から使う。API とフロントの型が食い違ったまま動くバグを防ぐため。`@repo/api-schema` は Zod のスキーマと、そこから作った型を持つので、検証と型の両方に使える。

### 設計原則

| 原則 | 内容 |
|---|---|
| **ルートファイルは薄く** | `app/`にはビジネスロジックを書かず、コンポーネントの組み合わせのみ |
| **features/ = ロジック層** | API通信・型定義・表示のための計算を機能単位で凝集。レンダリングと state は持たない |
| **components/ = UI層** | 見た目と画面の state を担当。`features/` の関数（表示に使う値の計算・api からの取得など）は直接 import してよい |
| **state は画面の部品に置く** | state はコンポーネントの `useState` と、部品から呼ぶフックに置く。画面を離れても残す値（文字の大きさ・効果音のオン・オフなど）は、モジュールに置く store に置く。api のデータの持ち方は「[取ったデータの持ち方](#取ったデータの持ち方)」 |

### コンポーネントの分類基準

| 層 | 配置するもの | 依存ルール |
|---|---|---|
| **ui/** | propsだけで動く汎用パーツ。ビジネスロジックを持たない | 他の層に依存しない |
| **features/** | 特定のドメイン・機能に紐づくコンポーネント。画面の枠（ナビゲーションなど）も 1 つの機能として置く | `ui/`を使ってよい |

**判断基準:** ドメイン知識なしで動く → `ui/` / それ以外 → `features/{domain}/`

### Server Action の配置

- 対応するページと同じディレクトリに `actions.ts` として置く。中身は 検証 → `features/*.api.ts` に委譲 → revalidate/redirect のみの薄いグルーに保つ。
- 複数ページで完全に同一の action だけは `features/{feature}/{feature}.actions.ts` に置いて import する。
- **グローバルな共通 actions ディレクトリ（`src/actions/` / `app/actions/`）は作らない。** 再利用したいロジックは `features/*.api.ts` にあり、action は revalidate/redirect が route 固有の薄いグルーなので、共通化しても feature の凝集を横断で割るだけでメリットが無い。

### hooks の配置

- **フックは、使う機能の部品と同じ `components/features/{feature}/` に `use-*.ts` で置く。** 画面の state を持つもの（答えの記録と送信の状態など）、Route Handler を呼ぶもの（押した単語を辞書で引くなど）、キー操作やスワイプを受けるものなど。機能の知識を持つフックは、ほかの機能の画面からも使うときも、その機能に置く。
- **機能の知識を持たず、いくつもの機能で使うフックだけは `libs/` に置く。** フォーカスを戻す・画面を見ていた秒数を数える・端末の設定（動きを減らす・効果音）を読むなど。
- **`features/` にはフックを置かない。** フックの中の計算（答えの記録から次に出す問題を決める・指を離したときの動きからカードの答えを決めるなど）は `features/` の純関数に分け、フックには state と副作用だけを残す。純関数は描画せずにテストできるため（テストの決まりは [`CLAUDE.md`](./CLAUDE.md#テスト)）。
- **離れた部品で同じ値を使うときは、値を使う範囲だけを包む Context と、値を読むフックを、部品と同じ場所に置く。**
- フックの state に api のデータを入れるときは「[取ったデータの持ち方](#取ったデータの持ち方)」に従う。

## データフェッチ戦略

Next.js で api のデータを取得・更新する手段は次の 4 つ。

1. `Server Component`
2. `Server Action`
3. `Route Handler`
4. Client Component からの `fetch`（呼ぶ先は自分の Route Handler）

### 前提
外部のサービスは API サーバー（apps/api）が呼ぶので、web の Route Handler は次の 3 つのときだけ使う。

1. 認証の cookie を書いて redirect する（OAuth の callback・開発用のログイン・セッション切れ）
2. 自分の Client Component から fetch する private なエンドポイント（画面を開いた後の取得と、分析イベントの送信）
3. ファイルのアップロードと、外部に公開する API（webhook など）。web には今どちらも無い

### 4つの手段は2ペアで捉える

| | デフォルト | 例外（逃げ道） |
|---|---|---|
| **読み取り (read)** | Server Component（`apiClient.get()`） | Client Component からの fetch ＋ Route Handler |
| **書き込み (write)** | Server Action（`"use server"`） | Route Handler（file upload / webhook / OAuth / cookie+redirect / ページを離れても届ける `sendBeacon`） |

- **Client Component からの fetch と Route Handler がペアな理由**
  - ブラウザは httpOnly cookie の JWT を JS から読めず、Express APIを認証付きで直接叩けないから、同一オリジンの Route Handler にサーバー側で Bearer 付与を代行させる必要があるから
- **Route Handler がセッション切れでもログイン画面へ移さず、api の status を返す理由**
  - Route Handler はブラウザの `fetch` から呼ばれ、redirect しても `fetch` がログイン画面の HTML を受け取るだけで画面は移らないため。api の status を返し、呼び出し元の Client Component に失敗として扱わせる

### 読み取りの分岐点

> 判断基準：**いまの状態を URL で共有したら、相手も同じ画面を見るべきか？**

- **Yes** → その状態は URL に属する → **Server Component**（`searchParams` を読んで再取得）
- **No** → 一時的な入力補助・ライブ更新 → **Client Component からの fetch ＋ Route Handler**

同じ「検索」でも、**結果がページ本体の一覧なら Server Component**、**入力中のサジェスト候補なら Client Component からの fetch** と分かれる。URL 共有テストがこれを一発で切り分ける。

（補足: 検索ボックスで履歴を汚したくないだけなら `router.replace()` を使えばよく、それだけでは Route Handler の理由にならない。）

### 判断フロー

```mermaid
flowchart TD
    Q1{"書き込み or 読み取り？"}
    Q1 -->|書き込み| Qw{"通常のフォーム / ボタン操作？"}
    Q1 -->|読み取り| Qr{"URL で復元できる画面状態？"}

    Qw -->|はい| SA["Server Action<br/>（デフォルト）"]
    Qw -->|"特殊 I/O<br/>file upload・webhook<br/>OAuth・cookie+redirect<br/>ページを離れても届ける sendBeacon"| RH["Route Handler"]

    Qr -->|"はい<br/>初期表示・検索・フィルタ<br/>タブ・ページ・ソート"| SC["Server Component<br/>（searchParams・デフォルト）"]
    Qr -->|"いいえ<br/>URL に出さない動的取得"| CF["Client Component からの fetch<br/>＋ Route Handler"]
```

### 使い分け早見表

| 機能 | 判定 | 手段 |
|---|---|---|
| 一覧の初期表示 | URL 共有すべき | Server Component |
| `?status=paid` フィルタ | URL 共有すべき | Server Component |
| `?page=2` ページネーション | URL 共有すべき | Server Component |
| 検索ボックス（結果が一覧本体） | URL 共有すべき | Server Component（`router.replace` でデバウンス） |
| `?tab=profile`（タブごとに別データ） | URL 共有すべき | Server Component |
| タブ（取得済みデータの表示切替だけ） | fetch 不要 | Client Component の state のみ |
| 検索のサジェスト候補ドロップダウン | 共有しない | Client Component からの fetch ＋ Route Handler |
| 通知バッジの未読数ポーリング | 共有しない | Client Component からの fetch ＋ Route Handler |
| 無限スクロールの追加読み込み | 共有しない | Client Component からの fetch ＋ Route Handler |
| いいね / カート追加 / 削除 | 書き込み | Server Action |
| ユーザー登録・プロフィール更新フォーム | 書き込み | Server Action |
| 分析イベントの送信（ページを離れても届ける） | 特殊 I/O | Route Handler（`sendBeacon`） |
| CSV / 画像アップロード | 特殊 I/O | Route Handler |
| Google OAuth コールバック | cookie + redirect | Route Handler |

### 取ったデータの持ち方

- **api のデータは Server Component で取り、props で Client Component に渡す。**
- **画面を開いた後に取り直した結果（Route Handler で取った続き・Server Action の返事）は、1 つの画面の中だけの state（コンポーネントの `useState` と、部品から呼ぶフックの state）に入れる。** 画面を離れると state ごと消え、ほかの画面に古いデータが残らないため。Server Component から受け取ったデータに続きを足すときは、それを state の初期値にする。Route Handler は、押したとき（イベントの中）か state が変わったとき（`useEffect`）に fetch する。
- **モジュールに置く store には api のデータを入れない。**
- **書き込みの後に表示を最新にするときは、Server Action で revalidate するか、Client Component で `router.refresh()` して、Server Component を描き直す。**
