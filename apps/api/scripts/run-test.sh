#!/bin/sh
# テスト用の DB に migration を流してから vitest を流す。引数は vitest run に渡す
set -eu

# DB 名は vitest（test/vitest.setup.ts）と同じ関数で決め、テスト用でない名前なら migration の前に止める。
# export と同じ行に書くと、tsx が失敗しても export の終了コード（0）で進んでしまうので、行を分ける
DB_NAME=$(tsx scripts/print-test-db-name.ts)
export DB_NAME

pnpm --filter @repo/db db:migrate
exec vitest run "$@"
