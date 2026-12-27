# タスクの一覧

| 起動の名前 | 何をするか | いつ実行されるか |
| --- | --- | --- |
| `export:passages` | 公開中の読解の問題を、ソース・取得文書・タグ・設問・用語集ごと JSON に書き出す（`--out=<path>`。`--passage-ids=1,2` で絞れる）。個人の学習用のライセンスの問題は書き出さない | スケジュールなし（ローカルで確かめた問題を本番に移すとき、移す元の DB に向けて手で実行） |
| `generate:questions` | 生成待ち（`collected`）の本文候補から、Claude API で設問・和訳・用語集を作り、下書きにする。`--passage-id=N` で 1 件だけ作れる | スケジュールなし（手で実行） |
| `generate:audio` | 公開中の問題の読み上げの音声（mp3 と単語の時刻）を Amazon Polly で作る | スケジュールなし（手で実行） |
| `generate:word-audio` | 単語帳に出うる見出し語の発音の mp3 を Amazon Polly で作る | スケジュールなし（手で実行） |
| `import:passages` | `export:passages` の JSON を読み、移す先に無いソースと問題を足し、問題は `content_hash` カラムで探して中身が違えば置き換えて公開中にする（移す先にあるソース・挑戦のある問題・移す先で公開をやめた問題は書かない）。`--apply` が無ければ計画を出すだけで書かない。計画には正解の選択肢が長さで目立つ設問を警告として出す（止めない）。何度流しても同じ | スケジュールなし（移す先の DB に向けて手で実行。取り込みの後に `generate:audio`） |
| `import:starter-vocabulary` | 単語帳の最初の束（`@repo/starter-vocabulary` の教材）を `starter_vocabulary_entries` テーブルにそろえる。本番では下書きの分野を取り込まない | スケジュールなし（教材を変えたら、デプロイの後に手で実行） |
