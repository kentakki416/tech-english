#!/usr/bin/env bash
# =============================================================================
# scripts/deploy/seed-secrets.sh
# =============================================================================
# Application secret (/tech-english-<env>/app) に以下を投入する:
#   1. RDS / ElastiCache の接続情報 (terraform output から自動構築)
#   2. 外部サービスの secret (環境変数から)
#   3. admin の JWT の鍵 (JWT_ADMIN_ACCESS_SECRET / JWT_ADMIN_REFRESH_SECRET) と、
#      web と共有する秘密 (WEB_CLIENT_IP_SECRET)
#
# Terraform が管理する JWT_* / NODE_ENV / PORT 等は触らず、merge で追加する。
# (modules/secrets の ignore_changes により Terraform は secret_string 更新を見ない)
# 3. は Secrets Manager に無いときだけ生成して足す。既にあれば触らない
# (admin の鍵を作り直すと全 admin のセッションが切れる。WEB_CLIENT_IP_SECRET を作り直すと、
#  web (Vercel) の値を替えるまで web のサーバーの IP でレート制限を数える)。
# WEB_CLIENT_IP_SECRET は web (Vercel) の env にも同じ値を入れる (このスクリプトは Vercel に触らない)。
#
# Usage:
#   ./scripts/deploy/seed-secrets.sh <env>
#
# Example:
#   ./scripts/deploy/seed-secrets.sh dev
#
# 環境変数 (どれも未設定なら skip + warn、後で再実行で OK):
#   GITHUB_OAUTH_CLIENT_ID
#   GITHUB_OAUTH_CLIENT_SECRET
#   GITHUB_LICENSE_TOKEN   (任意。admin のソース登録で GitHub〈default branch・ライセンスの検出〉を呼ぶときに使う。未設定でも 60 req/h で動く)
#   GITHUB_CONTENT_TOKEN   (worker の collect-source（admin の今すぐ収集）が GitHub から英文を取得するのに使う。
#                           公開リポジトリの読み取りだけの fine-grained token。worker の task definition が valueFrom で参照するので、
#                           worker を動かす環境では必須 (無いと worker が起動しない)。新しい環境は apply の後・deploy の前に入れる
#                           (DATABASE_URL などと同じ)。worker の secret_keys に token が入る前に作った環境は、その apply より先に入れる)
#   CRON_ANTHROPIC_API_KEY (→ ANTHROPIC_API_KEY。cron の generate:questions が Claude API に使う。generate:questions を動かす環境では必須。
#                           個人のシェルによくある ANTHROPIC_API_KEY を誤って書き込まないよう別名で受ける。
#                           利用額の上限は Anthropic Console 側でも設定しておく)
#   GOOGLE_CLIENT_ID       (GOOGLE_CLIENT_SECRET とあわせて、admin の Google のサインインが使う)
#   GOOGLE_CLIENT_SECRET
#   LIVEKIT_HOST
#   LIVEKIT_API_KEY
#   LIVEKIT_API_SECRET
#   FRONTEND_URL
#   PLAN_PROMO_PRO_UNTIL   (全員を Pro 相当にする期間の終わり。時差の付いた ISO 8601 で、例 2027-01-31T23:59:59+09:00。
#                           api は production でこれが無いと起動しない (無いまま動くと購読の無い全員に Free の上限がかかるため)。
#                           全員 Pro の期間を設けないときは過去の日時を入れる。api の secret_keys に入れたので、deploy の前に入れる)
#   EXTERNAL_DATABASE_URL  (min のみ。PlanetScale の接続文字列 → DATABASE_URL)
#   EXTERNAL_REDIS_URL     (min のみ。Upstash の接続文字列 → REDIS_URL)
#
# シェルで上記を export しておくと毎回入力不要。
# =============================================================================

set -euo pipefail

ENV="${1:-}"
if [ -z "$ENV" ]; then
  echo "Usage: $0 <env>" >&2
  echo "Example: $0 dev" >&2
  exit 1
fi

SECRET_NAME="/tech-english-${ENV}/app"
REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TF_DIR="${REPO_ROOT}/infra/terraform/aws/env/${ENV}"

if [ ! -d "$TF_DIR" ]; then
  echo "ERROR: terraform directory not found: $TF_DIR" >&2
  exit 1
fi

# 依存コマンド確認
for cmd in aws jq openssl terraform; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "ERROR: '$cmd' not installed" >&2
    exit 1
  fi
done

echo "==> Seeding secrets for ${SECRET_NAME}"

