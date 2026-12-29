# 調査 — project-template のリファクタリングと OTel 対応を tech-english に入れる

- 確かめたリビジョン: tech-english `origin/main`（`30b6db3e`、2026-12-30）、project-template `origin/main`（`c9f41ece`、2026-12-30）

## 要件

1. project-template の #157（tech-english にそろえた PR）より後の、リファクタリングと OTel の PR を tech-english に入れる
2. リファクタリングは、project-template が直したファイルだけでなく、tech-english の既存のコードすべてを同じ決まりにそろえる
3. project-template で実装中の PR を定期的に見て、マージされたものを取り込む
4. ローカルでは lint だけを流し、テストは CI に任せる
5. レビューは別のスレッドに任せ、メインスレッドは次の PR に進む
6. 迷ったら推奨案で進め、止まらない
7. tech-english の open の PR（M10 の web）は触らない

<details><summary>元の文</summary>

project-templateの変更をtech-englishにも反映して欲しいです。具体的にはproject-templateの変更PRを見て欲しいですが、リファクタリングとotelの対応です。また、tech-englishの方がコード量がはるかに多いので、リファクタリングに関しては、範囲が広いので自分で調査して、既存のコード全て対応してください。まだ別のセッションでリファクタリングとotelの軽装は実装中なので、定期的にwatchして最新のPR状態を取り込んで欲しいです。ローカルではlintだけでよくて、テストはCIに任せてください。またレビューは別のスレッドに任せれば良いので、その間にメインスレッドで次のタスクに着手してください。迷ったら全て推奨案で良いので作業が止まらないようにお願いします。今のopen中のPRは一旦stayでOKです。

</details>

## 今の実装

### 範囲

| project-template の PR | 状態（12/30） | tech-english |
|---|---|---|
| #158 Node 26 | マージ済み | Node 20（cron だけ 22）。`engines` は `^20.19.4 \|\| ^22.13.0 \|\| >=24.0.0` |
| #159 BullMQ 6 | マージ済み | `bullmq ^5.69.1` |
| #160 OTel の SDK（`@repo/otel`・ClickStack） | マージ済み | 無い |
| #161 BullMQ のトレースとジョブのメトリクス | マージ済み | 無い |
| #164 ログインの行動イベント `user_logged_in` | マージ済み | 無い。tech-english は Google と GitHub でログインできる |
| #165 引数は 3〜5 まで・`repo`/`deps` にまとめる決まり | マージ済み | 決まりが無い。controller 88 本のほとんどが repository を並べて受け取る |
| #166 queue の factory | マージ済み | `BullMQJobQueue`・`startBullMQWorker` を app が直接使う |
| #168 api・worker を `repo`/`deps` にそろえる | マージ済み | そろっていない（api の service 約 30・controller 88、worker、cron） |
| #169 data-warehouse・storage・logger の実装を export しない | マージ済み | 実装の class と `LoggerFactory` を export している |
| #170 `issueTokens` にまとめる・入力値をログから外す | マージ済み | 未対応 |
| #173 redis・db の url を必須にし、package で env を読まない | マージ済み | package が env を読む |
| #167 Collector のサイドカー（infra） | open | — |
| #171 `service.version` | open | — |
| #172 logger で値を伏せる | open | — |
| #174 events の factory | open | `QueueEventTracker` などを export |
| #175 packages の factory の決まり（文書） | open | — |

- #157 の後に project-template の main に直接入ったコミット（listen の失敗、`findUserId` を消す、例外の handler のコメント）は、tech-english にすでに入っている
- packages の構成（queue・events・logger・redis・db）は、project-template の #158 の前と同じ
- open の PR はすべて web（M10）で、今回の変更（api・worker・cron・packages）と重ならない

### 未確認のこと

- project-template の open の PR が、マージまでにどう変わるか（watch して取り込む）

## 質問

なし（推奨案で進めるよう依頼にある）
