# apps/api

Express.js API サーバー（port 8080）。

## Commands

```bash
pnpm dev           # ホットリロード起動
pnpm test          # ローカル用（dotenvx で .env.local を復号して vitest run）。pnpm test test/controller/passage のように引数で絞り込める
pnpm test:ci       # CI 用（env は外部から渡す前提。migrate + vitest run）
pnpm test:watch    # 変更ファイルだけ再実行
pnpm test:coverage # カバレッジ計測（coverage/ に出力）
pnpm db:seed:sample-passages # 開発用のサンプル問題（公開 1・下書き 2）を dev DB に入れる。何度流してもよい（状態と内容が初期値に戻る）
```

テストランナーは Vitest。`describe` / `it` / `expect` / `vi` は `globals: true` で展開済みなので import 不要。

**api は `@repo/*` の package の `dist` を読む**（`@repo/grammar-content` は起動時に `dist/catalog.json` を読むので、build していないと起動もテストもできない）。初めてと、package・教材を変えた後は、起動とテストの前に `pnpm --filter "api^..." build` で api が依存する package を build する。

## レイヤード構成

`Router → Controller → Service → Repository → (Drizzle / Redis)`

| レイヤー | 場所 | 守ること |
| --- | --- | --- |
| Router | `src/routes/` | controllers は optional なオブジェクトで受け、存在する場合のみルート登録 |
| Controller | `src/controller/{feature}/` | API と 1 対 1。**try-catch を書かない**。`Result` は必ず `sendError` 経由で返す |
| Service | `src/service/` | `export const` のアロー関数。**戻り値は必ず `Promise<Result<T>>`** |
| Repository | interface は `src/repository/`、実装は `src/repository/drizzle/` `src/repository/redis/`（package の中身をメモリに持つものは `src/repository/content/`） | **service / controller は `src/repository` バレルから interface だけ import する**（実装ディレクトリから import しない）。**DB の repository を足すときは `test/repository/` に実 DB で検証するテストを加える** |
| Domain 型 | `@repo/domain` | 業務が決める形の型と、業務の判定・計算。`@repo/api-schema` にも Drizzle にも依存しない |

- **Service の Repository 引数は単一でも `repo: { xxxRepository }` のオブジェクトにまとめる**。将来 Repository が増えてもシグネチャを変えずに済むため
- **DI は `src/index.ts`** で Repository → Controller → Router の順に組み立てる。実装クラスを import してよいのはここと Controller インテグレーションテストだけ
- **トランザクション**: 抽象は `src/repository/transaction.ts`、実装は `src/repository/drizzle/transaction-runner.ts`。`TransactionContext` は不透明トークンなので、service から `tx` で直接クエリを書くことはできない（型エラーになる）
- **read replica**: `DATABASE_REPLICA_URL` があると、tx の外の読み取りは read replica に流れる。書き込みの直後・同時操作で書き込めなかった後の読み直しなど、replica の遅れが許されない読み取りは `ReadOptions`（`{ fromPrimary: true }`）を受ける Repository メソッドで primary から読む（`this._db.$primary` を使う。例: `ReadingAttemptRepository`）

## 行動イベントの送出

`@repo/events` の `EventTracker` を service の第 3 引数（`deps`）で受け取り、**操作が成功したときだけ**記録する。失敗を記録したい場合は別イベントにする（成功イベントに成否フラグを混ぜると集計時に事故る）。

- **送出は `await` しない。** `EventTracker.track()` の戻り値は `void` で、失敗は実装側が catch する
- **トランザクションを持つ service は、イベントをトランザクションの中で作って戻り値に入れ、`Result` が ok で戻った後（コミットの後）に送る。** トランザクションの中で送ると、後で巻き戻した活動のイベントが残るため。トランザクションの中で呼ぶ補助（`recordGrammarPathActivity`・`recordStreakRescue`）は、作ったイベントを戻り値の `events`（`PendingActivityEvents`）で返す
- **`userId` は、controller の `execute` で `req` を `AuthRequest`（`src/middleware/auth.ts`）として受け取り、`req.userId` を読む。** `PUBLIC_PATHS` に含まれるパスは未ログインでも呼べるため `undefined` になりうる。**匿名ユーザーは追跡しない方針**なので、その場合は送出をスキップする
- **auth middleware は公開パスでも optional 認証を行う。** トークンがあれば `req.userId` を埋め、無くても 401 にしない。早期 return すると公開パスで有効なトークンを渡しても userId が入らず、イベントが永久に記録されない
- `POST /api/events` は `PUBLIC_PATHS` に含めない（認証必須）。`userId` はボディから受け取らず server 側で解決する

