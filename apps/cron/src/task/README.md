# タスクの一覧

cron のタスクの一覧。何をするかと、いつ実行されるかだけを書く。作業の決まりと各タスクの細かい動きは [`apps/cron/CLAUDE.md`](../../CLAUDE.md) にある。

タスクを足す・スケジュールを変える・消すときは、同じ PR でこの表も直す。

## タスク

ローカルでは `pnpm --filter cron <起動の名前>` で 1 回だけ動かせる。

| 起動の名前 | 何をするか | いつ実行されるか |
| --- | --- | --- |
| `cleanup:old-memos` | 一定の日数（既定 90 日）より前のメモを消す | 毎日 4:00（dev・min・prd） |
| `generate:questions` | 生成待ち（`collected`）の本文候補から、Claude API で設問・和訳・用語集を作り、下書きにする。`--passage-id=N` で 1 件だけ作れる | スケジュールなし（手で実行） |
| `generate:audio` | 公開中の問題の読み上げの音声（mp3 と単語の時刻）を Amazon Polly で作る | スケジュールなし（手で実行） |
| `generate:word-audio` | 単語帳に出うる見出し語の発音の mp3 を Amazon Polly で作る | スケジュールなし（手で実行） |

## スケジュール

AWS では、EventBridge Scheduler が cron の ECS のタスクを起動する。スケジュールは環境ごとに 1 つで、起動するのはイメージの既定のコマンド（`cleanup:old-memos`）だけ。

| 環境 | 式 | タイムゾーン | 日本時間で |
| --- | --- | --- | --- |
| dev | `cron(0 4 * * ? *)` | `Asia/Tokyo` | 毎日 4:00 |
| min | `cron(0 4 * * ? *)` | `Asia/Tokyo` | 毎日 4:00 |
| prd | `cron(0 4 * * ? *)` | `Asia/Tokyo` | 毎日 4:00 |

値は Terraform の変数の既定値。

`generate:audio` と `generate:word-audio` は本番で 1 時間ごとに動かす想定だが、Terraform にはまだスケジュールが無い。
