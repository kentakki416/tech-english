# packages

`packages/` は、外部サービスにつなぐ部品と、業務に依らない道具の置き場所です。何を置いてよいか・factory の形などの決まりは、ルートの [`CLAUDE.md`](../CLAUDE.md) の「packages/ の決まり」にあります。ここには、その決まりにした理由と、決まりに揃えないものの理由を書きます。package の一覧はルートの [`README.md`](../README.md) にあります。

## 設計思想

### factory で作らせる

「packages/ の決まり」の 6 で、外部サービスにつなぐものを factory で作らせ、実装の class を export しないのは、次の理由からです。

- **app は interface と config の型だけを知り、実装の class の名前と constructor の引数を知らずに済む。** 実装の class の名前や constructor の引数を変えても app は変わらず、app が実装にだけあるメソッドを使ってしまうこともありません。実装を替えるときに app で変えるのは、factory に渡す config（`type` と、その `type` に要る値）だけです
- **config を `type` で分けた union にすると、`type` ごとに要る値だけを要求できる。** 何もしない実装（`none`）を選んだ環境で、接続先を求めずに済みます。実装が 1 つでも union にしておくのは、実装を足すときに config の形と app の呼び方を変えずに済ませるためです
- **package は env を読まず、値を引数で受け取る。** env の検証が app とコマンドの入口の 1 か所に集まり、どの env が要るかは入口を読めば分かります。テストでは、env を書き換えずに値を渡すだけで接続先を替えられます

採らなかった案:

- **app が実装の class を選んで作る。** app が実装の class の名前と constructor の引数を知るので、それらを変えると app も直すことになり、app が実装にだけあるメソッドを使っても気づけません
- **package が env を読む。** どの env を読むかが package の中に散り、app の検証を通らない値でも繋がりえます。テストで接続先を替えるのに、env を書き換える必要があります
- **env を読まない・実装を export しない、を lint で止める。** package を足すたびに、その package の lint の設定も足すことになります

### 型と定数を `types/`・`const/` に置く

「packages/ の決まり」の 7 で、型と定数の置き場所を決めているのは、次の理由からです。

- **型と定数を探す場所が、どの package でも `domain/core` と同じになる。** `src/` の直下には factory と実装だけが並び、型だけ・定数だけのファイルが増えていきません
- **factory の config は `types/` に置かない。** config は factory の入力で、実装の config を含みます。`types/` に置くと、`types/` が実装を import し、実装を変えたときに `types/` も変わります
- **`types/`・`const/` に置くものに当たらない型・定数（1 つのファイルでしか使わず、package の外に export しないもの）は、そのファイルに書く。** 分けると、読むときに 2 つのファイルを行き来することになります

採らなかった案:

- **export する型をすべて `types/` に置く（config も）。** 上の理由で、`types/` が実装に依存します
- **package ごとに `types/` を 1 ファイルにする。** ファイルの数は最も少なくなりますが、`domain/core`・queue と形が違います

## 例外

決まりに揃えない package と、揃えないところは、ルートの [`CLAUDE.md`](../CLAUDE.md) の「packages/ の決まり」の 6 にあります。

| package | 理由 |
| --- | --- |
| otel | client を作るものではなく、プロセスに 1 つの SDK を起動するもの。OTel の SDK は `OTEL_*` の env で設定する決まりで、SDK 自身もその env を読むので、package も同じ env を直接読む |
| redis・db | ライブラリの client をそのまま使い、差し替える前提の interface が無い。DB を替えるときは、app の repository の実装を足す。app がライブラリの client をそのまま使うので、その型も export する。db がクエリの演算子も export する理由は [Drizzle の文書](../docs/tech-stack/drizzle.md)の「接続」 |
| logger | app のどのファイルからも、ほかの package の実装からも import して使うので、app の起動の処理で作って配れない。起動の処理より前に使われることもある |
| errors・eslint-config・typescript-config | 作るものが無い |
| package のコマンド（db・data-warehouse の migrate など） | app と同じく入口なので、入口で env を検証する。drizzle-kit・clickhouse-migrations の CLI などの子プロセスは設定を env から読むので、設定にはコマンドの `env.ts` で検証した値を渡し、ほかは親の env を引き継ぐ |
