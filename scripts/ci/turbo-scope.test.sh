#!/usr/bin/env bash
# turbo-scope.sh のテスト。判定を誤ると必要なタスクが走らないまま緑になるため、
# ローカルで判定を変えたときに実行する。CI では動かしていない。
#
# Usage: scripts/ci/turbo-scope.test.sh
set -uo pipefail

cd "$(cd "$(dirname "$0")/../.." && pwd)"

SCRIPT="scripts/ci/turbo-scope.sh"
PASS=0
FAIL=0
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

pass() { PASS=$((PASS + 1)); echo "  ✓ $1"; }
fail() {
  FAIL=$((FAIL + 1))
  echo "  ✗ $1"
  echo "    期待: $2 / 実際: $3"
}

# 変更ファイル一覧を渡して判定だけを取り出す
scope_of() {
  local files="$1"
  shift
  printf '%s\n' "$files" > "$WORK/changed.txt"
  CI_BASE_SHA="dummy-base" CI_SCOPE_DRY_RUN=1 \
    CI_SCOPE_CHANGED_FILES_FILE="$WORK/changed.txt" bash "$SCRIPT" "$@" 2>&1
}

assert_full_run() {
  local label="$1" files="$2"
  shift 2
  local out
  out="$(scope_of "$files" "$@")"
  case "$out" in
    *"pnpm turbo run $1"*"--filter"*) fail "$label" "全実行" "影響範囲のみ" ;;
    *"pnpm turbo run $1"*) pass "$label" ;;
    *) fail "$label" "全実行" "$out" ;;
  esac
}

assert_scoped_run() {
  local label="$1" files="$2"
  shift 2
  local out
  out="$(scope_of "$files" "$@")"
  case "$out" in
    *"--filter=...[dummy-base]"*) pass "$label" ;;
    *) fail "$label" "影響範囲のみ" "$out" ;;
  esac
}

echo "== 引数 =="
OUT="$(bash "$SCRIPT" 2>&1)"
CODE=$?
if [ "$CODE" -eq 2 ] && [[ "$OUT" == *usage* ]]; then
  pass "タスク名なしなら usage + exit 2"
else
  fail "タスク名なしなら usage + exit 2" "exit 2 + usage" "exit $CODE / $OUT"
fi

echo
echo "== base なし =="
OUT="$(CI_SCOPE_DRY_RUN=1 bash "$SCRIPT" lint 2>&1)"
case "$OUT" in
  *"pnpm turbo run lint"*"--filter"*) fail "base 空なら全実行" "全実行" "影響範囲のみ" ;;
  *"pnpm turbo run lint"*) pass "base 空なら全実行" ;;
  *) fail "base 空なら全実行" "全実行" "$OUT" ;;
esac

echo
echo "== パッケージ内 → 影響範囲のみ =="
assert_scoped_run "packages 配下" "packages/queue/src/types.ts" lint
assert_scoped_run "apps 配下" "apps/api/src/index.ts" lint
assert_scoped_run "パッケージの package.json" "apps/api/package.json" lint
assert_scoped_run "複数パッケージ" "apps/web/src/a.tsx
packages/db/src/b.ts" lint

echo
echo "== パッケージ外 → 全実行 =="
assert_full_run "ワークフロー" ".github/workflows/test.yml" lint
assert_full_run "turbo.json" "turbo.json" lint
assert_full_run "lockfile" "pnpm-lock.yaml" lint
assert_full_run "workspace 定義" "pnpm-workspace.yaml" lint
assert_full_run "判定スクリプト自身" "scripts/ci/turbo-scope.sh" lint
assert_full_run "ルートの package.json" "package.json" lint

echo
echo "== ci/ 以外の scripts → 影響範囲のみ =="
assert_scoped_run "deploy 用スクリプト" "scripts/deploy/seed-secrets.sh" lint
assert_scoped_run "setup 用スクリプト" "scripts/setup/copy-template.sh" lint

echo
echo "== タスク固有のグローバルパス =="
assert_full_run "infra/ は test:ci では全実行" "infra/clickhouse/cdc-tables.json" \
  "test:ci" 'docker-compose\.yaml' 'infra/'
assert_scoped_run "infra/ は lint では影響範囲のみ" "infra/clickhouse/cdc-tables.json" lint
assert_full_run "docker-compose は test:ci では全実行" "docker-compose.yaml" \
  "test:ci" 'docker-compose\.yaml' 'infra/'

echo
echo "== -- から後ろはタスクに渡す =="
OUT="$(scope_of "apps/api/src/index.ts" "test:ci" 'infra/' -- --shard=1/2 --passWithNoTests)"
case "$OUT" in
  *"--filter=...[dummy-base] -- --shard=1/2 --passWithNoTests"*) pass "影響範囲のみでも -- から後ろを渡す" ;;
  *) fail "影響範囲のみでも -- から後ろを渡す" "--filter=...[dummy-base] -- --shard=1/2 --passWithNoTests" "$OUT" ;;