# ============================================================================
# 1. 既存の Secret を取得 (Terraform が投入した JWT 等が入っている)
# ============================================================================
# 読み込みに失敗したら止める。失敗を '{}' として続けると、後段で必ず足す値 (生成した admin の鍵) だけで
# secret 全体を put-secret-value してしまい、DB_PASSWORD や JWT の鍵が消える。
# secret は Terraform が初期値付きで作るので、読めないのは異常 (apply 前・権限不足など)
CURRENT=$(aws secretsmanager get-secret-value \
  --secret-id "$SECRET_NAME" \
  --query SecretString --output text) || {
  echo "ERROR: failed to read ${SECRET_NAME}. Run terraform apply first, or check AWS credentials" >&2
  exit 1
}

# 投入する key-value を JSON で組み立てる
NEW_VALUES=$(jq -n '{}')

add_kv() {
  local key="$1"
  local value="$2"
  local source="$3"
  if [ -n "$value" ]; then
    NEW_VALUES=$(echo "$NEW_VALUES" | jq --arg k "$key" --arg v "$value" '. + {($k): $v}')
    echo "  ✓ $key (from $source)"
  else
    echo "  - $key (skipped, $source)"
  fi
}

# ============================================================================
# 2. 外部サービス: 環境変数から
# ============================================================================
echo "==> External secrets (from environment variables)"
add_kv "GITHUB_OAUTH_CLIENT_ID"     "${GITHUB_OAUTH_CLIENT_ID:-}"     "env"
add_kv "GITHUB_OAUTH_CLIENT_SECRET" "${GITHUB_OAUTH_CLIENT_SECRET:-}" "env"
add_kv "GITHUB_LICENSE_TOKEN"   "${GITHUB_LICENSE_TOKEN:-}"   "env"
add_kv "GITHUB_CONTENT_TOKEN"   "${GITHUB_CONTENT_TOKEN:-}"   "env"
# ANTHROPIC_API_KEY は Claude を使う開発者のシェルに個人のキーが入っていることが多いので、
# 誤って secret に書き込まないよう CRON_ANTHROPIC_API_KEY から受ける（EXTERNAL_DATABASE_URL と同じ理由）
add_kv "ANTHROPIC_API_KEY"      "${CRON_ANTHROPIC_API_KEY:-}" "env"
add_kv "GOOGLE_CLIENT_ID"       "${GOOGLE_CLIENT_ID:-}"       "env"
add_kv "GOOGLE_CLIENT_SECRET"   "${GOOGLE_CLIENT_SECRET:-}"   "env"
add_kv "LIVEKIT_HOST"           "${LIVEKIT_HOST:-}"           "env"
add_kv "LIVEKIT_API_KEY"        "${LIVEKIT_API_KEY:-}"        "env"
add_kv "LIVEKIT_API_SECRET"     "${LIVEKIT_API_SECRET:-}"     "env"
add_kv "FRONTEND_URL"           "${FRONTEND_URL:-}"           "env"
add_kv "PLAN_PROMO_PRO_UNTIL"   "${PLAN_PROMO_PRO_UNTIL:-}"   "env"

# 外部の DB / Redis (minimal 構成の PlanetScale / Upstash 等)。RDS / ElastiCache を持たない環境でだけ使う。
# RDS / ElastiCache がある環境 (dev / prd) では、後段の terraform output からの組み立てが上書きする。
# 変数名を DATABASE_URL / REDIS_URL にしないのは、ローカルのシェルに入っている値を
# 誤って本番の secret に書き込まないため。
add_kv "DATABASE_URL"           "${EXTERNAL_DATABASE_URL:-}"  "env"
add_kv "REDIS_URL"              "${EXTERNAL_REDIS_URL:-}"     "env"

# admin の JWT の鍵と web と共有する秘密。module.app_secrets は初回 apply でしか initial_values を書かないため、
# 鍵を足す前に作った環境にはここで入れる
echo "==> Generated secrets (only if missing)"
for key in JWT_ADMIN_ACCESS_SECRET JWT_ADMIN_REFRESH_SECRET WEB_CLIENT_IP_SECRET; do
  if [ -z "$(echo "$CURRENT" | jq -r --arg k "$key" '.[$k] // empty')" ]; then
    add_kv "$key" "$(openssl rand -hex 32)" "generated"
  else
    echo "  - $key (exists, kept)"
  fi
done

# ============================================================================
# 3. RDS: terraform output + app secret の DB_PASSWORD から DATABASE_URL を構築
# ============================================================================
echo "==> Infrastructure-derived secrets (from terraform output)"

