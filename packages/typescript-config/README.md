# @repo/typescript-config

モノレポ全体で共通利用する **TypeScript の base 設定 (`tsconfig.json`)** を提供する。**全 apps / packages の `tsconfig.json` は `extends` で本パッケージを参照する**。

## 目次

- [役割](#役割)
- [主な設定（base.json）](#主な設定basejson)
- [使い方（新規 package / app 追加時）](#使い方新規-package--app-追加時)
- [`outDir` は継承先にも書く](#outdir-は継承先にも書く)
- [`tsconfig.json` と `tsconfig.build.json` の使い分け](#tsconfigjson-と-tsconfigbuildjson-の使い分け)

## 役割

- 全 apps / packages で **同じ TS コンパイラ設定** を強制（`strict: true` / `target` / `module` 等）
- `outDir` / `include` / `exclude` も `${configDir}` で base に集約済み（TS 5.5+）。標準的な package は **`extends` と `outDir` だけ**で済む

## 主な設定（base.json）

| key | 値 | 理由 |
| --- | --- | --- |
| `target` | `ES2020` | Node 18+ / モダンブラウザ対応 |
| `module` | `node16` | ESM / CJS interop を Node の解決ルールで処理 |
| `moduleResolution` | `node16` | `module` と揃える |
| `strict` | `true` | 全 app で strict mode 必須 |
| `esModuleInterop` | `true` | CJS パッケージの default import を許可 |
| `skipLibCheck` | `true` | 依存ライブラリの型エラーを無視（ビルド速度向上） |
| `declaration` / `declarationMap` / `sourceMap` | `true` | packages の型配布とデバッグに必須 |
| `forceConsistentCasingInFileNames` | `true` | OS 差異によるファイル名のケース差をエラー化 |
| `resolveJsonModule` | `true` | `import x from "./x.json"` を許可 |
| `outDir` | `${configDir}/dist` | 出力先。`${configDir}` は **継承先（leaf）のディレクトリ**に解決される（TS 5.5+ で利用可） |
| `include` / `exclude` | `${configDir}/src/**/*` 等 | コンパイル対象。同じく leaf 基準で解決 |

> **`rootDir` は base に置かない。** `src` + `test` を include する cron / worker で test が rootDir 外になり壊れるため。`src` のみ include の package では rootDir は自動推論されるので不要（出力は `dist/*.js`）。

## 使い方（新規 package / app 追加時）

標準的な package（`src` のみ・test 無し。`tsconfig.json` で build する）は **extends と `outDir`・`rootDir`**:

```jsonc
// packages/<new-pkg>/tsconfig.json
{
  "extends": "@repo/typescript-config/base.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  }
}
```

`test` も型チェックしたい app（cron / worker 等）は **`include` を上書き**し、`outDir` も書く（`exclude` は base から継承。`rootDir` は `tsconfig.build.json` に書く）:

```jsonc
// apps/<app>/tsconfig.json
{
  "extends": "@repo/typescript-config/base.json",
  "compilerOptions": { "outDir": "./dist", "types": ["node", "vitest/globals"] },
  "include": ["${configDir}/src/**/*", "${configDir}/test/**/*"]
}
```

- Next.js / Expo の app（web / admin / mobile）は framework の preset を使い、base は extends しない。

## `outDir` は継承先にも書く

build に使う tsconfig（`noEmit` でないもの）には、base と同じ `"outDir": "./dist"` も書く。`tsconfig.build.json` を持たずに `tsconfig.json` で build する package は、`"rootDir": "./src"` も書く。

その package に `node_modules` が無い（main を取り込んで package が増えた・移った後に、`pnpm install` より先に build した）と、`tsc` は `@repo/typescript-config/base.json` を見つけられず（`TS6053`）、base の設定を使わずに動く。`node_modules/.bin/tsc` も無いので、PATH にある別の版の `tsc` が動くこともある。

- base の `outDir` が効かないと、`src` の `.ts` の隣に `.js` を書き出す。vitest は `.ts` より `.js` を先に解決するので、残った `.js` をテストが読む
- `rootDir` が無いと、`dist/src/*.js` に書き出す。正しい build は `dist/*.js` に書くので、`dist/src/` が消えずに残る（TypeScript 6.0.3 で確かめた）

継承先に `outDir`・`rootDir` があれば、build は `TS6053` で失敗し、書き出すのは正しい build と同じパスの `dist/*.js` だけになる。ただしその `.js` は base の設定を使っていない壊れた出力で、`.d.ts` は前の build のまま残る。install してから build し直すと、同じパスのファイルが書き直される。

`noEmitOnError` では防げない。`TS6053` は `noEmitOnError` の判定に入らず、ほかに型エラーが無ければ書き出すため（TypeScript 6.0.3 で確かめた）。

## `tsconfig.json` と `tsconfig.build.json` の使い分け

dist を本番に出す server-side app（api / cron / worker）と、test を持つパッケージ（data-warehouse / db / domain / events / grammar-content / passage-extractor / queue / starter-vocabulary）は **2 つの tsconfig を持つ**。役割が違う。

| ファイル | 用途 | include |
| --- | --- | --- |
| `tsconfig.json` | IDE / ESLint / 型チェック（`tsc --noEmit`） | `src` + `test` |
| `tsconfig.build.json` | 本番ビルド（`tsc -p tsconfig.build.json`） | `src` のみ（`test` は exclude） |

```jsonc
// tsconfig.build.json ── tsconfig.json を継承し、ビルド対象を src に絞る
{
  "extends": "./tsconfig.json",
  "compilerOptions": { "rootDir": "./src" },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "test"]
}
```

**なぜ分けるか:**

- `tsconfig.json` は **`test` も include** する → editor / ESLint がテストコードの型（vitest globals 等）を認識でき、型チェックもテスト込みで行える
- `tsconfig.build.json` は **`src` だけに絞る** → 理由は 2 つ:
  - **dist にテストコードを出力しない**（本番成果物を汚さない）
  - **`rootDir: "./src"` で出力構造を固定**。`src` と `test` を両方 include すると rootDir が共通祖先になり、出力が `dist/src/...` / `dist/test/...` とネストする。`src` のみにすれば `dist/*.js`（src 直下構造）に保てる

base のデフォルト include は `src` のみ。**cron / worker と test を持つパッケージの `tsconfig.json` はこれを上書きして `test` を足し**、`tsconfig.build.json` で再び `src` のみに戻している。

> **分割が不要な側**: Next.js / Expo の app（web / admin / mobile）はビルドを framework に委ねるため不要。test を持たないパッケージは `tsconfig.json` が既に `src` のみ対象なので、分割しない。test を足すときは分割する（分割しないと test の型を誰も確かめない）。