## エラーハンドリング（Result 型）

`@repo/errors` の `Result<T>` を使う。**業務エラー（4xx）は値で返し、想定外エラー（DB 障害等）は throw する**、が原則。

- **Service**: 業務エラーは `return err(conflictError(...))`。想定外エラーは **catch せずそのまま伝播させる**
- **Controller**: **try-catch を書かない**。`if (!result.ok)` は必ず `sendError`（`src/lib/send-error.ts`）経由で返す。`res.status().json()` を直接書くとログを書き忘れるため
- Service から別 Service を呼ぶときも `ok` 判定し、そのまま re-return するか再解釈する（例: pre-condition の 404 を 400 に変換）
- **例外：ほかの service のトランザクションの中で呼ぶ補助（`recordGrammarPathActivity`・`recordStreakRescue`）は `Result` を返さない**。業務エラーが無く、失敗は throw して呼び出し側のトランザクションごと巻き戻すため（`Result` にしても呼び出し側は throw し直すだけになる）
- 原因が複数ある 400 は `badRequestError(message, details)` で `ApiErrorDetail[]`（`{ code, message, path }`）を付ける。`sendError` がレスポンスの `details` に含める（admin の問題の公開の条件の検査など。テストは `code` と `path` を検証し、`message` は検証しない）
- 想定外の throw / スキーマ違反は `src/middleware/unhandled-exception-handler.ts` が処理する（body を読めない → 400・413〈`express.json()` の上限の 100KB を超える〉・415〈対応しない charset・Content-Encoding〉、リクエストスキーマ違反 → 400、いずれも `warn`。レスポンススキーマ違反とその他 → 500 + `error`。レスポンスを送り始めた後の throw は `error` に残すだけで、送っている途中なら接続を切る）

try/catch を許容するのは次の 3 つだけ。

- **副次処理の意図的な握りつぶし**: 通知送信の失敗などメイン処理を成功扱いにしたい場合。`logger.warn` してから続行する
- **エラーを値に変換する必要がある場合**: `health-service` が個別のサービスチェック失敗を `status: "error"` に集約して必ず両方の status を返す、など
- **後始末をしてから throw し直す場合**: 外部への送信に失敗したときに、先に書いた状態を残さないため（`requestSourceCollection` が Queue に積めなかった収集の記録を `failed` にしてから throw する）。catch では後始末だけをして、エラーは必ず throw し直す

## テスト戦略

参考にする実装: `test/service/goal-service/`（ユニット）/ `test/controller/user/`（インテグレーション）。

