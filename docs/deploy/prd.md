# 本番 (prd) デプロイ手順書

このテンプレートから派生したプロジェクトを AWS (バックエンド) + Vercel (フロント) に
**ゼロから本番デプロイ**するための手順書。**順番と落とし穴**を中心にまとめる。

> 📌 **表記**: 本書の `<project>` はプロジェクト名（既定は `tech-english`、`var.project_name`）、
> `<your-domain>` は購入する本番ドメイン（例 `example.com`）に読み替える。`<owner>` は GitHub org/user。

> ⚠️ **最重要の教訓**: ALB は **最初から HTTPS の最終形にしてから app を deploy する**こと。
> HTTP で deploy → 後から HTTPS 化、の順だと **ECS Blue/Green のリスナールール紐付けが壊れ**、
> ECS サービスの作り直しが必要になる（[落とし穴 7](#落とし穴-7-https-は-deploy-より先に-ecs-bluegreen-のルール紐付け)）。

## 目次

- [全体像と順番](#全体像と順番)
- [前提（事前に用意するもの）](#前提事前に用意するもの)
- [Phase 1: Terraform backend (bootstrap)](#phase-1-terraform-backend-bootstrap)
- [Phase 2: account レイヤ（OIDC / IAM ロール / ECR）](#phase-2-account-レイヤoidc--iam-ロール--ecr)
- [Phase 3: GitHub Environments の設定](#phase-3-github-environments-の設定)
- [Phase 4: ドメイン購入（Route53 Domains）](#phase-4-ドメイン購入route53-domains)
- [Phase 5: GitHub OAuth App（本番用）](#phase-5-github-oauth-app本番用)
- [Phase 5-2: Google OAuth クライアント（admin 用）](#phase-5-2-google-oauth-クライアントadmin-用)
- [Phase 6: env/prd を apply（HTTPS 込みの最終形で）](#phase-6-envprd-を-applyhttps-込みの最終形で)
- [Phase 7: secret 投入（seed-secrets.sh）](#phase-7-secret-投入seed-secretssh)
- [Phase 8: アプリのデプロイ（GitHub Actions）](#phase-8-アプリのデプロイgithub-actions)
- [Phase 9: Vercel（フロント）](#phase-9-vercelフロント)
- [Phase 10: セキュリティ仕上げ & 動作確認](#phase-10-セキュリティ仕上げ--動作確認)
- [落とし穴集](#落とし穴集)

---

## 全体像と順番

```mermaid
flowchart TD
    A[Phase 1: bootstrap<br/>S3 backend] --> B[Phase 2: account<br/>ローカル apply<br/>OIDC/IAM/ECR]
    B --> C[Phase 3: GitHub Environments<br/>AWS_ROLE_ARN を環境別に設定]
    C --> D[Phase 4: ドメイン購入<br/>Route53 Domains]
    D --> E[Phase 5: 本番 OAuth App<br/>callback=本番ドメイン]
    E --> F[Phase 6: env/prd apply<br/>★domain_name 設定済みの最終形で]
    F --> G[Phase 7: seed-secrets.sh<br/>DB/Redis/PAT/OAuth/FRONTEND_URL]
    G --> H[Phase 8: Deploy to AWS prd<br/>build/migrate/deploy + 承認]
    H --> I[Phase 9: Vercel<br/>フロント = apex]
    I --> J[Phase 10: 仕上げ + 動作確認]
```

**鉄則**:
- account レイヤの apply は **ローカルから**（CI が assume する OIDC ロール自己書き換えのため）。
- env/prd は **domain_name を設定した HTTPS の最終形で apply してから** app を deploy する。
- secret は env/prd apply（RDS/Redis 作成）の **後** に seed する。

---

## 前提（事前に用意するもの）

- AWS CLI が本番アカウントで認証済み（`aws sts get-caller-identity` で確認）。account/bootstrap の初回 apply にはリソース作成権限（≒admin）が必要
- Terraform 1.10+ / AWS CLI / jq / gh CLI / Docker
- GitHub リポジトリ（`<owner>/<project>`）への admin 権限
- 本番ドメインの方針（例: フロント `<your-domain>`(apex) / API `api.<your-domain>`）
- 外部連携の token（例: crawler 用の `GITHUB_PAT` など、アプリが使うもの）— dev のものを流用可なら流用

---

## Phase 1: Terraform backend (bootstrap)

S3 state バケットを作る。一度きり・ローカル apply。

```bash
cd infra/terraform/aws/bootstrap
terraform init && terraform apply
```

> state lock は S3 ネイティブ（`use_lockfile=true`、Terraform 1.10+）。

---

## Phase 2: account レイヤ（OIDC / IAM ロール / ECR）

**初回はローカルから apply**（CI が assume する OIDC ロール自身を作るため）。

```bash
cd infra/terraform/aws/account
terraform init && terraform apply
# 作成物: GitHub OIDC provider / IAM role(dev, prd) / ECR(api, worker, migration, cron)
terraform output -raw github_actions_dev_role_arn   # ← 控える
terraform output -raw github_actions_prd_role_arn   # ← 控える
```

> ⚠️ **prd ロールにも `AdministratorAccess` が必要**（[落とし穴 2](#落とし穴-2-prd-ロールに-tfstate--リソース権限が無い-s3-403)）。
> `account/github_oidc.tf` の `github_actions_admin_prd` attachment が入っていることを確認。

---

## Phase 3: GitHub Environments の設定

GitHub → Settings → Environments で **3 つ**作成し、**環境ごとに正しいロール ARN** を `AWS_ROLE_ARN`（Environment secret）に設定する。

| Environment | `AWS_ROLE_ARN` |
|---|---|
| `dev` | dev ロール ARN（末尾 `-github-actions-dev`） |
| `prd` | prd ロール ARN（末尾 `-github-actions-prd`） |
| `prd-api-approval` | prd ロール ARN（同上。prd の trust policy が両 sub を許可） |

```bash
gh secret set AWS_ROLE_ARN --env dev  --repo <owner>/<project> --body "<dev ロール ARN>"
gh secret set AWS_ROLE_ARN --env prd  --repo <owner>/<project> --body "<prd ロール ARN>"
gh secret set AWS_ROLE_ARN --env prd-api-approval --repo <owner>/<project> --body "<prd ロール ARN>"
```

- ⚠️ **repo レベルの `AWS_ROLE_ARN` は作らない／消す**（dev/prd で別ロールが必要なため、必ず Environment secret）。
- ⚠️ **テンプレ由来の取り違えに注意**（[落とし穴 1](#落とし穴-1-github-environment-の-aws_role_arn-が別プロジェクトのロールを指す)）。派生直後はテンプレ元のプロジェクトのロール ARN が残っていることがある。
- **承認ゲート**:
  - `prd-api-approval` に **Required reviewers** を設定（api 本番切替の承認用）。
  - `prd` 環境は **Required reviewers を付けない**（付けると build/migrate/Plan 全部が毎回承認待ちになる。承認は api 切替だけにする設計）。

---

## Phase 4: ドメイン購入（Route53 Domains）

AWS コンソール → **Route 53 → Domains → Register domains** で購入。

1. ドメイン（例 `<your-domain>`）を検索 → 購入（.com は約 $15/年）
2. 登録者連絡先を入力、**Privacy protection 有効**、**Auto-renew 有効**
3. 規約同意 → 購入

購入後の確認（数分〜数十分で `SUCCESSFUL`）:

```bash
aws route53domains list-operations --region us-east-1 \
  --query 'Operations[?DomainName==`<your-domain>`].{type:Type,status:Status}'
dig +short NS <your-domain>   # NS が awsdns で返れば DNS 委譲が有効
```

> Route 53 Domains で買うと **hosted zone が自動作成**され、NS も自動でそこを向く（手動設定不要）。
> terraform の `data "aws_route53_zone"` がこれを lookup する。**NS 公開伝播後に ACM の DNS 検証が通る**。

---

## Phase 5: GitHub OAuth App（本番用）

アプリが GitHub 認証を使う場合、**dev とは別の OAuth App を作る**（callback URL が違うため必須・1 App = 1 callback）。

GitHub → Settings → Developers → OAuth Apps → New OAuth App
- Homepage URL: `https://<your-domain>`
- Authorization callback URL: `https://<your-domain>/api/auth/callback/github`
- → **Client ID** と **Client secret** を控える（Phase 7 で seed）

---

## Phase 5-2: Google OAuth クライアント（admin 用）

管理画面（`apps/admin`）のサインインは Google を使う。tech-english の本番は一般ユーザーに Google を使っていないので、admin のために用意する。

1. Google Cloud で OAuth クライアント（種類：**ウェブ アプリケーション**）を作る
2. 「承認済みのリダイレクト URI」に `https://<admin のドメイン>/api/auth/callback/google` を足す（dev も同じ形で足す）
3. クライアント ID とシークレットを控える（Phase 7 で `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` として api の secret に入れる）
4. admin の `GOOGLE_CLIENT_ID` と `NEXT_PUBLIC_APP_URL` に、同じクライアント ID と admin の URL を入れる

- OAuth の同意画面のスコープは `openid` / `email` / `profile` だけ。公開ステータスが「テスト」の間は、テストユーザーに足した Google アカウントしか認可できない。admin を足すときはテストユーザーにも足すか、公開ステータスを「本番」にする
- admin の app の deploy 先（URL）はまだ決まっていない。決めたときに 2 と 4 を行う
- **注意**: api の `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` に本番の値を入れると、使っていない一般ユーザーの `POST /api/auth/google` も同じクライアントで動くようになる。作られるのは普通のユーザーなので、権限の問題にはならない

---

## Phase 6: env/prd を apply（HTTPS 込みの最終形で）

> ★ **ここが最重要**。HTTP で先に立ち上げてから後で HTTPS 化、をやると ECS Blue/Green の
> ルール紐付けが壊れる（[落とし穴 7](#落とし穴-7-https-は-deploy-より先に-ecs-bluegreen-のルール紐付け)）。
> **最初から `domain_name` を設定して HTTPS の最終形で apply** し、それから Phase 8 で deploy する。

1. `env/prd/variables.tf` の `domain_name` を本番ドメインに設定（default を `"<your-domain>"` に）。
   - API は `api.<your-domain>`（`subdomain=""` なので apex 直下のサブドメイン）。stg/dev を足すなら `subdomain="stg"` 等。
2. `env/prd/.trivyignore` の `AVD-AWS-0054`（HTTPS 未使用）行を削除。
3. apply（CI = `terraform-aws-env-apply` を `environment=prd` で workflow_dispatch、またはローカル）:

```bash
# CI: Actions → terraform-aws-env-apply → environment=prd
# or local:
cd infra/terraform/aws/env/prd && terraform init && terraform apply
```

作成物: VPC / RDS(Multi-AZ) / ElastiCache(TLS) / ALB(HTTPS+Blue/Green) /
ECS cluster + api/worker/migration/cron / Secrets(箱+JWT) /
**ACM 証明書 `*.<your-domain>`（DNS 検証）+ HTTPS リスナー + `api.<your-domain>` の ALIAS Aレコード**。
`enable_data_warehouse`（prd の既定は `true`）により、ClickHouse Cloud のサービスと ClickHouse の migration のタスク定義も作られる（ClickHouse Cloud の API キーが要る。[`docs/setup/infra.md`](../setup/infra.md) の手順 7）。Postgres からの CDC（`enable_cdc`）は既定で作らない。有効にするときは Phase 8 の deploy が終わってから（[`docs/tech-stack/clickhouse/cdc.md`](../tech-stack/clickhouse/cdc.md#clickhouse-cloud-の-cdcclickpipes)）。

> ⚠️ この時点で ECS api/worker は **イメージ未 push のため起動失敗**する（後で deploy して正常化）。想定どおり。

---

## Phase 7: secret 投入（seed-secrets.sh）

RDS/Redis ができた**後**に接続情報 + 外部 secret を投入する（これが無いと ECS タスクは起動に失敗する）。

```bash
cd <repo-root>
# アプリが使う外部 secret を export（プロジェクトに合わせて増減）:
export GITHUB_CLIENT_ID='<本番 OAuth App の Client ID>'
export GITHUB_CLIENT_SECRET='<本番 OAuth App の Client secret>'
export GOOGLE_CLIENT_ID='<Phase 5-2 の Client ID>'     # admin の Google のサインイン
export GOOGLE_CLIENT_SECRET='<Phase 5-2 の Client secret>'
export FRONTEND_URL='https://<your-domain>'           # フロント(apex)
export GITHUB_CONTENT_TOKEN='<公開リポジトリの読み取りだけの fine-grained token>'  # worker の今すぐ収集。worker が Secrets Manager から読むので必須
export PLAN_PROMO_PRO_UNTIL='2027-01-31T23:59:59+09:00'  # 全員 Pro の期間の終わり。api が必須（設けないときは過去の日時）
./scripts/deploy/seed-secrets.sh prd
```

- 自動構築される（export 不要）: `DATABASE_URL` / `REDIS_HOST` / `REDIS_URL`(prd は `rediss://` = TLS)
  - ⚠️ `DATABASE_URL` は **`?sslmode=no-verify`** で構築する（`require` だと pg が TLS で落ちる。[落とし穴 9](#落とし穴-9-db-の-tls-が-pg-で-verify-full-扱いになり-rds-で落ちる)）
- スクリプトは **merge 方式**（何度でも再実行可。値だけ上書き）
- admin の JWT の鍵（`JWT_ADMIN_ACCESS_SECRET` / `JWT_ADMIN_REFRESH_SECRET`）は、Secrets Manager に無ければスクリプトが生成して足す（既にあれば触らない。作り直すと全 admin のセッションが切れる）。新しい環境では Terraform が初回 apply で入れるが、**鍵を足す前に作った環境は Terraform では入らない**（`module.app_secrets` は初回 apply でしか書かない）ので、このスクリプトで入れる
- web と共有する秘密（`WEB_CLIENT_IP_SECRET`）も、Secrets Manager に無ければスクリプトが生成して足す（既にあれば触らない）。同じ値を Vercel にも入れる（[9-2](#9-2-環境変数production-スコープ)）
- secret の読み込みに失敗したら、スクリプトは何も書かずに止まる（Phase 6 の apply 前・権限不足など）
- 確認:

```bash
aws secretsmanager get-secret-value --secret-id /<project>-prd/app \
  --query SecretString --output text | jq 'keys'
# DATABASE_URL / REDIS_* / OAuth / FRONTEND_URL / JWT_*（JWT_ADMIN_* を含む）/ GITHUB_CONTENT_TOKEN / PLAN_PROMO_PRO_UNTIL / WEB_CLIENT_IP_SECRET が揃っていること
```

### 既存の環境に admin の認証を反映する順番

admin の認証（admin-template）を入れる前に作った環境は、deploy の前に次の順で行う。

1. `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` を export して `scripts/deploy/seed-secrets.sh <env>` を流す。admin の JWT の鍵が Secrets Manager に入る
2. Terraform を apply する（dev / prd は ECS の `secret_keys` に admin の鍵が増える）
3. deploy する（migration で `admins` ができ、api が新しい鍵を読む）
4. 「Admin Create」で admin を登録する（[Phase 8 の「admin を登録する」](#admin-を登録する)）

1 より先に 2 / 3 を行うと、ECS のタスクが起動できない（Secrets Manager に無いキーを参照するため）。min は deploy の検査（`missing keys`）で止まる。

### 既存の環境に worker の GitHub の token を反映する順番

worker の `secret_keys` に `GITHUB_CONTENT_TOKEN` を入れる前に作った環境も、同じ理由で seed を先に行う。

1. `GITHUB_CONTENT_TOKEN` を export して `scripts/deploy/seed-secrets.sh <env>` を流す
2. Terraform を apply する（3 環境とも worker の `secret_keys` に `GITHUB_CONTENT_TOKEN` が増える）
3. deploy する（worker が token を読み、今すぐ収集が認証つきで GitHub を呼ぶ）

1 を飛ばすと、dev / prd は deploy-worker が新しいタスクを起動できずに失敗する。min は worker があれば deploy の `detect` が worker の参照するキーを確かめて止まる（worker を作っていない `enable_worker = false` の間は影響しない）。

### 既存の環境に全員 Pro の期間を反映する順番

api の `secret_keys` に `PLAN_PROMO_PRO_UNTIL` を入れる前に作った環境も、同じ理由で seed を先に行う。api は production でこの値が無いと起動しない（無いまま動くと、購読の無い全員に Free の 1 日の上限がかかるため）。

1. `PLAN_PROMO_PRO_UNTIL` を export して `scripts/deploy/seed-secrets.sh <env>` を流す（全員 Pro の期間を設けないときは過去の日時）
2. Terraform を apply する（dev / prd は api の `secret_keys` に `PLAN_PROMO_PRO_UNTIL` が増える）
3. deploy する

1 を飛ばすと、dev / prd は api の新しいタスクが起動できず、min は deploy の検査（`missing keys`）で止まる。

### 既存の環境に利用者の IP の秘密を反映する順番

api の `secret_keys` に `WEB_CLIENT_IP_SECRET` を入れる前に作った環境も、同じ理由で seed を先に行う。

1. `scripts/deploy/seed-secrets.sh <env>` を流す（`WEB_CLIENT_IP_SECRET` が無ければ生成される）
2. Secrets Manager の値を、その api を呼ぶ web の Vercel のプロジェクトの `WEB_CLIENT_IP_SECRET` に入れる（[9-2](#9-2-環境変数production-スコープ)）
3. Terraform を apply する（dev / prd は api の `secret_keys` に `WEB_CLIENT_IP_SECRET` が増える）
4. api と web を deploy する

1 を飛ばすと、dev / prd は api の新しいタスクが起動できず、min は deploy の検査（`missing keys`）で止まる。2 を飛ばしても止まらないが、web のサーバーの IP の 1 つの枠をログインしていない全員で分け合ったまま（今と同じ）になる。

> api は OAuth 系の値が**非空**でないと起動に失敗する設計。`FRONTEND_URL` は有効な URL が必須。
> どの key が必須かは `apps/api/src/env.ts`（Zod スキーマ）を参照。

---

## Phase 8: アプリのデプロイ（GitHub Actions）

Actions → **「Deploy to AWS prd」** を workflow_dispatch。

フロー（`prd` ゲートを外していれば自動で流れる）:
1. **build**: api / worker / cron / **migration** の4イメージを ECR へ push
2. **migrate**: prod RDS に `db:migrate`（`migration.sql` と `online.sql` を、フォルダの順に適用する。migration イメージ = `packages/db/Dockerfile.migration`）
3. **migrate-dwh**: ClickHouse の migration（同じ migration イメージ。`enable_data_warehouse` の環境だけで、無ければ skip）。失敗すると deploy-worker は止まるが、api の deploy は続く
4. **deploy-worker / deploy-cron**: 承認なしで完走
5. **deploy-api**: Blue/Green の green を待機 TG に投入 → テストトラフィックを green に
6. **`prd-api-approval` で承認待ち** ← ここで承認

migrate が一時的なエラーで失敗したときなど、Postgres の migration だけを流し直したいときは、Actions → **「Postgres Migrate」** を `environment=prd` で実行する（最後に deploy した migration イメージで流す。新しい migration は deploy で流す）。

ClickHouse の migration だけを流し直したいとき（CDC の対象を足して ClickPipe の初回の取り込みが終わった後、ClickPipe を Resync した後、Postgres に列を足してそのテーブルに書き込みがあった後）は、Actions → **「ClickHouse Migrate」** を `environment=prd` で実行する（手順は [`docs/tech-stack/clickhouse/cdc.md`](../tech-stack/clickhouse/cdc.md#cdc-の対象を変えるとき)）。

**承認前に green を実機確認できる**（Blue/Green の利点）:
```bash
# テストリスナー(9000)で green を叩く（test_listener_allowed_cidrs が許可していれば）
curl http://<ALB_DNS>:9000/api/health
```
green が 200 を返すのを確認 → Actions の「Review pending deployments」で **`prd-api-approval` を Approve**
→ SSM=approved → **本番トラフィックが green に切替** + bake → 完了。

### マスタデータ（seed）の扱い

本番のマスタデータ（マスタテーブルの初期行など）は **seed スクリプトではなく migration で管理**する（`packages/db/drizzle/migrations/*_seed_xxx/migration.sql` に `INSERT ... ON CONFLICT DO NOTHING` を置く）。これにより上記 **migrate ステップで自動・冪等・バージョン管理**され、別ステップが不要になる。

- `packages/db/drizzle/seed.ts` は **dev 専用データ**（dev users / fixtures）のみを扱い、`NODE_ENV=production` では何もしない
- 新しいマスタを足すときは migration を 1 本追加する（`pnpm --filter @repo/db db:generate --custom --name=seed_xxx` で空の `migration.sql` を作り、冪等 INSERT を記述）

### admin を登録する

管理画面（`apps/admin`）にサインインできるのは、`admins` テーブルに email が登録された Google アカウントだけ。最初の 1 人も 2 人目以降も、Actions → **「Admin Create」** を `environment=prd`・`email=<Google アカウントの email>` で実行して登録する（最後に deploy した migration イメージで `pnpm --silent --dir packages/db admin:create` を流す。登録済みなら何もしない）。

- Admin Create は**最後に deploy した** migration イメージで動く。admin の認証を入れた版をまだ deploy していない環境では、イメージに `admin:create` が無いうえ `admins` テーブルも無いので失敗する。先に deploy を済ませる
- email は小文字にそろえて登録される。タスクのログ（CloudWatch Logs と、それを写す Actions の「Run admin:create」の step）に出るのは `Created admin (id=...)` か `Admin already exists`、失敗したときは `Failed to create admin (code=...)`（code は Postgres の SQLSTATE や `ECONNREFUSED` など）だけで、email は出ない（pnpm の起動行も `--silent` で出さない）。入力した email は Actions の実行の記録に残る
- 登録した email の Google アカウントで管理画面にサインインすると、名前とアイコンが入る

---

## Phase 9: Vercel（フロント）

`apps/web`（Next.js）を Vercel(Pro) にデプロイし、apex `<your-domain>` に接続する。

### 9-1. プロジェクト作成 & ビルド設定（モノレポ）

Vercel → Add New → Project → リポジトリを import し、以下を設定:

| 項目 | 値 |
|---|---|
| Root Directory | `apps/web` |
| Framework Preset | Next.js（自動検出） |
| Install Command | デフォルト（`pnpm install`） |
| **Build Command（上書き）** | `cd ../.. && pnpm turbo run build --filter="web^..." && pnpm --filter web exec next build` |

> ⚠️ **dotenvx の罠**: web の `build` スクリプトが `dotenvx run -f .env.local -- next build` 形式の場合、`.env.local` は gitignore で Vercel に無いため**そのままだとビルドが落ちる**。さらに `next build` は依存パッケージ（`@repo/*`）を自前でビルドしない。
> → Build Command を上書きして **dotenvx を回避しつつ依存パッケージを先にビルド**する。`--filter="web^..."` は web 自身を除いた依存（`@repo/api-schema` と、それが読む `@repo/domain` など）を選び、turbo.json の `dependsOn: ["^build"]` で依存の順にビルドする（[落とし穴 5](#落とし穴-5-dockerfile-の-build-は-turbo-run-build-を使う) と同じ理由）。web の依存が増えても Build Command は変えなくてよい。
> → Vercel のビルドログに turbo の「the following environment variables are missing from "turbo.json"」の警告が出るが、無視してよい。依存のビルド（`tsc`）は環境変数を読まず、`next build` は turbo の外で Vercel の環境変数をそのまま受け取るため。警告を止めるなら Vercel の環境変数に `TURBO_PLATFORM_ENV_DISABLED=true` を足す。

### 9-2. 環境変数（Production スコープ）

web の `src/env.ts`（Zod スキーマ）が要求する値を Vercel に設定する。典型例:

| Key | Value | 備考 |
|---|---|---|
| `API_URL` | `https://api.<your-domain>` | サーバ側から API を叩く origin |
| `GITHUB_CLIENT_ID` | 本番 OAuth App の Client ID | API に seed したものと同一 |
| `NEXT_PUBLIC_APP_URL` | `https://<your-domain>` | **ビルド時に焼き込まれる**ので初回デプロイ前に必須 |
| `LEGAL_PLACEHOLDER_CHECK` | `true` | 本番のプロジェクトにだけ置く。法務のページの文面に【】（オーナーが埋めるところ）が残っているとビルドを落とす |
| `WEB_CLIENT_IP_SECRET` | `API_URL` の api の Secrets Manager の `WEB_CLIENT_IP_SECRET` と同じ値 | api に利用者の IP を渡し、ログインしていない人のレート制限を IP ごとに数えるため。無ければ web のサーバーの IP で数える |

> `NEXT_PUBLIC_*` はビルド時に焼き込まれる／それ以外はランタイム読み込み。`GITHUB_CLIENT_SECRET` は通常 web 側に不要（OAuth コード交換は API 側）。`NODE_ENV=production` は Vercel が自動付与。

### 9-3. カスタムドメイン（apex）と DNS レコード

Vercel → Settings → Domains に `<your-domain>`（+ 任意で `www.<your-domain>`）を追加。
Vercel が「Set the following record」で要求する DNS を **Route53 hosted zone に追加**する:

| 名前 | type | 値 |
|---|---|---|
| `<your-domain>`（apex） | **A** | `76.76.21.21` |
| `www.<your-domain>` | **CNAME** | `cname.vercel-dns.com` |

```bash
ZID=$(aws route53 list-hosted-zones-by-name --dns-name <your-domain> \
  --query 'HostedZones[0].Id' --output text | sed 's|/hostedzone/||')
aws route53 change-resource-record-sets --hosted-zone-id "$ZID" --change-batch '{
  "Changes": [
    {"Action":"UPSERT","ResourceRecordSet":{"Name":"<your-domain>.","Type":"A","TTL":300,"ResourceRecords":[{"Value":"76.76.21.21"}]}},
    {"Action":"UPSERT","ResourceRecordSet":{"Name":"www.<your-domain>.","Type":"CNAME","TTL":300,"ResourceRecords":[{"Value":"cname.vercel-dns.com"}]}}
  ]
}'
```

> ⚠️ **「Invalid Configuration」が出る**のは、この DNS レコードを **Route53 にまだ入れていない**だけ（ドメイン追加と DNS 設定は別作業）。上記を入れて伝播すると Vercel が自動で「Valid Configuration」になり、**apex の TLS は Vercel が自動発行**する（ACM の `*.<your-domain>` は apex を含まないが、apex は Vercel 側が担当）。
> `api.<your-domain>`(ALB ALIAS) とは別レコードなので競合しない。Vercel 画面の表示値が上記と違う場合は表示値を優先。

### 9-4. FRONTEND_URL の整合

本番 URL が確定したら `FRONTEND_URL=https://<your-domain>` で `seed-secrets.sh prd` を再実行 → 必要なら api を再デプロイ。

---

## Phase 10: セキュリティ仕上げ & 動作確認

- `env/prd/variables.tf` の `test_listener_allowed_cidrs`（Blue/Green テスト用 9000 番）を `0.0.0.0/0` → 社内/オフィス固定 IP に絞って再 apply
- 動作確認:
  - `https://api.<your-domain>/api/health` → 200
  - `https://<your-domain>` 表示 → 認証 → 主要フロー
  - cron: 手動 `aws ecs run-task --task-definition <project>-prd-cron` に、起動する task を command（例: `["node", "dist/task/generate-audio.js"]`）で渡す

---

## 落とし穴集

> 派生プロジェクト（このテンプレート由来）で実際に踏んだもの。新規プロジェクト立ち上げ時のチェックリストとして使う。

### 落とし穴 1: GitHub Environment の `AWS_ROLE_ARN` が別プロジェクトのロールを指す
派生直後は GitHub の Environment secret がテンプレ元のプロジェクト（`<テンプレ元の project>-github-actions-dev` 等）の ARN を引き継いでいることがある。そのロールはこのアカウントに存在せず、CI が `Not authorized to perform sts:AssumeRoleWithWebIdentity` で落ちる。
→ **各環境の `AWS_ROLE_ARN` を `<project>-github-actions-{dev,prd}` に設定し直す**。CloudTrail の `AssumeRoleWithWebIdentity`（`errorCode=AccessDenied`）で、どのロールを assume しようとしたか分かる。

### 落とし穴 2: prd ロールに tfstate / リソース権限が無い (S3 403)
dev ロールは `AdministratorAccess` 付きだが、prd ロールを scoped policy のみにすると、CI の `Terraform Plan (prd)` が `tfstate` 読込で 403 になる。terraform は IAM ロールまで作るため scoped 化は事実上 admin 相当。
→ **prd ロールにも `AdministratorAccess` を attach**（`account/github_oidc.tf` の `github_actions_admin_prd`）。

### 落とし穴 3: RDS の engine_version をマイナーでピン留めすると create で落ちる
`engine_version = "16.6"` のようにマイナー固定すると、AWS が EOL で廃止したとき `InvalidParameterCombination: Cannot find version 16.6` で apply が落ちる（validate/plan は通る）。
→ **メジャー指定 `"16"` + `auto_minor_version_upgrade=true`**。

### 落とし穴 4: SG rule の description は ASCII のみ
`aws_security_group_rule` の `description` に日本語を入れると apply で `doesn't comply with restrictions` で落ちる（validate/plan は通る）。
→ description は英語(ASCII)。意図は隣の `#` コメントに書く。

### 落とし穴 5: Dockerfile の build は `turbo run build` を使う
`pnpm --filter <app> build` は app の `tsc` を直接実行し turbo を経由しないため、依存 `@repo/*` が未ビルドで `TS2307: Cannot find module '@repo/db'` になる（ローカルは既ビルド済みで再現しない／Docker で初めて出る）。
→ `RUN npx turbo run build --filter=<app>`（turbo.json の `dependsOn: ["^build", ...]` で依存を先にビルド）。

### 落とし穴 6: migration Dockerfile は packages/db に置く（欠落しやすい）
DB の schema / migrations は `@repo/db`（packages/db）にあるのに、migration の Dockerfile が `apps/api/Dockerfile.migration`（旧構成の名残）を参照していると、ファイル欠落で build が `failed to read dockerfile` で落ちる。
→ **`packages/db/Dockerfile.migration`** を使い、workflow の `-f` パスもそこに向ける。`CMD = pnpm --filter @repo/db db:migrate`（`migration.sql` と `online.sql` を、フォルダの順に適用する）。
→ **migration は単一スキーマ(@repo/db)を migrate するので、api/cron/worker いずれが触るテーブルも一括で反映される**（DB は1つ・スキーマは1つの共有設計）。

### 落とし穴 7: HTTPS は deploy より先に（ECS Blue/Green のルール紐付け）
**最大の落とし穴。** HTTP で先に deploy → 後から `domain_name` を設定して HTTPS 化、の順だと:
1. HTTP→HTTPS の apply で ALB リスナールールが**作り直され ARN が変わる**
2. ところが ECS サービスは**旧 HTTP ルールを参照したまま**（ECS ネイティブ Blue/Green は `production_listener_rule` を **in-place 変更できない**＝ update-service では効かない）
3. 以後の Blue/Green デプロイは「存在しない旧ルール」を操作し、新 HTTPS ルールは誰も直さず **503**

**回避**: [Phase 6](#phase-6-envprd-を-applyhttps-込みの最終形で) のとおり **最初から HTTPS の最終形で apply してから deploy** する。

**既に踏んでしまった場合の復旧**（ECS サービスを作り直して HTTPS ルールにバインドし直す）:
```bash
cd infra/terraform/aws/env/prd
terraform apply -replace="module.ecs_api.aws_ecs_service.this[0]"
# 数十秒のダウンあり（pre-launch なら許容）。新サービスが HTTPS ルールにバインドされ 200 に復旧
```
> ALB モジュールの production rule は `lifecycle { ignore_changes = [action] }`（重みは ECS/手動管理）。
> 一時しのぎなら `aws elbv2 modify-rule` で健全な TG へ重み 100 にする手もあるが、ECS は旧ルール参照のままなので**将来のデプロイがまた壊れる**。根本解決はサービス再作成。

### 落とし穴 8: 承認ゲートの二重化
`prd` 環境に Required reviewers を付けると、build/migrate/deploy/Plan すべてが毎回承認待ちになり、キャンセルした run も `reject-api`(environment=prd) で詰まってデッドロックする。
→ **`prd` 環境のゲートは外し、承認は `prd-api-approval`（api 本番切替）だけ**にする。

### 落とし穴 9: DB の TLS が pg で verify-full 扱いになり RDS で落ちる
`createDrizzleClient` / `drizzle-kit migrate` は、いずれも node-postgres（`pg`）で接続する。
DATABASE_URL が **`?sslmode=require`** だと、pg（pg-connection-string）が
これを **`verify-full` 扱い**にし、RDS の CA（公的 CA ではない自己署名チェーン）を弾いて
`self-signed certificate in certificate chain` で落ちる。

ハマりどころ:
- migration も pg で接続するので、デプロイでは migrate ステップで先に落ちる。
- api の shallow な `/health`（`{"status":"ok"}`）は DB を見ないので、**DB アクセスが壊れていても 200 を返してしまう**（気づきにくい）。

→ **`DATABASE_URL` を `?sslmode=no-verify`** にする（暗号化はするが CA 検証しない。RDS は VPC 内通信なので実用上のリスクは低い）。`seed-secrets.sh` がこの値で構築する。
secret を直して **api/worker を再デプロイ**（ECS は secret をタスク起動時に注入するため、既存タスクは再起動するまで旧 URL のまま）。
より厳格にするなら RDS CA を同梱して `verify-full` にする（`createDrizzleClient` の Pool に `ssl.ca` を渡す改修が必要・将来の hardening）。
