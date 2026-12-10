# domain/feature/passage-extractor（`@repo/passage-extractor`）

Markdown / MDX / HTML の文書から本文を取り出し、問題の題材の候補（本文候補）に切り分ける package。収集の対象にするパス・URL の判定も持つ。worker の収集（GitHub の Markdown）と、api の URL からの取り込み（サイトの HTML）が同じ規則で使う。

## 目次

- [設計思想](#設計思想)
- [使い方](#使い方)
- [切り分けの流れ](#切り分けの流れ)
- [Node のバージョン](#node-のバージョン)
- [テスト](#テスト)

## 設計思想

- **文字列を受け取って切り分けるだけにする。** 外部サービスは呼ばず、env も DB も知らない。サイトの取得は api の client が、GitHub からの取得は worker が持つ。取得の仕方が違っても、切り分けの規則は 1 か所で同じにするため
- **業務の規則だが依存を持つので `domain/feature` に置く。** 文書を構文木にする処理がパーサー（unified・jsdom）と Node の API に依存するので、`domain/core` には置けない。本文候補の条件（英単語の数・コードの割合・文章であること）は、変えたら抽出の版を上げて切り分け直すので、切り分けと同じ package に置く
- **抽出の版を持つ。** ブロック・切り分け・本文候補の条件を変えたら、抽出の版（`EXTRACTION_VERSION`）を上げる。版が変わると、取得済みの文書を次の収集で切り分け直す。規則を直しても、古い規則で切った本文候補が残らないようにするため

## 使い方

- 文書の切り分けは `extractDocument`、サイトのページ（HTML）は `extractWebPage`。本文候補（条件を満たした塊）と、試し実行の表示用の全部の塊を返す
- 収集の対象かどうかは `isTargetPath`（対象パス・除外パスの glob）・`isPassageTargetUrl`（ページの URL）、ページの URL の正規化は `normalizePageUrl`
- 壊れた MDX と不正な CSS セレクタは throw する。呼び出し側は、文書 1 件の失敗として扱う

## 切り分けの流れ

1. 文書を構文木にする。Markdown・MDX は、サイトのビルドが処理する独自の記法を消してから unified（remark）で構文木にする。HTML は jsdom で DOM にしてから本文を取り出す（本文の CSS セレクタか Readability。スクリプトは実行しない）
2. 本文でないコンポーネント（コードの実行例・図など）を除き、本文の段落・見出し・箇条書きの項目・コード・引用をブロックにする
3. 見出しの単位で塊に分け、長すぎる節は分け、短すぎる塊は結合する
4. 塊ごとに本文候補の条件を確かめ、満たすものを本文候補にする。本文の正規化したテキストのハッシュで、同じ内容を見分ける

## Node のバージョン

この package は CommonJS でビルドするが、unified・remark・rehype は ESM だけで配布されているので、Node の `require(esm)` で読む（`tsconfig.json` を `"module": "nodenext"` にしているのは、TypeScript 5.8 以降は CommonJS から ESM の import を許すため）。そのため、使う側（worker・api）は Node 20.19 以上・22.13 以上が要る。jsdom は Node 20 で動く v29 に固定している。

## テスト

テストの fixture の英文は自作する。実在のドキュメントをコピーしない（ライセンスのため）。