- **Service はユニットテスト**（`vi.fn()` で Repository をモック、DB 不要）、**Controller はインテグレーションテスト**（`supertest` で HTTP レイヤーから検証）
- **`describe` を「正常系」「異常系」で必ず分類する**。トップレベルはテスト対象（関数名 / エンドポイント）にし、その直下に分類の `describe` を置く。異常系の抜け漏れに気付きやすくするため
- **テストは接続先の DB と Redis を空にする**（`test/controller/setup.ts` の `cleanupTestData` が `public` スキーマの全テーブルを TRUNCATE し、`cleanupTestRedis` が FLUSHDB する）。開発用のデータを消さないよう、`test/vitest.setup.ts` は `DATABASE_URL` の DB 名を `tech-english_test` に、`REDIS_URL` を DB 1 に、設定されていても置き換え、`cleanupTestData` は接続先の DB 名が `_test` で終わらなければ止まる。この置き換えと確認を外さない
- **自前インフラ（Postgres / Redis）はモックしない**。キー名・TTL・型変換・SQL の誤りは mock では検出できない。**実 Redis を `vi.fn()` で差し替えるのは禁止**。モックしてよいのは外部 SaaS（Google OAuth / S3 / 課金 API）だけ
- **エラーメッセージ等の文字列は assertion しない**。文言変更・i18n・ログ改善のたびに無関係なテストが落ちるため。Service は `Result` の構造（`ok` / `statusCode` / `type`）、Controller は HTTP ステータスとボディの存在のみ検証する
- **アサーションは最終状態まで含める**。呼び出し回数だけでなく DB / Redis の結果まで確認する
- **オブジェクトは一括 assertion にする**。API レスポンス（外部契約）は `toEqual` + `expect.any(...)`（フィールド増減で落ちる方が望ましい）、DB 行（内部状態）は `toMatchObject`
- **境界値テストは必須**（日付フィルタの境界、条件分岐の境界）
- **Service のテストで自作の Fake（`InMemoryXxxRepository` など）を使うのは、1 つのテストの中で状態の読み書きが何度も絡むときだけ**。`vi.mock()` はテストをモジュールのパスに結びつけるので使わない
- **Service のテストは、正常系・業務エラー（`Result` の err）・想定外の throw がそのまま伝わること（`rejects.toThrow`）・依存を正しい引数で呼んだことを確かめる**
- **Controller のテストは、ルートを登録した後に `attachUnhandledExceptionHandler(app)` を呼ぶ**。本番と同じく、リクエストのスキーマ違反を 400、レスポンスのスキーマ違反と想定外の throw を 500 に変えた状態で確かめるため
- **足したテストは、実装を壊すと落ちることを確かめる**。実装と同じ思い込みで書いたテストは、実装が間違っていても通るため
  - 壊す前に、作業中の変更をコミットしておく（戻すときに作業中の変更まで消さないため）
  - 足したテストが確かめている振る舞いごとに、実装を 1 か所だけ壊す（比べる演算子を `<` から `<=` に、Drizzle の `gt` を `gte` にする、返す値を変える、条件を 1 つ外す など）。同じ振る舞いを見るテストはまとめて 1 回でよい
  - `apps/api` で `pnpm test <足したテストのファイル>`（ルートからは `pnpm --filter api test <ファイル>`）を流し、落ちるのを見る。壊したのが `packages/*`・`domain/*` なら、流す前にその package を build し直す（api は package の `dist` を読む）
  - 落ちなければ、テストがその振る舞いを確かめていない。テストを直す（境界ちょうどの値を作る、時刻を固定する など）か、確かめていない振る舞いとして PR に書く
  - 戻したら `git status` で差分が無いことを確かめる（package を壊したときは build し直す）
  - 壊した箇所と落ちたテストは PR に書く（本文か、本文からリンクした動作確認のコメント）
  - 不具合を直す PR では、直す前のコードで落ちるのを見たテストに限り、それで代えてよい（直す前から通るテストは壊して確かめる）。代えたときも、直す前に落ちたことを PR に書く

## Admin API 設計方針

admin（`apps/admin`）のサーバー側だけが呼ぶ API。一般ユーザーの API と認証を完全に分ける。