esac
OUT="$(scope_of "infra/clickhouse/cdc-tables.json" "test:ci" 'infra/' -- --shard=2/2)"
case "$OUT" in
  *"--filter"*) fail "-- の前のパスは全実行の判定に使う" "全実行" "$OUT" ;;
  *"pnpm turbo run test:ci -- --shard=2/2"*) pass "-- の前のパスは全実行の判定に使う" ;;
  *) fail "-- の前のパスは全実行の判定に使う" "pnpm turbo run test:ci -- --shard=2/2" "$OUT" ;;
esac
OUT="$(CI_SCOPE_DRY_RUN=1 bash "$SCRIPT" test:ci -- --shard=1/2 2>&1)"
case "$OUT" in
  *"pnpm turbo run test:ci -- --shard=1/2"*) pass "base 空でも -- から後ろを渡す" ;;
  *) fail "base 空でも -- から後ろを渡す" "pnpm turbo run test:ci -- --shard=1/2" "$OUT" ;;
esac

echo
echo "== 大きな差分（SIGPIPE 回帰） =="
{
  echo ".github/workflows/test.yml"
  for i in $(seq 1 20000); do echo "apps/web/src/generated/file-$i.tsx"; done
} > "$WORK/big.txt"
OUT="$(CI_BASE_SHA="dummy-base" CI_SCOPE_DRY_RUN=1 \
  CI_SCOPE_CHANGED_FILES_FILE="$WORK/big.txt" bash "$SCRIPT" lint 2>&1)"
case "$OUT" in
  *"pnpm turbo run lint"*"--filter"*) fail "差分 2 万件でも全実行" "全実行" "影響範囲のみ" ;;
  *"pnpm turbo run lint"*) pass "差分 2 万件でも全実行" ;;
  *) fail "差分 2 万件でも全実行" "全実行" "(判定できず)" ;;
esac

echo
echo "== turbo の filter 意味論 =="
# ...[ref] は「変更 + 依存元」。[ref]... に直すと依存元が走らなくなる。
if [ -n "$(git status --porcelain)" ]; then
  echo "  - skip: 作業ツリーが clean でないため"
else
  describe_worktree_state() {
    echo "$(git symbolic-ref -q --short HEAD || echo detached) $(git rev-parse --short HEAD) 変更 $(git status --porcelain | wc -l | tr -d ' ') 件"
  }
  WORKTREE_STATE_BEFORE="$(describe_worktree_state)"
  TMP_BRANCH="tmp/ci-scope-test-$$"
  FIXTURE_FILE="packages/queue/src/types.ts"
  ORIGINAL_SHA="$(git rev-parse HEAD)"
  ORIGINAL_BRANCH="$(git symbolic-ref -q --short HEAD)"
  restore() {
    # fixture のコミットに失敗すると変更が作業ツリーに残る。流す前は clean なので捨ててよい
    git checkout -q -- "$FIXTURE_FILE"
    if [ -n "$ORIGINAL_BRANCH" ]; then
      git checkout -q "$ORIGINAL_BRANCH"
    else
      git checkout -q --detach "$ORIGINAL_SHA"
    fi && git branch -q -D "$TMP_BRANCH"
  }

  # set -e が無いので、作れないまま進むと fixture を元の branch にコミットしてしまう
  git checkout -q -b "$TMP_BRANCH" || exit 1
  trap 'restore; rm -rf "$WORK"' EXIT
  printf '\n/** ci-scope-test fixture */\n' >> "$FIXTURE_FILE"
  git commit -q -m "test fixture" -- "$FIXTURE_FILE" || exit 1

  SELECTED="$(pnpm turbo run test:ci --filter="...[HEAD~1]" --dry=json 2>/dev/null | node -e '
    let s = "";
    process.stdin.on("data", (c) => (s += c));
    process.stdin.on("end", () => {
      const d = JSON.parse(s);
      const n = [...new Set(d.tasks.filter((t) => t.task === "test:ci").map((t) => t.package))];
      console.log(n.sort().join(","));
    });
  ')"

  restore
  trap 'rm -rf "$WORK"' EXIT

  WORKTREE_STATE_AFTER="$(describe_worktree_state)"
  if git show-ref -q --verify "refs/heads/$TMP_BRANCH"; then
    WORKTREE_STATE_AFTER="${WORKTREE_STATE_AFTER}、${TMP_BRANCH} が残っている"
  fi
  if [ "$WORKTREE_STATE_AFTER" = "$WORKTREE_STATE_BEFORE" ]; then
    pass "流した後に元の HEAD に戻り、一時の branch が残らない"
  else
    fail "流した後に元の HEAD に戻り、一時の branch が残らない" "$WORKTREE_STATE_BEFORE" "$WORKTREE_STATE_AFTER"
  fi

  for expected in "@repo/queue" api worker; do
    case ",$SELECTED," in
      *",$expected,"*) pass "queue の変更で $expected が選ばれる" ;;
      *) fail "queue の変更で $expected が選ばれる" "$expected を含む" "$SELECTED" ;;
    esac
  done
fi

echo
echo "pass: $PASS / fail: $FAIL"
[ "$FAIL" -eq 0 ]
