#!/bin/sh
# テスト用の DB に migration を流してから vitest を流す。引数は vitest run に渡す
set -eu

# 接続先（DB 名・DATABASE_URL・Redis の番号・REDIS_URL）を vitest（test/vitest.setup.ts）と同じ関数で決め、どれかがテスト用でなければ migration の前に止める。
# 出力は DB 名だけ（db のコマンドが DATABASE_URL の DB 名を置き換える DB_NAME に渡す）だが、DATABASE_URL と Redis の接続先もここで確かめているので、
# DB 名だけを決める処理に置き換えない。
# export と同じ行に書くと、tsx が失敗しても export の終了コード（0）で進んでしまうので、行を分ける
DB_NAME=$(tsx scripts/print-test-db-name.ts)
export DB_NAME

pnpm --filter @repo/db db:migrate
exec vitest run "$@"