- すべて `/api/admin/` 配下に置き、`src/routes/admin-router.ts` にマッピングする。コントローラーはリソースごとに `controllers.source` / `controllers.passage` のようにネストして渡し、既存の router と同じく渡されたものだけを登録する
- **`/api/admin` の下のルートは必ず admin-router に足す**（別の router に足すと admin の認証を通らない）
- **認証は Bearer の admin の JWT**。admin は `admins` テーブル（`users` とは別。事前登録制）で、トークンは admin 専用の鍵（`JWT_ADMIN_ACCESS_SECRET` / `JWT_ADMIN_REFRESH_SECRET`）で署名し、payload は `{ adminId }`（発行・検証は `src/lib/admin-jwt.ts`）。refresh の jti は Redis の `admin_refresh_token:{jti}`（猶予は `admin_refresh_token_rotated:{jti}`）
- **`adminAuthMiddleware`（`src/middleware/admin-auth.ts`）は全体ではなく `/api/admin` の mount の中に置く**。`src/index.ts` とテストは `mountAdminApi`（`src/routes/admin-router.ts`）で mount する。Express 5 の mount と Router は大文字小文字を区別しないので、全体に適用して文字列で比べると `/API/Admin/...` が判定をすり抜ける。一般ユーザーの `authMiddleware` は `/api/admin` を見ない
- admin の access token を求めないパスは `ADMIN_PUBLIC_PATHS`（`src/const/index.ts`。mount からの相対で、完全一致で比べる。google / refresh / logout と、production 以外の dev-login）
- Controller は `src/controller/admin/{resource}/{action}.ts`。Service は `src/service/{source,admin-passage,admin-stats,admin-user,url-import}-service.ts` と、認証の `admin-auth-service.ts`（Google・dev ログイン）・`admin-service.ts`（`GET /api/admin/me`）。ユーザー向けと同じ Repository を使う（ダッシュボードの集計だけは admin 専用の `AdminStatsRepository`。生の SQL で Postgres をその場で集計する）
- admin の refresh / logout は一般ユーザーの `service.auth.refreshTokens` / `service.auth.logout` に admin 用の Repository・検証関数・発行関数を渡す。`refreshTokens` は持ち主を `tokenOwnerRepository` で確かめるので、admin は `adminRepository` を渡す（`admins` から消された admin の refresh token は 401）
- ユーザー管理（`/api/admin/user/*`）はマイページの Service を使い回す。マイページの Service はユーザーが居ないと 401 を返すので、admin の Service（`admin-user-service.ts`）が先に存在を確かめて 404 にする
- **ソースの登録・更新**：登録の GitHub の `license_url` はそのリポジトリのファイルの URL でなければ 400（api-schema の `validateCreateSourceInput`）。サイトのソースはローカルでだけ受け付け（`SourceWritePolicy` を `src/index.ts` が `NODE_ENV` から作って Controller に渡す）、常に無効で保存する。更新（`PUT /api/admin/source/:id`）は編集で変えられる項目だけを受け（`SourceUpdateInput`）、取得元・種別・GitHub のライセンスは送られても捨てる。公開ページの URL 規則は登録でも更新でも受けない（DB に値があるソースの出典のリンクにだけ使う）。種別は登録で送られなければ `docs` にする（admin の画面に欄は無く、Server Action が既定値を入れて送る）
- **URL からの登録の初期値**：`GET /api/admin/source/suggestion?fetch_type=&url=` は登録の画面（GitHub / サイト）の取得方法で、URL を `src/lib/source-url.ts` で解釈する。GitHub は `GitHubRepositoryClient`（`src/client/github-repository.ts`）で default branch とライセンスを取って、登録のフォームの初期値を返す。登録の検証はしない（`POST /api/admin/source` が行う）。読めない理由は 400 の `details[0].code`（`SOURCE_SUGGESTION_ERROR_CODES`。サイトの画面の GitHub の URL は `github_url`）。トップの URL は `findDocumentsDirectory`（`src/lib/source-document-path.ts`）でドキュメントのディレクトリを推定し、ディレクトリの URL にも既定の除外パス（`buildDefaultExcludeGlobs`）を付ける。対象パスとその親にトップと blob SHA の違う `LICENSE` があれば `conflict_url` を返す（admin が登録を止める）。GitHub の判定が使えないリポジトリは `src/const/document-repository.ts` の確認済みの一覧で決める（足すときはライセンスの原文を読む）
- **今すぐ収集**：`POST /api/admin/source/:id/collection-runs` は収集の実行の記録（`source_collection_runs`）を `queued` で作ってから `collect-source` の Queue に積み、202 を返す（収集は worker）。同じソースの収集中は部分 unique index の違反で 409。30 分を過ぎても収集中のままの記録は、一覧・詳細を読む・依頼するときに `failed` にする。worker の無い環境は `SOURCE_COLLECTION_TYPE=none` で Controller を作らない（404）
- **ソースの削除**：`DELETE /api/admin/source/:id` はソースを、公開中の問題と解答の記録も含めて物理削除する。収集中のソースは 409。判定と削除は `SourceRepository.deleteWithContent` の 1 トランザクションで、`sources` と `passages` の行をロックして行う。`passage_audios` と `audio_synthesis_usages` の行は残す（mp3 は `generate:audio` が消す。課金の記録は月の上限に使う）
- スキーマは `@repo/api-schema` の `admin/` に集約。既存と同一なら re-export し、Admin 固有のレスポンスが必要になった時点で新規定義する
- **admin の登録**: `pnpm --filter @repo/db admin:create --email <email>`。dev / min / prd は GitHub Actions の「Admin Create」（`docs/deploy/prd.md`）。ローカルは seed で `admin@dev.local` が入り、`POST /api/admin/auth/dev-login` でログインできる（dev-login は `@dev.local` の admin しか受け付けない）

