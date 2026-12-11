# タスクの一覧

| 起動の名前 | 何をするか | いつ実行されるか |
| --- | --- | --- |
| `cleanup:old-memos` | 一定の日数（既定 90 日）より前のメモを消す | 毎日 4:00（dev・min・prd） |
| `generate:questions` | 生成待ち（`collected`）の本文候補から、Claude API で設問・和訳・用語集を作り、下書きにする。`--passage-id=N` で 1 件だけ作れる | スケジュールなし（手で実行） |
| `generate:audio` | 公開中の問題の読み上げの音声（mp3 と単語の時刻）を Amazon Polly で作る | スケジュールなし（手で実行） |
| `generate:word-audio` | 単語帳に出うる見出し語の発音の mp3 を Amazon Polly で作る | スケジュールなし（手で実行） |
