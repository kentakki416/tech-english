# apps/mobile

Expo + React Native のアプリ（expo-router のファイルベースのルーティング）。画面だけを持ち、業務の処理は api を直接呼んで任せる。起動のしかた・環境変数・作業するときの決まりは [`CLAUDE.md`](./CLAUDE.md)。

## 目次

- [アーキテクチャ](#アーキテクチャ)
  - [ディレクトリ構成](#ディレクトリ構成)
  - [依存の方向](#依存の方向)
  - [API型の利用ルール](#api型の利用ルール)
  - [設計原則](#設計原則)
  - [コンポーネントの分類基準](#コンポーネントの分類基準)
- [EAS によるビルド・公開](#eas-によるビルド公開)
  - [セットアップ](#セットアップ)
  - [ビルドプロファイル](#ビルドプロファイル)
  - [ビルド](#ビルド)
  - [ストアへの提出](#ストアへの提出)
  - [OTA アップデート (EAS Update)](#ota-アップデート-eas-update)

## アーキテクチャ

### ディレクトリ構成

```
src/
  app/                        # ルーティング + ページ構成（薄く保つ）
  components/
    ui/                       # 汎用UIコンポーネント（Button, Input等）
    layout/                   # レイアウト系（Header, Sidebar等）
    features/                 # 機能固有のUIコンポーネント
      {feature}/              #   例: memo/MemoForm.tsx, memo/MemoListItem.tsx
  features/                   # ロジックのみ（レンダリングなし）
    {feature}/
      {feature}.api.ts        #   API通信
      {feature}.entity.ts     #   型・エンティティ
      {feature}.store.ts      #   状態管理（zustand）
  hooks/                      # 共有カスタムフック
  constants/                  # 定数
```

### 依存の方向

```
app/ → components/ → features/(ロジック)
                   → hooks/
                   → constants/
```

上位から下位への一方向のみ。`features/`（ロジック）はUIに依存しない。

### API型の利用ルール

API のリクエスト・レスポンスの型は、ローカルで定義せず `@repo/api-schema` から使う。API とアプリの型が食い違ったまま動くバグを防ぐため。`@repo/api-schema` は Zod のスキーマと、そこから作った型を持つので、検証と型の両方に使える。

### 設計原則

| 原則 | 内容 |
|---|---|
| **ルートファイルは薄く** | `app/`にはビジネスロジックを書かず、コンポーネントの組み合わせのみ |
| **features/ = ロジック層** | API通信・状態管理・型定義を機能単位で凝集。レンダリングは持たない |
| **components/ = UI層** | 見た目を担当。`features/`のロジックはprops経由で受け取る |
| **状態管理はfeatures内** | zustandのstoreは各featureに配置。グローバルなContextには出さない |

### コンポーネントの分類基準

| 層 | 配置するもの | 依存ルール |
|---|---|---|
| **ui/** | propsだけで動く汎用パーツ。ビジネスロジックを持たない | 他の層に依存しない |
| **features/** | 特定のドメイン・機能に紐づくコンポーネント | `ui/`と`layout/`を使ってよい |
| **layout/** | 画面の構造やナビゲーションを決めるコンポーネント | `ui/`を使ってよい |

**判断基準:** ドメイン知識なしで動く → `ui/` / レイアウト系 → `layout/` / それ以外 → `features/{domain}/`

## EAS によるビルド・公開

[EAS (Expo Application Services)](https://docs.expo.dev/eas/) を使ってアプリをビルド・公開できます。

### セットアップ

```bash
# EAS CLI をグローバルにインストール
npm install -g eas-cli

# Expo アカウントにログイン
eas login

# プロジェクトを Expo に紐付け（初回のみ）
eas init
```

### ビルドプロファイル

`eas.json` に3つのプロファイルが定義されています。

| プロファイル | 用途 | 配布方法 |
|---|---|---|
| `development` | 開発ビルド（dev client） | 内部配布 |
| `preview` | テスト・レビュー用ビルド | 内部配布 |
| `production` | ストア公開用ビルド | ストア |

### ビルド

```bash
# 開発ビルド（iOS + Android）
pnpm eas:build:dev

# プレビュービルド（iOS + Android）
pnpm eas:build:preview

# 本番ビルド（iOS + Android）
pnpm eas:build:prod

# プラットフォーム別ビルド
pnpm eas:build:ios
pnpm eas:build:android
```

### ストアへの提出

```bash
# iOS（App Store Connect）
pnpm eas:submit:ios

# Android（Google Play Console）
pnpm eas:submit:android
```

提出前に `eas.json` の `submit.production` セクションを設定してください。

- **iOS**: `appleId`, `ascAppId`, `appleTeamId` を設定
- **Android**: `serviceAccountKeyPath` に Google Play サービスアカウントキーのパスを設定

### OTA アップデート (EAS Update)

JavaScript バンドルのみの変更であれば、ストアを経由せずにアップデートを配信できます。

```bash
pnpm eas:update
```