## 環境変数

`src/env.ts` に Zod スキーマをインラインで定義し、import 時に `safeParse` → 失敗なら `process.exit(1)`。値は `.env.local` に置き dotenvx で暗号化して git にコミットする（復号鍵は root の `.env.keys`）。

```bash
# 値の追加・変更は手書きせず dotenvx を使う。プロジェクトルートで実行する（理由はルートの README.md の「env は dotenvx で管理する」）
npx dotenvx set KEY "value" -f apps/api/.env.local
```

`JWT_ADMIN_ACCESS_SECRET` / `JWT_ADMIN_REFRESH_SECRET`（必須・32 文字以上）は admin の JWT の鍵。`openssl rand -hex 32` などで作る。**JWT の鍵 4 つ（`JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` / `JWT_ADMIN_ACCESS_SECRET` / `JWT_ADMIN_REFRESH_SECRET`）は別の値にする**（同じ値があれば `src/env.ts` が起動を止める）。

`GITHUB_LICENSE_TOKEN`（任意）は admin のソース登録で GitHub（リポジトリの default branch・ライセンスの検出）を呼ぶときに使う。未設定でも動くが、GitHub の rate limit（60 回 / 時）が低くなる。名前は各環境の secret の登録（`scripts/deploy/seed-secrets.sh`）に合わせて変えない。

