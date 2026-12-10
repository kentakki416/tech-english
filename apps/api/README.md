# apps/api

Express.js + TypeScript の API サーバー。web・admin・mobile のすべてが呼ぶ、業務の処理の入口。作業するときの決まり（コマンド・層ごとの規約・テストの書き方）は [`CLAUDE.md`](./CLAUDE.md)、ローカルの環境構築は [`docs/setup/api.md`](../../docs/setup/api.md)。

## 目次

- [設計思想](#設計思想)
  - [層を分ける](#層を分ける)
  - [Service は関数で書く](#service-は関数で書く)
  - [Repository はデータの出し入れだけ](#repository-はデータの出し入れだけ)
  - [業務の判定は domain に置く](#業務の判定は-domain-に置く)
  - [業務エラーは値で返す](#業務エラーは値で返す)
- [テストの方針](#テストの方針)

## 設計思想

### 層を分ける

`Router → Controller → Service → Repository` の順に呼ぶ。Service（手順）が DB・Redis・外部 API の詳細を知らなくて済むよう、Repository と client は interface で受け取り、引数と戻り値には外部のライブラリの型ではなくアプリケーションの型を使う。データの置き場所や外部サービスを差し替えても、Service は変わらない。

### Service は関数で書く

Service はクラスではなく関数で書き、使う Repository・client を引数で受け取る。

- クラスにすると DI とインスタンス化の手間が増える
- Controller はインテグレーションテストで確かめるので、Service をモックする場面が無い
- Service が自分の状態（プライベートなフィールドなど）を持つ場面がほとんど無い

### Repository はデータの出し入れだけ

Repository はデータストアへの読み書きを抽象化するだけにし、トランザクションのまとまりや、キャッシュから DB へのフォールバックは持たせない。

- どのデータを 1 つのトランザクションで書くかは、業務の手順に結びつく
- キャッシュや Queue を使うかは非機能要件の都合で、これも手順の側の判断になる
- 業務の手順は取得・更新の結果で分岐することが多く、その詳細が Repository にあると Service を読んでも何をしているか分からない

逆に、Service には Redis や Postgres といった技術の詳細（トランザクションの開始・`NX` などのオプション）を出さない。DB の行は Repository が domain の型に変えて返す。

### 業務の判定は domain に置く

業務の型と、業務の判定・計算は `@repo/domain` に置き、api・cron・worker で同じものを使う。Service は「取得 → domain の関数で判定・計算 → 保存 → イベントの送出」の手順だけを書く（置き場所の決め方はルートの [`CLAUDE.md`](../../CLAUDE.md)）。

### 業務エラーは値で返す

業務で起こりうるエラー（入力の誤り・重複・見つからない など）は、Service が `Result` の値で返す。DB の障害のような想定外のエラーは throw し、まとめて 500 にする。

- 業務エラーを例外にしないので、呼び出し側は成功と失敗を型で分けて扱え、扱い忘れがコンパイルで分かる
- 業務エラー（4xx）と想定外のエラー（500）が別の経路を通るので、ログの重さ（warn / error）と返すステータスを経路ごとに決められる

`Result` の型と作り方は [`@repo/errors`](../../packages/errors/README.md)、Controller・Service での書き方と try/catch を許すケースは [`CLAUDE.md`](./CLAUDE.md) の「エラーハンドリング」。

## テストの方針

- **Service はユニットテスト**：Repository を `vi.fn()` で作って引数で渡す。DB を使わないので速く、並列に流せ、入出力が変わらない限り落ちない。依存を引数で受け取る作りなので、モジュールのパスに結びつく `vi.mock()` は使わない
- **Controller はインテグレーションテスト**：Postgres と Redis は本物を使い、HTTP から呼んで、返すステータス・ボディと最後の DB の状態を確かめる。認証の middleware やリクエストの検証は、Controller のレスポンスの全パターンを確かめる中で一緒に確かめる
- 自前のインフラ（Postgres・Redis）はモックしない。キー名・型の変換・SQL の誤りはモックでは見つからないため

書き方の決まり（describe の分け方・アサーションの方針・足したテストを壊して確かめる手順）は [`CLAUDE.md`](./CLAUDE.md) の「テスト戦略」。
