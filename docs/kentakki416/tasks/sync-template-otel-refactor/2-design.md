# 設計 — project-template のリファクタリングと OTel 対応を tech-english に入れる

前提: [1-research.md](1-research.md)

## 設計

- project-template の PR の差分を、同じ順・同じ単位で tech-english に移す。PR 本文の「設計」「採用しなかった案」は元の PR に合わせ、tech-english で変えたところだけを書き足す
- リファクタリング（#165・#168）は、tech-english の api・worker・cron の service・controller・job すべてを対象にし、範囲で PR を分ける
- open の PR（#167・#171・#172・#174・#175）は、project-template でマージされてから取り込む。マージ済みの PR に後から入ったコミットも取り込む
- tech-english だけの違い
  - `engines.node` は `^22.15.0 || >=24.0.0`（OTel の SDK の下限に上げ、jsdom 29・Vitest 4 が外す 23 系は外したまま）
  - ログインの行動イベントは、Google に加えて GitHub のログインでも送る
- マージは relaunch の決まりのとおり、別のエージェントのレビューで指摘が無く、CI が緑で、CodeRabbit の未解決が 0 になったら行う

| 観点 | 内容 |
|---|---|
| 画面 | 対象外（api・worker・cron・packages だけ） |
| API | 挙動は変えない。#170 でログから email・入力値が消える。#164 で行動イベントが 1 つ増える |
| テーブル | 対象外 |
| 処理の流れ | #160・#161 で、endpoint があるときだけ OTel の SDK を起動する |
| 自動リトライ・冪等性・同時実行 | 対象外（ジョブの処理は変えない） |
| 権限 | 対象外 |
| 失敗したとき | OTel の送り先が落ちても、送れなかった分を捨てるだけでアプリは止まらない（#160） |
| 既存データの移行 | 対象外 |
| ログと監視 | OTel のトレース・warn 以上のログ・メトリクスを OTLP で送る。AWS は endpoint が無いので送らない |
| リリースと戻し方 | PR ごとに revert できる。BullMQ 5 と 6 は混ざっても動く（#159） |
| テスト | ローカルは lint だけ、テストは CI |

## PR の分け方

| PR | 作るもの | 元の PR | 前提の PR |
|---|---|---|---|
| 1 | chore: Node 26 | #158 | — |
| 2 | chore(queue): BullMQ 6 | #159 | 1 |
| 3 | feat(otel): SDK を api・worker・cron で起動し、ローカルに ClickStack | #160 | 2 |
| 4 | feat(queue): BullMQ のトレースとジョブのメトリクス | #161 | 3 |
| 5 | refactor(queue): queue の factory | #166 | 4 |
| 6 | docs・refactor(api): 引数の決まりと、auth・admin の auth・health・user を `repo`/`deps` に | #165・#168 | — |
| 7 | refactor(api): admin の controller・service を `repo`/`deps` に | #168 | 6 |
| 8 | refactor(api): 学習の機能（読解・文法・単語・パス・課金など）を `repo`/`deps` に | #168 | 7 |
| 9 | refactor(worker,cron): job と service を `repo`/`deps` に | #168 | 6 |
| 10 | refactor(data-warehouse,storage,logger): 実装の class を export しない | #169 | — |
| 11 | refactor(api): `issueTokens` にまとめ、入力値をログから外す | #170 | 6 |
| 12 | refactor(redis,db): url を必須にし、package で env を読まない | #173 | — |
| 13 | feat(api): ログインの成功を `user_logged_in` で送る | #164 | 6 |
| 14〜 | #174・#175・#171・#172・#167 | 同 | マージ後 |

### 結果（2026-12-30）

元の PR はすべて tech-english にマージした。分け方は上の表から次のように変えた。

| tech-english の PR | 元の PR | 作ったもの |
|---|---|---|
| #432 | #158 | Node 26 |
| #433 | #159 | BullMQ 6 |
| #434 | #168 | worker・cron の job と service を `repo`/`deps` に |
| #435 | #169 | data-warehouse・storage・logger の実装の class を export しない |
| #436 | #165・#168 | 引数の決まりと、auth の `repo`/`deps` |
| #437 | #173 | redis・db の url を必須にし、package で env を読まない |
| #438 | #168 | admin の教材を `repo`/`deps` に |
| #439 | #160 | OTel の SDK と ClickStack |
| #440 | #168 | 学習の機能（admin の user・課金を含む）を `repo`/`deps` に |
| #441 | #161 | BullMQ のトレースとジョブのメトリクス |
| #442 | #167 | Collector のサイドカー（どの環境も無効） |
| #443 | #164 | `user_logged_in`（Google・GitHub の両方） |
| #444 | #170 | `issueTokens` にまとめ、入力値をログから外す |
| #445 | #172 | ログの email・JWT・Bearer・カード番号を伏せる（カード番号は印字の並びのときだけ） |
| #446 | #166 | queue の factory |
| #447 | #171 | resource に `service.version` |
| #448 | #174 | events の factory |
| #449 | #175 | packages の決まりの文書 |
| #450 | — | #445 の時間のテストを CPU の時間の比で確かめる |

残したこと（オーナーの判断待ち）: カード番号の並びの判定と時間のテストを project-template に戻すか、ログの文字列の長さの上限、AWS でトレースを送る前に URL のクエリを消すか、Collector を有効にする前の `terraform plan`。

## 質問

推奨案で進めるよう依頼にあるため、上の推奨で進める。