OpenTelemetry の env（`OTEL_EXPORTER_OTLP_ENDPOINT`・`OTEL_SDK_DISABLED`・`TELEMETRY_LOG_LEVEL`。どれも任意で、endpoint が無ければ SDK を起動しない）は [`packages/otel/README.md`](../../packages/otel/README.md#設定env)。

`COLLECT_WEB_CONTACT_URL`（任意）は admin の URL の取り込みでサイトに送る User-Agent に入れるサービスのトップの URL（`TechEnglishBot/1.0 (+{url})`）。未設定なら `FRONTEND_URL`（web のトップ）を使うので、ふつうは設定しなくてよい。

決済（Stripe）の env：`STRIPE_SECRET_KEY`・`STRIPE_WEBHOOK_SECRET`・`STRIPE_PRICE_ID_MONTHLY`・`STRIPE_PRICE_ID_YEARLY` は 4 つとも入れるか、4 つとも入れない（一部だけなら `src/env.ts` が起動を止める）。入れない環境（CI など）では決済の API（`/api/billing/*`）だけが 503 を返し、ほかは動く。production 以外ではテスト環境の鍵（`sk_test_` / `rk_test_`）だけを受ける。`.env.local` には Stripe の sandbox の値が入っていて、`STRIPE_WEBHOOK_SECRET` は Stripe CLI の署名の鍵なので、手元で webhook を受けるときは `stripe listen --api-key <STRIPE_SECRET_KEY> --events checkout.session.completed,customer.subscription.created,customer.subscription.updated,customer.subscription.deleted,invoice.paid,invoice.payment_failed --forward-to localhost:<api のポート>/api/billing/webhook` を動かしておく。`stripe listen` は 1 つだけ動かす（ユーザーの ID が同じ DB の写しが 2 つの api で同じイベントを受けると、両方に購読が書かれる）。署名の鍵が変わったら（api が webhook に 400 を返す）、`stripe listen --print-secret` で取り直して `dotenvx set` で入れ直し、api を起動し直す（起動中の api は起動したときの鍵のまま）。Stripe の API はテストでモックする（webhook の署名の検証だけは本物で、`test/fixture/stripe-billing.ts` が署名を作る）。

読み上げの音声の env:

| 変数 | 既定 | 説明 |
| --- | --- | --- |
| `AUDIO_PUBLIC_URL_BASE` | なし（任意の URL。空文字は未設定と同じ） | `GET /api/attempt/:id/audio` が返す mp3 の URL の base（マニフェストのキーとつなぐ）。本番は CloudFront の URL。未設定なら、開発では `http://localhost:${PORT}/media`、`production` では null（音声 API は `pending` を返し、起動時に warn。infra より先に出しても起動は止めない）。mobile の実機で確かめるときは `http://<PC の LAN の IP>:8080/media` |
| `AUDIO_STORAGE_LOCAL_DIR` | `../../.storage/audio` | `/media` の配信元（`apps/api` からの相対。cron の `generate:audio` の保存先と同じリポジトリ直下の `.storage/audio/`） |

**`/media/*` は開発環境だけ**の配信（cron が書いた mp3。本番は S3 + CloudFront）。dev-login と同じくガードを 1 か所に集めない：`src/index.ts` は `production` で `/media` の router（`mediaRouter`）を登録せず、`DEV_ONLY_PUBLIC_PATHS`（`<audio>` は Authorization ヘッダを付けられないので認証の対象外にする）も `production` では `/media` を含めず、`src/routes/media-router.ts` も先頭で `production` なら 404 にする。Range のリクエストが続くので `apiRateLimiter` より前に登録し、helmet の `Cross-Origin-Resource-Policy` はこの router だけ `cross-origin` に上書きする（別オリジンの web の `<audio>` が読めるように）。

## サイトのページの取得（`src/client/web-page/`）

admin の URL の取り込み（`POST /api/admin/url-import`・`/preview`）は **ローカルだけ**（`src/index.ts` は production で Controller を作らないので、ルートが登録されず 404）。`src/client/page-fetcher.ts` が、`src/client/web-page/` でページを取得し、`@repo/passage-extractor` で本文候補に切り分ける（切り分けの規則は worker の収集と同じ。worker はサイトを収集しない）。

- サイトの取得（`WebPageClient`）は api だけが使うので、package にせず api の client に置く（ルートの `CLAUDE.md` の「packages/ の決まり」）。robots.txt・取得先の制限（SSRF 対策。`safe-lookup.ts` が名前解決したアドレスを接続のときに検査する）・リクエストの間隔・HTML の大きさの上限は `web-page-client.ts` と `const.ts`。User-Agent と robots.txt で照らす名前は `@repo/domain`
- fetch はグローバルではなく undici のもの（npm の undici の `Agent` をグローバルの fetch に渡すと版の違いで動かないことがあるため）。undici は `engines` の下限（Node 22.15）で動く v7 に固定している（v8 は Node 22.19 以上が必要）
- `@repo/passage-extractor`（jsdom）と `web-page/`（undici）は、`page-fetcher.ts` の中で使うときに `import()` で読む。重く、ほかの API のコールドスタートを遅くしないため。service・Repository は型だけを import する
- `@repo/passage-extractor` は CommonJS で、ESM だけで配布されている unified などを Node の `require(esm)` で読むので、**Node 20.19 以上**が要る（Docker は `node:26-slim`）。vitest と tsx はこの経路を通らないので、Node のバージョンか `@repo/otel` の計装を変えるときは、ビルドした dist で読めることを、OTel の SDK を起動した状態（`--require ./dist/instrumentation.js` と `OTEL_EXPORTER_OTLP_ENDPOINT`。計装が `require` を差し替える）でも確かめる
- 取得は始めてから 15 秒で打ち切る（Lambda のタイムアウトの 29 秒に、抽出・DB・コールドスタートの分を残して収めるため）。期限・Crawl-delay の上限・リクエストの間隔は `page-fetcher.ts` の定数
- 取得・抽出したページは Redis（`url_import_page:*`、10 分）に置き、確認と保存で使い回す（`IoRedisUrlImportPageCacheRepository`）。キャッシュの読み書きに失敗しても取得して進める
- テストは実在のサイトにリクエストを送らない（`fetch`・`sleep`・`now` を差し替える。`localhost` を名前解決で弾くテストだけは実物の undici を使い、外部には接続しない）

## レート制限

`apiRateLimiter`（`src/middleware/rate-limit.ts`）が API 全体に 1 分 300 回の上限をかける（in-memory でインスタンス単位）。`/api/health` と開発用の `/media` は limiter より前に登録して対象外にする。

- **数え方**: Authorization の Bearer の access token を検証できれば `user:<userId>`、`POST /api/auth/refresh` は body の refresh token を検証できればそのユーザー、どちらも無い・検証できなければ `ip:<IP>`。検証は `lib/jwt.ts` で署名と期限を見るだけで、DB / Redis は引かない
- **理由**: web の Server Component・Route Handler・proxy からの呼び出しはすべて web サーバーの IP から来るため、IP だけで数えると全ユーザーで上限を分け合ってしまう。token の無い・検証できないリクエストは IP で数え、総当たりへの備えは弱めない
- **IP**: web のサーバーが `x-web-client-ip`（利用者の IP）と `x-web-client-ip-secret`（`WEB_CLIENT_IP_SECRET`）を付けて呼び、秘密が合えばその IP、無い・違う・IP として読めなければ接続元の `req.ip`（`trust proxy` 1 で X-Forwarded-For の末尾）。秘密が違うときは warn（`Web client IP secret mismatch`）を残す。web は Vercel が入れる `x-vercel-forwarded-for` が 1 つの IP のときだけ渡す。`WEB_CLIENT_IP_SECRET` の無い環境（手元の開発）は header を見ず、ログインしていない人の web 経由の呼び出しは web のサーバーの IP の 1 つの枠で数える。mobile は api を直接呼ぶので `req.ip` が利用者の IP
- **`req.ip` の出所**: `dev`・`prd` は ALB が既定（`routing.http.xff_header_processing.mode` = append）で X-Forwarded-For の末尾に接続元を足すので、末尾は利用者が偽れない。`min` の API Gateway（HTTP API）も末尾に接続元を足すと見ているが、AWS の公式の説明には無く確かめていない（足していなければ、利用者が送った X-Forwarded-For の末尾になり偽れる）。確かめ方：`min` に `X-Forwarded-For: 192.0.2.1` を付けて api を 1 回呼び、CloudWatch で api の `API Request Received` の `ip` が 192.0.2.1 でなく、API Gateway のアクセスログの `ip`（`$context.identity.sourceIp`）と同じかを見る
- admin の API（`/api/admin/*`）のトークンは一般ユーザーの鍵では検証できないので、admin のサーバーの IP で数える（管理者は 1〜2 人なので 1 分 300 回で足りる）
- refresh の body を読むので **`express.json()` より後に登録する**
- IPv6 はアドレスごとに数える（express-rate-limit 7.x の既定と同じ。サブネットでまとめる `ipKeyGenerator` は 8.x から）

## 新エンドポイント追加の手順

1. `@repo/api-schema` にスキーマを定義（命名規則は `domain/api-schema/CLAUDE.md`）
2. Domain 型 → Repository → Service → Controller → Router の順に実装
3. `src/index.ts` の DI 組み立てに追加
4. Service のユニットテストと Controller のインテグレーションテストを書く
5. `src/controller/README.md` の一覧に足す（パス・認証・役割を変える・消すときも、同じ PR で直す）
