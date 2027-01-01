# M9-R2 読解のソースを手薄な分野に足した記録

手薄な分野（データベース・Git と CI・監視・ほかのバックエンドの言語）に、GitHub のソースを 4 つ足して収集した（2027-01-01）。作業したのは自分の DB（`tech-english_dev_e102`。オーナーの `tech-english_dev` の写し）だけで、オーナーの DB には何も書いていない。api（8980）・worker・admin（3900）を main（`8e5ae22e`）の作業ツリーから起動し、api と worker は Redis の 9 番の DB につないだ。コードは変えていない。

## 結果

| ID（e102） | ソース | 分野 | 収集（今すぐ収集の回数） | 文書 | 本文候補 | うち 300 語未満 | Jekyll の記法の残りが無いもの（うち 300 語未満） |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 88 | DuckDB 公式ドキュメント | データベース | 3 回（100/62・100/101・41/20） | 241 | 183 | 141 | 49（35） |
| 89 | Prometheus 公式ドキュメント | 監視 | 1 回（62/117） | 62 | 117 | 78 | 117（78） |
| 90 | Node.js 公式ドキュメント | ほかのバックエンドの言語 | 1 回（90/95） | 90 | 95 | 69 | 95（69） |
| 91 | Travis CI 公式ドキュメント | Git と CI | 2 回（100/135・48/70） | 148 | 205 | 169 | 92（73） |
| 計 | | | | 541 | 600 | 457 | 353（255） |

- 収集の回数の括弧は、回ごとの「取得した文書の数 / 作った本文候補の数」（`source_collection_runs` テーブル）。worker は 1 回に文書を 100 件まで取るので、`limit_reached` の間は今すぐ収集を押し直し、4 つとも最後は `completed`
- 本文候補は `passages` テーブルの `status` カラムが `collected` のもの。語数は `word_count` カラムで、どれも 200〜600 語
- 抽出の版は 4 つとも `2026-12-27.2`、取得したコミットは DuckDB `7fd40a37`・Prometheus `2397028e`・Node.js `2735b14f`・Travis CI `5e891db7`
- **DuckDB と Travis CI は、Jekyll の記法が本文に残る**（下の「Jekyll の記法の残り」）。M9-R3 で選ぶときは、右端の列の本文候補から選ぶ。Prometheus（1 件は Grafana の凡例の書式 `{{method}}` を説明する文で、残りではない）と Node.js は残りが無い

## ライセンスの確かめ

4 つとも `sources` テーブルの `license_spdx` カラムの許可リストにある。LICENSE のファイルと README のライセンスの節を読み、ドキュメントの文章に掛かっていることを確かめた。admin の「読み込む」も同じライセンスを検出し、対象のディレクトリとその親に、トップと違うライセンスのファイルは無かった。

| ソース | SPDX | LICENSE | 読んで確かめたこと |
| --- | --- | --- | --- |
| DuckDB | MIT | https://github.com/duckdb/duckdb-web/blob/main/LICENSE | ドキュメントのサイトのリポジトリ（duckdb-web）の LICENSE が MIT（Stichting DuckDB Foundation）で、「this software and associated documentation files」に掛かる。README に文章だけの別のライセンスの記載は無い |
| Prometheus | Apache-2.0 | https://github.com/prometheus/docs/blob/main/LICENSE | LICENSE が Apache-2.0。NOTICE（https://github.com/prometheus/docs/blob/main/NOTICE）が「Prometheus documentation: content and static site generator」と文章を含めて書き、README の「License」も Apache License 2.0 |
| Node.js | MIT | https://github.com/nodejs/learn/blob/main/LICENSE | Node.js の学習ガイドだけのリポジトリ（nodejs/learn）の LICENSE が MIT（Node.js contributors）。README の「License」も「This repository is licensed under the MIT License」 |
| Travis CI | MIT | https://github.com/travis-ci/docs-travis-ci-com/blob/master/LICENSE | ドキュメントのリポジトリの LICENSE が MIT（Travis CI）。README の「License」も MIT。`slate/LICENSE` は API の文書の生成の道具のもので、対象の `user/` の外 |

### 選ばなかった候補

| 候補 | 理由 |
| --- | --- |
| GitHub Docs（github/docs） | api の `UNSUPPORTED_DOCUMENT_REPOSITORIES` にあり登録できない（製品名などが変数で書かれ、消すと文が欠ける） |
| Django（django/django の docs） | 文書が reStructuredText（`.txt`）で、収集は `.md`・`.mdx` だけを読む |
| OpenTelemetry（open-telemetry/opentelemetry.io。CC-BY-4.0） | 監視は Prometheus で埋めたので、4 つまでの枠に入れなかった。後で足すなら候補 |
| Prisma Data Guide（prisma/dataguide） | GitHub の検出は Apache-2.0 だが、README が文章（`content/`）を CC BY-NC-SA 4.0 と書いている（許可リストに無い） |
| Buildkite（buildkite/docs。MIT） | `.md` の中に ERB（`<%= image … %>`）があり、本文に残る |
| Node.js の API リファレンス（nodejs/node の `doc/api`） | 関数の仕様の一覧が中心で、読み物の学習ガイド（nodejs/learn）の方が読解に向く |
| redis/docs・pingcap/docs（TiDB）・mongodb/docs | GitHub がライセンスを判定できない・ライセンスのファイルが無い |

## admin で入れた設定の値（オーナーの DB で同じ登録をやり直す手順）

オーナーの admin（api 8080・worker はオーナーのもの）で、次の順に行う。