if RDS_ADDRESS=$(terraform -chdir="$TF_DIR" output -raw rds_address 2>/dev/null); then
  RDS_DB_NAME=$(terraform -chdir="$TF_DIR" output -raw rds_db_name)
  RDS_USERNAME=$(terraform -chdir="$TF_DIR" output -raw rds_master_username)

  # パスワードの唯一の情報源は app secret の DB_PASSWORD。
  # (Terraform が random 初期値を投入し、module.rds が ephemeral 経由で password_wo に渡す。
  #  以前の rds! managed secret は自動ローテーションが DATABASE_URL と乖離する事故を
  #  起こしたため廃止した)
  RDS_PASSWORD=$(echo "$CURRENT" | jq -r '.DB_PASSWORD // empty')

  if [ -z "$RDS_PASSWORD" ]; then
    echo "  - DATABASE_URL (skipped, DB_PASSWORD not found in ${SECRET_NAME})"
  else
    # パスワードに URL 不適合な文字が混じることがあるため percent-encode
    ENCODED_PW=$(jq -rn --arg p "$RDS_PASSWORD" '$p|@uri')
    # sslmode=no-verify: 暗号化はするが CA 検証はしない。
    # pg ドライバ(node-postgres)は sslmode=require を verify-full 扱いにするため、
    # RDS の CA(自己署名チェーン)を弾いて接続に失敗する。RDS は VPC
    # 内通信なので no-verify で運用する（CA 同梱で verify-full にするのは将来の hardening）。
    DATABASE_URL="postgresql://${RDS_USERNAME}:${ENCODED_PW}@${RDS_ADDRESS}:5432/${RDS_DB_NAME}?sslmode=no-verify"

    NEW_VALUES=$(echo "$NEW_VALUES" | jq --arg url "$DATABASE_URL" '. + { DATABASE_URL: $url }')
    echo "  ✓ DATABASE_URL (constructed from RDS outputs + DB_PASSWORD)"
  fi
else
  echo "  - DATABASE_URL (skipped, RDS not deployed yet)"
fi

# ============================================================================
# 4. ElastiCache: terraform output から REDIS_URL を構築
# ============================================================================
# app が読むのは REDIS_URL の 1 本だけ (packages/redis の createRedisClient が
# process.env.REDIS_URL を見る)。ホスト名だけ渡しても組み立てるコードが無いので、
# ここで完全な URL にする。
#
# scheme が redis:// なのは module.elasticache が transit_encryption_enabled = false
# で立てているため。TLS を有効化したら rediss:// に変える必要がある。
if REDIS_HOST=$(terraform -chdir="$TF_DIR" output -raw redis_address 2>/dev/null); then
  # port / db は app secret の値を使い、無い or 不正なら ElastiCache の既定にフォールバックする。
  #
  # 検証しているのは、不正な値をそのまま埋めると Secrets Manager に壊れた URL が入り、
  # 障害が「worker が Redis に繋がらない」という原因の分かりにくい形で出るため。
  # jq の `//` は null にしか効かず空文字列は素通りするので、ここで明示的に弾く。
  REDIS_PORT=$(echo "$CURRENT" | jq -r '.REDIS_PORT // empty')
  REDIS_DB=$(echo "$CURRENT" | jq -r '.REDIS_DB // empty')

  if ! [[ "$REDIS_PORT" =~ ^[0-9]+$ ]] || [ "$REDIS_PORT" -lt 1 ] || [ "$REDIS_PORT" -gt 65535 ]; then
    if [ -n "$REDIS_PORT" ]; then
      echo "  ! REDIS_PORT='${REDIS_PORT}' は不正なため既定の 6379 を使う"
    fi
    REDIS_PORT=6379
  fi

  if ! [[ "$REDIS_DB" =~ ^[0-9]+$ ]]; then
    if [ -n "$REDIS_DB" ]; then
      echo "  ! REDIS_DB='${REDIS_DB}' は不正なため既定の 0 を使う"
    fi
    REDIS_DB=0
  fi

  REDIS_URL="redis://${REDIS_HOST}:${REDIS_PORT}/${REDIS_DB}"
  NEW_VALUES=$(echo "$NEW_VALUES" | jq --arg url "$REDIS_URL" '. + { REDIS_URL: $url }')
  echo "  ✓ REDIS_URL (constructed from ElastiCache output)"
else
  echo "  - REDIS_URL (skipped, ElastiCache not deployed yet)"
fi

# ============================================================================
# 5. 既存と merge して put
# ============================================================================
UPDATED_COUNT=$(echo "$NEW_VALUES" | jq 'keys | length')
if [ "$UPDATED_COUNT" -eq 0 ]; then
  echo "==> No new values to add. Exit."
  exit 0
fi

MERGED=$(echo "$CURRENT" | jq --argjson new "$NEW_VALUES" '. + $new')

aws secretsmanager put-secret-value \
  --secret-id "$SECRET_NAME" \
  --secret-string "$MERGED" \
  >/dev/null

echo "==> Updated ${UPDATED_COUNT} keys in ${SECRET_NAME}"