1. **タグの画面で技術のタグを 4 つ足す**（「タグを追加」。分野のタグ `backend`・`infra` は M9-R0 で作ってある）

   | 名前 | 色 | 理由 |
   | --- | --- | --- |
   | `duckdb` | amber | DuckDB の黄色。同じソースの分野のタグ（`backend` = emerald）と別の色 |
   | `nodejs` | lime | Node.js の緑。`backend`（emerald）と見分けるため emerald にしない |
   | `prometheus` | orange | Prometheus の色。`infra`（amber）と別の色 |
   | `travis-ci` | rose | Travis CI の赤。`infra`（amber）と別の色 |

   色は 10 色とも使っているので、既存のタグと重なる（M9-R0 と同じく、色は admin の中の見分けにだけ効く）
2. **ソース → GitHub → 登録で、4 つを登録する**。表示名と URL を入れて「読み込む」を押し、ライセンスが下の表のとおりかを見てから「詳細」を開き、技術タグを 2 つ選び、対象パスを書き換え、除外パスは読み込みで入った 13 行の後ろに足して「登録する」。収集は有効のまま

   | 表示名 | URL | 技術タグ | 対象パス（書き換える） | 除外パスに足す行 | ライセンス（自動） |
   | --- | --- | --- | --- | --- | --- |
   | DuckDB 公式ドキュメント | `https://github.com/duckdb/duckdb-web/tree/main/docs/1.5` | `backend`・`duckdb` | `docs/1.5/guides/**`<br>`docs/1.5/sql/**`<br>`docs/1.5/operations_manual/**`<br>`docs/1.5/internals/**`<br>`docs/1.5/connect/**`<br>`docs/1.5/configuration/**` | なし | MIT |
   | Prometheus 公式ドキュメント | `https://github.com/prometheus/docs/tree/main/docs` | `infra`・`prometheus` | 書き換えない（`docs/**`） | `docs/specs/**` | Apache-2.0 |
   | Node.js 公式ドキュメント | `https://github.com/nodejs/learn/tree/main/pages` | `backend`・`nodejs` | 書き換えない（`pages/**`） | なし | MIT |
   | Travis CI 公式ドキュメント | `https://github.com/travis-ci/docs-travis-ci-com/tree/master/user` | `infra`・`travis-ci` | 書き換えない（`user/**`） | `user/deployment/**`<br>`user/deployment-v2/**`<br>`user/enterprise/**`<br>`user/build-environment-updates/**`<br>`user/reference/**` | MIT |

   - DuckDB は版ごとのディレクトリ（`docs/1.5` が今の安定版、`docs/2.0` がプレビュー）。クライアントの API（`clients`）・拡張（`core_extensions`・`extensions`）・開発者向け（`dev`）・取り込みの形式（`data`）は、コードと表が多いので対象にしない。安定版が上がったら対象パスの版を直す
   - Prometheus の `docs/specs` は OpenMetrics・Remote Write の仕様書（MUST・SHOULD の規定の文）で、読み物に向かないので除く
   - Travis CI の除くディレクトリは、配備先ごとの設定（`deployment`・`deployment-v2`）・Enterprise の運用・環境の更新の告知（日付ごとの変更の記録）・OS のイメージのパッケージの一覧
3. **ソースの編集の画面で「今すぐ収集」を押し、収集の記録が completed になるまで押し直す**。e102 では DuckDB が 3 回、Travis CI が 2 回、Prometheus と Node.js が 1 回だった（上流が進んでいれば件数は少し変わる）
4. 確かめ：`passages` テーブルで、4 つのソースの `collected` の数が上の表の近くになること

## Jekyll の記法の残り（follow-up の提案）

DuckDB と Travis CI の文書は Jekyll で書かれていて、今の passage-extractor が扱わない記法が本文のブロックに残る。探した正規表現（コード以外のブロックの文字）は `\{%|%\}|\{\{|\}\}|\{:|\]\(`。

| 形 | 当たる本文候補 | 例 |
| --- | --- | --- |
| リンク先が Liquid のタグ（`[text]({% link docs/1.5/... %})`）。URL に空白があり Markdown のリンクにならず、`[text](…)` がそのまま文に残る | DuckDB 133 / 183 | 3490「increasing DuckDB's [`threads` setting]({% link docs/1.5/configuration/... %})」 |
| Kramdown の属性の行（`{: data-file=".travis.yml"}`・`{:.app}`）と、項目の末尾の `{: .toc-list}` | Travis CI 107 / 205 | 3994 の段落「{: data-file=".travis.yml"}」 |
| 取り込みの変数だけの段落（`{{ site.data.snippets.auto_cancellation }}`）。中身が入らず穴になる | Travis CI 24 / 205 | 4038 |
| DuckDB の注意書き（`> Tip`・`> Warning`）の頭の語が、引用の文の頭に残る（「Tip For a detailed explanation …」） | DuckDB（数えていない） | 3513 |

推奨：M9-R1a と同じ形の follow-up を 1 つ起こし、passage-extractor で (1) リンク先が `{% link … %}`・`{% post_url … %}` のリンクを、リンクの文字だけにする (2) Kramdown の属性の行と、行の末尾の `{: … }` を消す (3) `{{ site.… }}` だけの段落は、値が分からないので落とす（M9-R1a の Hugo の空の変数と同じ）、を直して抽出の版を上げ、オーナーの DB で DuckDB と Travis CI を今すぐ収集で切り分け直す。直すまでは、M9-R3 は上の正規表現に当たらない本文候補（DuckDB 49・Travis CI 92）から選ぶ。
