import { resolve } from "node:path"

import cors from "cors"
import express from "express"
import helmet from "helmet"

import { createDrizzleClient } from "@repo/db"
import { convertThrownValueToError } from "@repo/errors"
import { createEventTracker } from "@repo/events"
import { loadGrammarCatalog } from "@repo/grammar-content"
import { logger } from "@repo/logger"
import { shutdownTelemetry } from "@repo/otel"
import { COLLECT_SOURCE_QUEUE_NAME, type CollectSourceJobData, createJobQueue, type QueueConnection, TRACK_EVENT_QUEUE_NAME } from "@repo/queue"
import { createRedisClient } from "@repo/redis"

import { GitHubOAuthClient } from "./client/github-oauth"
import { GitHubRepositoryClient } from "./client/github-repository"
import { GoogleOAuthClient } from "./client/google-oauth"
import { PageFetcher } from "./client/page-fetcher"
import { StripeBillingClient } from "./client/stripe-billing"
import { STRIPE_WEBHOOK_PATH } from "./const"
import { AdminAuthDevLoginController } from "./controller/admin/auth/dev-login"
import { AdminAuthGoogleController } from "./controller/admin/auth/google"
import { AdminAuthLogoutController } from "./controller/admin/auth/logout"
import { AdminAuthRefreshController } from "./controller/admin/auth/refresh"
import { AdminMeGetController } from "./controller/admin/me/get"
import { AdminPassageDetailController } from "./controller/admin/passage/detail"
import { AdminPassageListController } from "./controller/admin/passage/list"
import { AdminPassagePublishController } from "./controller/admin/passage/publish"
import { AdminPassageRegenerateController } from "./controller/admin/passage/regenerate"
import { AdminPassageRegenerateAudioController } from "./controller/admin/passage/regenerate-audio"
import { AdminPassageRejectController } from "./controller/admin/passage/reject"
import { AdminPassageResolveAttentionController } from "./controller/admin/passage/resolve-attention"
import { AdminPassageRestoreController } from "./controller/admin/passage/restore"
import { AdminPassageRetryAudioController } from "./controller/admin/passage/retry-audio"
import { AdminPassageUnpublishController } from "./controller/admin/passage/unpublish"
import { AdminPassageUpdateController } from "./controller/admin/passage/update"
import { AdminSourceCollectController } from "./controller/admin/source/collect"
import { AdminSourceCreateController } from "./controller/admin/source/create"
import { AdminSourceDeleteController } from "./controller/admin/source/delete"
import { AdminSourceDetailController } from "./controller/admin/source/detail"
import { AdminSourceListController } from "./controller/admin/source/list"
import { AdminSourceSuggestController } from "./controller/admin/source/suggest"
import { AdminSourceUpdateController } from "./controller/admin/source/update"
import { AdminStatsOverviewController } from "./controller/admin/stats/overview"
import { AdminPassageStatsDetailController } from "./controller/admin/stats/passage-detail"
import { AdminPassageStatsListController } from "./controller/admin/stats/passage-list"
import { AdminTagCreateController } from "./controller/admin/tag/create"
import { AdminTagDeleteController } from "./controller/admin/tag/delete"
import { AdminTagListController } from "./controller/admin/tag/list"
import { AdminTagUpdateController } from "./controller/admin/tag/update"
import { AdminUrlImportCreateController } from "./controller/admin/url-import/create"
import { AdminUrlImportPreviewController } from "./controller/admin/url-import/preview"
import { AdminUserAttemptsController } from "./controller/admin/user/attempts"
import { AdminUserCalendarController } from "./controller/admin/user/calendar"
import { AdminUserDetailController } from "./controller/admin/user/detail"
import { AdminUserListController } from "./controller/admin/user/list"
import { AttemptAudioController } from "./controller/attempt/audio"
import { AttemptDetailController } from "./controller/attempt/detail"
import { AttemptInProgressListController } from "./controller/attempt/in-progress"
import { AttemptStartController } from "./controller/attempt/start"
import { AttemptSubmitController } from "./controller/attempt/submit"
import { AuthDevLoginController } from "./controller/auth/dev-login"
import { AuthGitHubController } from "./controller/auth/github"
import { AuthGoogleController } from "./controller/auth/google"
import { AuthLogoutController } from "./controller/auth/logout"
import { AuthRefreshController } from "./controller/auth/refresh"
import { BillingCheckoutSessionController } from "./controller/billing/checkout-session"
import { BillingGetCheckoutSessionController } from "./controller/billing/get-checkout-session"
import { BillingPortalSessionController } from "./controller/billing/portal-session"
import { BillingWebhookController } from "./controller/billing/webhook"
import { DictionaryLookupController } from "./controller/dictionary/lookup"
import { EventCreateController } from "./controller/event/create"
import { GrammarCatalogController } from "./controller/grammar/catalog"
import { GrammarSectionController } from "./controller/grammar/section"
import { GrammarTestController } from "./controller/grammar/test"
import { GrammarAnswerController } from "./controller/grammar-progress/answer"
import { GrammarCompleteController } from "./controller/grammar-progress/complete"
import { GrammarProgressListController } from "./controller/grammar-progress/list"
import { GrammarSectionProgressController } from "./controller/grammar-progress/section"
import { GrammarTestGetController } from "./controller/grammar-progress/test-get"
import { GrammarTestSubmitController } from "./controller/grammar-progress/test-submit"
import { HealthLivenessController } from "./controller/health/liveness"
import { HealthReadinessController } from "./controller/health/readiness"
import { PassageDetailController } from "./controller/passage/detail"
import { PassageListController } from "./controller/passage/list"
import { PassageRandomController } from "./controller/passage/random"
import { PathCelebrateController } from "./controller/path/celebrate"
import { PathGetController } from "./controller/path/get"
import { TrialGradeController } from "./controller/trial/grade"
import { TrialPassageController } from "./controller/trial/passage"
import { UserAnalyticsController } from "./controller/user/analytics"
import { UserAttemptsController } from "./controller/user/attempts"
import { UserCalendarController } from "./controller/user/calendar"
import { UserDeleteController } from "./controller/user/delete"
import { UserGetController } from "./controller/user/get"
import { UserGetGoalController } from "./controller/user/get-goal"
import { UserGetPlanController } from "./controller/user/get-plan"
import { UserGetReminderController } from "./controller/user/get-reminder"
import { UserHistoryController } from "./controller/user/history"
import { UserProgressController } from "./controller/user/progress"
import { UserPutGoalController } from "./controller/user/put-goal"
import { UserPutReminderController } from "./controller/user/put-reminder"
import { UserStatsController } from "./controller/user/stats"
import { UserUpdateController } from "./controller/user/update"
import { VocabularyReviewController } from "./controller/vocabulary/review"
import { VocabularySessionController } from "./controller/vocabulary/session"
import { VocabularySummaryController } from "./controller/vocabulary/summary"
import { VocabularyWordsController } from "./controller/vocabulary/words"
import { env } from "./env"
import { resolveAudioPublicUrlBase } from "./lib/passage-audio"
import { authMiddleware } from "./middleware/auth"
import { flushEventsBeforeResponse } from "./middleware/flush-events"
import { apiRateLimiter } from "./middleware/rate-limit"
import { logRequest } from "./middleware/request-logger"
import { unhandledExceptionHandler } from "./middleware/unhandled-exception-handler"
import { PackageGrammarContentRepository } from "./repository/content/grammar-content-repository"
import {
  DrizzleAdminRepository,
  DrizzleAdminStatsRepository,
  DrizzleAuthAccountRepository,
  DrizzleDatabaseHealthRepository,
  DrizzleDictionaryRepository,
  DrizzleGrammarProgressRepository,
  DrizzleLearningPathRepository,
  DrizzleLearningRecordRepository,
  DrizzlePassageAudioRepository,
  DrizzlePassageRepository,
  DrizzleReadingAttemptRepository,
  DrizzleReminderSettingRepository,
  DrizzleSourceCollectionRunRepository,
  DrizzleSourceRepository,
  DrizzleStreakRescueRepository,
  DrizzleStripeCustomerRepository,
  DrizzleStripeWebhookEventRepository,
  DrizzleTagRepository,
  DrizzleTransactionRunner,
  DrizzleUrlImportRepository,
  DrizzleUserGoalRepository,
  DrizzleUserPlanChangeRepository,
  DrizzleUserRepository,
  DrizzleUserSubscriptionRepository,
  DrizzleVocabularyRepository,
  DrizzleWeeklyMissionRepository,
  DrizzleWordAudioRepository,
} from "./repository/drizzle"
import { IoRedisHealthRepository, IoRedisRefreshTokenRepository, IoRedisUrlImportPageCacheRepository } from "./repository/redis"
import { adminRouter, mountAdminApi } from "./routes/admin-router"
import { attemptRouter } from "./routes/attempt-router"
import { authRouter } from "./routes/auth-router"
import { billingRouter, mountStripeWebhook } from "./routes/billing-router"
import { dictionaryRouter } from "./routes/dictionary-router"
import { eventRouter } from "./routes/event-router"
import { grammarProgressRouter } from "./routes/grammar-progress-router"
import { grammarRouter } from "./routes/grammar-router"
import { healthRouter } from "./routes/health-router"
import { mediaRouter } from "./routes/media-router"
import { passageRouter } from "./routes/passage-router"
import { pathRouter } from "./routes/path-router"
import { mountTrialApi, trialRouter } from "./routes/trial-router"
import { userRouter } from "./routes/user-router"
import { vocabularyRouter } from "./routes/vocabulary-router"

const db = createDrizzleClient({
  onError: (error) => {
    logger.error("db idle client error", error)
  },
  replicaUrl: env.DATABASE_REPLICA_URL,
  url: env.DATABASE_URL,
})
const redis = createRedisClient({
  onError: (error) => {
    // Redis には refresh token と queue を載せているので、接続の障害は error で残す
    logger.error("redis connection error", error)
  },
  url: env.REDIS_URL,
})
const queueConnection: QueueConnection = { redis, type: "bullmq" }

const userRepository = new DrizzleUserRepository(db)
const authAccountRepository = new DrizzleAuthAccountRepository(db)
const transactionRunner = new DrizzleTransactionRunner(db)
const sourceRepository = new DrizzleSourceRepository(db)
const sourceCollectionRunRepository = new DrizzleSourceCollectionRunRepository(db)
const tagRepository = new DrizzleTagRepository(db)
const passageRepository = new DrizzlePassageRepository(db)
const readingAttemptRepository = new DrizzleReadingAttemptRepository(db)
const passageAudioRepository = new DrizzlePassageAudioRepository(db)
const dictionaryRepository = new DrizzleDictionaryRepository(db)
const learningRecordRepository = new DrizzleLearningRecordRepository(db)
const streakRescueRepository = new DrizzleStreakRescueRepository(db)
const grammarProgressRepository = new DrizzleGrammarProgressRepository(db)
const learningPathRepository = new DrizzleLearningPathRepository(db)
const userGoalRepository = new DrizzleUserGoalRepository(db)
const userSubscriptionRepository = new DrizzleUserSubscriptionRepository(db)
const userPlanChangeRepository = new DrizzleUserPlanChangeRepository(db)
const stripeCustomerRepository = new DrizzleStripeCustomerRepository(db)
const stripeWebhookEventRepository = new DrizzleStripeWebhookEventRepository(db)
const reminderSettingRepository = new DrizzleReminderSettingRepository(db)
const vocabularyRepository = new DrizzleVocabularyRepository(db)
const weeklyMissionRepository = new DrizzleWeeklyMissionRepository(db)
const wordAudioRepository = new DrizzleWordAudioRepository(db)
const adminStatsRepository = new DrizzleAdminStatsRepository(db)
const urlImportRepository = new DrizzleUrlImportRepository(db)
const urlImportPageCacheRepository = new IoRedisUrlImportPageCacheRepository(redis)
const adminRepository = new DrizzleAdminRepository(db)
const adminRefreshTokenRepository = new IoRedisRefreshTokenRepository(redis, "admin_refresh_token")
const databaseHealthRepository = new DrizzleDatabaseHealthRepository(db)
const redisHealthRepository = new IoRedisHealthRepository(redis)
const refreshTokenRepository = new IoRedisRefreshTokenRepository(redis)
const grammarCatalog = loadGrammarCatalog()
const grammarIncludeDrafts = env.GRAMMAR_SHOW_DRAFTS ?? env.NODE_ENV !== "production"
const grammarContentRepository = new PackageGrammarContentRepository({ catalog: grammarCatalog, includeDrafts: grammarIncludeDrafts })
const grammarChapters = grammarCatalog.parts.flatMap((part) => part.chapters)
// 本番で下書きの章が出ていないかを、起動のログで確かめられるようにする
logger.info("Grammar content loaded", {
  chapterCount: grammarChapters.length,
  includeDrafts: grammarIncludeDrafts,
  publishedChapterCount: grammarChapters.filter((chapter) => chapter.status === "published").length,
})

const gitHubOAuthClient = new GitHubOAuthClient(env.GITHUB_OAUTH_CLIENT_ID, env.GITHUB_OAUTH_CLIENT_SECRET)
const googleOAuthClient = new GoogleOAuthClient(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET)
const githubRepositoryClient = new GitHubRepositoryClient(env.GITHUB_LICENSE_TOKEN)
/**
 * どの環境でも設定してある FRONTEND_URL（web のトップ）を連絡先の URL の既定にして、api の実行環境に env を足さずに済ませる
 */
const pageFetcher = new PageFetcher(env.COLLECT_WEB_CONTACT_URL ?? env.FRONTEND_URL)
/**
 * Stripe の env が無い環境（手元・CI）でも起動し、決済の API だけが 503 を返す
 */
const stripeBillingClient = env.STRIPE_SECRET_KEY !== undefined
  && env.STRIPE_WEBHOOK_SECRET !== undefined
  && env.STRIPE_PRICE_ID_MONTHLY !== undefined
  && env.STRIPE_PRICE_ID_YEARLY !== undefined
  ? new StripeBillingClient({
    priceIds: { month: env.STRIPE_PRICE_ID_MONTHLY, year: env.STRIPE_PRICE_ID_YEARLY },
    secretKey: env.STRIPE_SECRET_KEY,
    webhookSecret: env.STRIPE_WEBHOOK_SECRET,
  })
  : null
if (stripeBillingClient === null) {
  logger.warn("Stripe is not configured; billing API returns 503")
}

const audioPublicUrlBase = resolveAudioPublicUrlBase({
  audioPublicUrlBase: env.AUDIO_PUBLIC_URL_BASE,
  nodeEnv: env.NODE_ENV,
  port: env.PORT,
})
if (audioPublicUrlBase === null) {
  logger.warn("AUDIO_PUBLIC_URL_BASE is not set; read-aloud audio is reported as pending")
}

const eventTracker = env.EVENT_TRACKER_TYPE === "none"
  ? createEventTracker({ type: "none" })
  : createEventTracker({
    queue: createJobQueue({ ...queueConnection, queueName: TRACK_EVENT_QUEUE_NAME }),
    type: "queue",
  })

const healthLivenessController = new HealthLivenessController()
const healthReadinessController = new HealthReadinessController({ databaseHealthRepository, redisHealthRepository })

const authGitHubController = new AuthGitHubController(
  { authAccountRepository, refreshTokenRepository, transactionRunner, userRepository },
  { eventTracker, gitHubOAuthClient },
)
const authGoogleController = new AuthGoogleController(
  { authAccountRepository, refreshTokenRepository, transactionRunner, userRepository },
  { eventTracker, googleOAuthClient },
)
const authRefreshController = new AuthRefreshController({ refreshTokenRepository, tokenOwnerRepository: userRepository })
const authLogoutController = new AuthLogoutController({ refreshTokenRepository })

const userDeleteController = new UserDeleteController(
  { refreshTokenRepository, stripeCustomerRepository, transactionRunner, userRepository },
  { stripeBillingClient },
)
const userGetController = new UserGetController({ userRepository })
const userUpdateController = new UserUpdateController({ userRepository })

const userAttemptsController = new UserAttemptsController({ learningRecordRepository, userRepository })
const userCalendarController = new UserCalendarController({ learningRecordRepository, userGoalRepository, userRepository })
const userHistoryController = new UserHistoryController({ grammarContentRepository, learningRecordRepository, userRepository })

const planPromoProUntil = env.PLAN_PROMO_PRO_UNTIL === undefined ? null : new Date(env.PLAN_PROMO_PRO_UNTIL)
const userStatsController = new UserStatsController(
  {
    grammarContentRepository,
    grammarProgressRepository,
    learningRecordRepository,
    streakRescueRepository,
    userGoalRepository,
    userRepository,
    userSubscriptionRepository,
    weeklyMissionRepository,
  },
  { promoProUntil: planPromoProUntil },
)

const userGetGoalController = new UserGetGoalController({ userGoalRepository })
const userPutGoalController = new UserPutGoalController({ userGoalRepository, userRepository })

const userGetPlanController = new UserGetPlanController(
  { readingAttemptRepository, stripeCustomerRepository, userRepository, userSubscriptionRepository },
  { isBillingEnabled: stripeBillingClient !== null, promoProUntil: planPromoProUntil },
)

const billingCheckoutSessionController = new BillingCheckoutSessionController(
  { stripeCustomerRepository, transactionRunner, userRepository, userSubscriptionRepository },
  { frontendUrl: env.FRONTEND_URL, promoProUntil: planPromoProUntil, stripeBillingClient },
)
const billingGetCheckoutSessionController = new BillingGetCheckoutSessionController({ stripeCustomerRepository }, { stripeBillingClient })
const billingPortalSessionController = new BillingPortalSessionController(
  { stripeCustomerRepository },
  { frontendUrl: env.FRONTEND_URL, stripeBillingClient },
)
const billingWebhookController = new BillingWebhookController(
  {
    stripeCustomerRepository,
    stripeWebhookEventRepository,
    transactionRunner,
    userPlanChangeRepository,
    userRepository,
    userSubscriptionRepository,
  },
  { stripeBillingClient },
)

const userProgressController = new UserProgressController(
  {
    grammarContentRepository,
    grammarProgressRepository,
    learningRecordRepository,
    userGoalRepository,
    userRepository,
    userSubscriptionRepository,
    vocabularyRepository,
  },
  { promoProUntil: planPromoProUntil },
)

const userAnalyticsController = new UserAnalyticsController(
  { learningRecordRepository, userRepository, userSubscriptionRepository },
  { promoProUntil: planPromoProUntil },
)

const userGetReminderController = new UserGetReminderController({ reminderSettingRepository })
const userPutReminderController = new UserPutReminderController({ reminderSettingRepository, userRepository })

const authDevLoginController = process.env.NODE_ENV !== "production"
  ? new AuthDevLoginController({ refreshTokenRepository, userRepository })
  : undefined

const eventCreateController = new EventCreateController({ eventTracker })

const adminAuthDevLoginController = process.env.NODE_ENV !== "production"
  ? new AdminAuthDevLoginController({ adminRepository, refreshTokenRepository: adminRefreshTokenRepository })
  : undefined
const adminAuthGoogleController = new AdminAuthGoogleController(
  { adminRepository, refreshTokenRepository: adminRefreshTokenRepository },
  { googleOAuthClient },
)
const adminAuthLogoutController = new AdminAuthLogoutController({ refreshTokenRepository: adminRefreshTokenRepository })
const adminAuthRefreshController = new AdminAuthRefreshController({
  refreshTokenRepository: adminRefreshTokenRepository,
  tokenOwnerRepository: adminRepository,
})
const adminMeGetController = new AdminMeGetController({ adminRepository })

/**
 * dev / min / prd はどれも NODE_ENV=production で動くので、ローカルだけが true（サイトのソースと URL から追加はローカルだけ）
 */
const isLocalEnvironment = env.NODE_ENV !== "production"

const sourceWritePolicy = { isWebsiteSourceAllowed: isLocalEnvironment }

const adminSourceCreateController = new AdminSourceCreateController({ sourceRepository, tagRepository }, { sourceWritePolicy })
const adminSourceDeleteController = new AdminSourceDeleteController({ sourceCollectionRunRepository, sourceRepository })
const adminSourceDetailController = new AdminSourceDetailController({ sourceCollectionRunRepository, sourceRepository })
const adminSourceListController = new AdminSourceListController({ sourceCollectionRunRepository, sourceRepository })
const adminSourceSuggestController = new AdminSourceSuggestController({ githubRepositoryClient, sourceWritePolicy })
const adminSourceUpdateController = new AdminSourceUpdateController({ sourceRepository, tagRepository }, { sourceWritePolicy })

/**
 * 今すぐ収集は worker が収集するので、worker を動かさない環境（SOURCE_COLLECTION_TYPE=none）では Controller を作らない（ルートが無く 404）
 */
const adminSourceCollectController = env.SOURCE_COLLECTION_TYPE === "queue"
  ? new AdminSourceCollectController(
    { sourceCollectionRunRepository, sourceRepository },
    { collectSourceQueue: createJobQueue<CollectSourceJobData>({ ...queueConnection, queueName: COLLECT_SOURCE_QUEUE_NAME }) },
  )
  : undefined

const adminPassageDetailController = new AdminPassageDetailController({ passageRepository })
const adminPassageListController = new AdminPassageListController({ passageRepository })
const adminPassagePublishController = new AdminPassagePublishController({
  passageAudioRepository,
  passageRepository,
  transactionRunner,
})
const adminPassageRegenerateController = new AdminPassageRegenerateController({ passageRepository })
const adminPassageRegenerateAudioController = new AdminPassageRegenerateAudioController({ passageAudioRepository })
const adminPassageRejectController = new AdminPassageRejectController({ passageRepository })
const adminPassageResolveAttentionController = new AdminPassageResolveAttentionController({ passageRepository })
const adminPassageRestoreController = new AdminPassageRestoreController({ passageRepository })
const adminPassageRetryAudioController = new AdminPassageRetryAudioController({ passageAudioRepository })
const adminPassageUnpublishController = new AdminPassageUnpublishController({ passageRepository })
const adminPassageUpdateController = new AdminPassageUpdateController({ passageRepository })
const adminTagCreateController = new AdminTagCreateController({ tagRepository })
const adminTagDeleteController = new AdminTagDeleteController({ tagRepository })
const adminTagListController = new AdminTagListController({ tagRepository })
const adminTagUpdateController = new AdminTagUpdateController({ tagRepository })

/**
 * ローカルでだけ生成する（router は渡されたものだけを登録するので、production では 404）
 */
const adminUrlImportCreateController = isLocalEnvironment
  ? new AdminUrlImportCreateController(
    { sourceRepository, transactionRunner, urlImportPageCacheRepository, urlImportRepository },
    { pageFetcher },
  )
  : undefined
const adminUrlImportPreviewController = isLocalEnvironment
  ? new AdminUrlImportPreviewController(
    { sourceRepository, urlImportPageCacheRepository, urlImportRepository },
    { pageFetcher },
  )
  : undefined

const adminStatsOverviewController = new AdminStatsOverviewController({ adminStatsRepository })
const adminPassageStatsListController = new AdminPassageStatsListController({ adminStatsRepository })
const adminPassageStatsDetailController = new AdminPassageStatsDetailController({ adminStatsRepository })
const adminUserListController = new AdminUserListController({ userRepository })
const adminUserDetailController = new AdminUserDetailController(
  {
    authAccountRepository,
    grammarContentRepository,
    grammarProgressRepository,
    learningRecordRepository,
    streakRescueRepository,
    userGoalRepository,
    userPlanChangeRepository,
    userRepository,
    userSubscriptionRepository,
    vocabularyRepository,
    weeklyMissionRepository,
  },
  { promoProUntil: planPromoProUntil },
)
const adminUserCalendarController = new AdminUserCalendarController({ learningRecordRepository, userGoalRepository, userRepository })
const adminUserAttemptsController = new AdminUserAttemptsController({ learningRecordRepository, userRepository })

const passageDetailController = new PassageDetailController(
  { passageRepository, readingAttemptRepository, userRepository, userSubscriptionRepository },
  { promoProUntil: planPromoProUntil },
)
const passageListController = new PassageListController({ passageRepository, readingAttemptRepository })
const passageRandomController = new PassageRandomController({ passageRepository })

const attemptAudioController = new AttemptAudioController({ passageAudioRepository, readingAttemptRepository }, { audioPublicUrlBase })
const attemptDetailController = new AttemptDetailController(
  {
    grammarContentRepository,
    learningRecordRepository,
    passageRepository,
    readingAttemptRepository,
    streakRescueRepository,
    userRepository,
    weeklyMissionRepository,
  },
)
const attemptInProgressListController = new AttemptInProgressListController({ readingAttemptRepository })
const attemptStartController = new AttemptStartController(
  { passageRepository, readingAttemptRepository, userRepository, userSubscriptionRepository },
  { eventTracker, promoProUntil: planPromoProUntil },
)
const attemptSubmitController = new AttemptSubmitController(
  {
    grammarContentRepository,
    grammarProgressRepository,
    learningRecordRepository,
    passageRepository,
    readingAttemptRepository,
    streakRescueRepository,
    transactionRunner,
    userGoalRepository,
    userRepository,
    userSubscriptionRepository,
    weeklyMissionRepository,
  },
  { eventTracker, promoProUntil: planPromoProUntil },
)

const pathCelebrateController = new PathCelebrateController({ learningPathRepository }, { eventTracker })
const pathGetController = new PathGetController(
  { grammarContentRepository, learningPathRepository, userSubscriptionRepository },
  { promoProUntil: planPromoProUntil },
)

const dictionaryLookupController = new DictionaryLookupController({ dictionaryRepository })

const grammarCatalogController = new GrammarCatalogController({ grammarContentRepository })
const grammarSectionController = new GrammarSectionController({ grammarContentRepository })
const grammarTestController = new GrammarTestController({ grammarContentRepository })

const trialGradeController = new TrialGradeController({ passageRepository })
const trialPassageController = new TrialPassageController({ passageRepository })

const grammarProgressListController = new GrammarProgressListController(
  { grammarContentRepository, grammarProgressRepository, userSubscriptionRepository },
  { promoProUntil: planPromoProUntil },
)
const grammarSectionProgressController = new GrammarSectionProgressController({ grammarContentRepository, grammarProgressRepository })
const grammarAnswerController = new GrammarAnswerController(
  {
    grammarContentRepository,
    grammarProgressRepository,
    learningRecordRepository,
    streakRescueRepository,
    transactionRunner,
    userRepository,
    userSubscriptionRepository,
  },
  { eventTracker, promoProUntil: planPromoProUntil },
)
const grammarCompleteController = new GrammarCompleteController(
  {
    grammarContentRepository,
    grammarProgressRepository,
    learningPathRepository,
    learningRecordRepository,
    streakRescueRepository,
    transactionRunner,
    userGoalRepository,
    userRepository,
    userSubscriptionRepository,
    weeklyMissionRepository,
  },
  { eventTracker, promoProUntil: planPromoProUntil },
)
const grammarTestGetController = new GrammarTestGetController({ grammarContentRepository, grammarProgressRepository })
const grammarTestSubmitController = new GrammarTestSubmitController(
  {
    grammarContentRepository,
    grammarProgressRepository,
    learningPathRepository,
    learningRecordRepository,
    streakRescueRepository,
    transactionRunner,
    userGoalRepository,
    userRepository,
    userSubscriptionRepository,
    weeklyMissionRepository,
  },
  { eventTracker, promoProUntil: planPromoProUntil },
)

const vocabularyReviewController = new VocabularyReviewController(
  {
    grammarContentRepository,
    grammarProgressRepository,
    learningRecordRepository,
    streakRescueRepository,
    transactionRunner,
    userGoalRepository,
    userRepository,
    userSubscriptionRepository,
    vocabularyRepository,
    weeklyMissionRepository,
  },
  { eventTracker, promoProUntil: planPromoProUntil },
)
const vocabularySessionController = new VocabularySessionController(
  { passageAudioRepository, userRepository, userSubscriptionRepository, vocabularyRepository, wordAudioRepository },
  { audioPublicUrlBase, promoProUntil: planPromoProUntil },
)
const vocabularySummaryController = new VocabularySummaryController(
  { userRepository, userSubscriptionRepository, vocabularyRepository },
  { promoProUntil: planPromoProUntil },
)
const vocabularyWordsController = new VocabularyWordsController({ userRepository, vocabularyRepository })

const app = express()

// 間にあるプロキシ 1 段（ALB・API Gateway）が付けた X-Forwarded-For から、クライアントの IP を取る。
// 取らないと全員がプロキシの IP になり、トークンの無いリクエストを IP で数えるレート制限が効かない
app.set("trust proxy", 1)

// helmet は Cross-Origin-Resource-Policy を same-origin にするので、別のオリジンの画面から <img> などで読ませるときは
// crossOriginResourcePolicy を cross-origin にする
app.use(helmet())

app.use(
  cors({
    credentials: true,
    origin: env.FRONTEND_URL,
  })
)

// Stripe の webhook の署名は生の body で確かめるので、このパスだけ express.json() より前に Buffer で受ける
// （body を読んだ後の express.json() は何もしない）
app.use(STRIPE_WEBHOOK_PATH, express.raw({ type: "application/json" }))
app.use(express.json())

app.use(authMiddleware)

app.use(logRequest)

if (env.FLUSH_EVENTS_BEFORE_RESPONSE) {
  app.use(flushEventsBeforeResponse(eventTracker))
}

app.use(
  "/api/health",
  healthRouter({
    liveness: healthLivenessController,
    readiness: healthReadinessController,
  })
)
// 開発環境だけ、cron が .storage/audio/ に書いた読み上げの mp3 を /media で配信する（本番は S3 + CloudFront）。
// <audio> は 1 ファイルに Range のリクエストを何度も送るので、レート制限より前に登録する
if (env.NODE_ENV !== "production") {
  app.use("/media", mediaRouter({ audioDir: resolve(env.AUDIO_STORAGE_LOCAL_DIR) }))
}
// ログインしていない人の採点は IP で数えるので、全体のレート制限より前に登録して別の上限（trialRateLimiter）で数える。
// 同じ枠で数えると、採点を上限まで送られたときに、同じ IP で数えるログイン（/api/auth/github など）まで 429 になる
mountTrialApi(
  app,
  trialRouter({
    grade: trialGradeController,
    passage: trialPassageController,
  }),
)
// Stripe の webhook は Stripe の IP から届くので、全体のレート制限より前に登録して数えない（同じ枠で数えると、
// 更新が重なったときに 429 で反映が遅れる）。署名の違うリクエストは DB を引く前に 400 で返るので、別の上限も掛けない
mountStripeWebhook(app, billingWebhookController)
// refresh の body の refresh token でユーザーを見分けるので、express.json() より後に登録する。
// /api/health はロードバランサーが死活監視で頻繁に呼ぶので、レート制限より前に登録して外す。制限に掛かると target が unhealthy になる
app.use(apiRateLimiter)
mountAdminApi(
  app,
  adminRouter({
    auth: {
      devLogin: adminAuthDevLoginController,
      google: adminAuthGoogleController,
      logout: adminAuthLogoutController,
      refresh: adminAuthRefreshController,
    },
    source: {
      collect: adminSourceCollectController,
      create: adminSourceCreateController,
      delete: adminSourceDeleteController,
      detail: adminSourceDetailController,
      list: adminSourceListController,
      suggest: adminSourceSuggestController,
      update: adminSourceUpdateController,
    },
    me: { get: adminMeGetController },
    passage: {
      detail: adminPassageDetailController,
      list: adminPassageListController,
      publish: adminPassagePublishController,
      regenerate: adminPassageRegenerateController,
      regenerateAudio: adminPassageRegenerateAudioController,
      reject: adminPassageRejectController,
      resolveAttention: adminPassageResolveAttentionController,
      restore: adminPassageRestoreController,
      retryAudio: adminPassageRetryAudioController,
      unpublish: adminPassageUnpublishController,
      update: adminPassageUpdateController,
    },
    stats: {
      overview: adminStatsOverviewController,
      passageDetail: adminPassageStatsDetailController,
      passageList: adminPassageStatsListController,
    },
    tag: {
      create: adminTagCreateController,
      delete: adminTagDeleteController,
      list: adminTagListController,
      update: adminTagUpdateController,
    },
    urlImport: {
      create: adminUrlImportCreateController,
      preview: adminUrlImportPreviewController,
    },
    user: {
      attempts: adminUserAttemptsController,
      calendar: adminUserCalendarController,
      detail: adminUserDetailController,
      list: adminUserListController,
    },
  }),
)
app.use(
  "/api/auth",
  authRouter({
    devLogin: authDevLoginController,
    github: authGitHubController,
    google: authGoogleController,
    logout: authLogoutController,
    refresh: authRefreshController,
  })
)
app.use(
  "/api/user",
  userRouter({
    analytics: userAnalyticsController,
    attempts: userAttemptsController,
    calendar: userCalendarController,
    delete: userDeleteController,
    get: userGetController,
    getGoal: userGetGoalController,
    getPlan: userGetPlanController,
    getReminder: userGetReminderController,
    history: userHistoryController,
    progress: userProgressController,
    putGoal: userPutGoalController,
    putReminder: userPutReminderController,
    stats: userStatsController,
    update: userUpdateController,
  })
)
app.use(
  "/api/billing",
  billingRouter({
    checkoutSession: billingCheckoutSessionController,
    getCheckoutSession: billingGetCheckoutSessionController,
    portalSession: billingPortalSessionController,
  })
)
app.use(
  "/api/events",
  eventRouter({
    create: eventCreateController,
  })
)
app.use(
  "/api/passage",
  passageRouter({
    detail: passageDetailController,
    list: passageListController,
    random: passageRandomController,
    start: attemptStartController,
  })
)
app.use(
  "/api/attempt",
  attemptRouter({
    audio: attemptAudioController,
    detail: attemptDetailController,
    inProgress: attemptInProgressListController,
    submit: attemptSubmitController,
  })
)
app.use(
  "/api/path",
  pathRouter({
    celebrate: pathCelebrateController,
    get: pathGetController,
  })
)
app.use(
  "/api/dictionary",
  dictionaryRouter({
    lookup: dictionaryLookupController,
  })
)
app.use(
  "/api/grammar",
  grammarRouter({
    catalog: grammarCatalogController,
    section: grammarSectionController,
    test: grammarTestController,
  })
)
app.use(
  "/api/grammar-progress",
  grammarProgressRouter({
    answer: grammarAnswerController,
    complete: grammarCompleteController,
    list: grammarProgressListController,
    section: grammarSectionProgressController,
    testGet: grammarTestGetController,
    testSubmit: grammarTestSubmitController,
  })
)
app.use(
  "/api/vocabulary",
  vocabularyRouter({
    review: vocabularyReviewController,
    session: vocabularySessionController,
    summary: vocabularySummaryController,
    words: vocabularyWordsController,
  })
)

// Express は handler の throw と、handler が返した Promise の reject を、後ろに登録された引数が 4 つの middleware に渡すので、
// すべてのルートの後に登録する
app.use(unhandledExceptionHandler)

const server = app.listen(env.PORT, (error) => {
  if (error) {
    logger.error("API server failed to start", error, { port: env.PORT })
    void shutdownTelemetry().then(() => process.exit(1))
    return
  }
  logger.info("API server running", {
    environment: env.NODE_ENV,
    port: env.PORT,
    url: `http://localhost:${env.PORT}`,
  })
})

let isShuttingDown = false
let isExitingOnFatalError = false

/**
 * 新しい接続を受け付けなくし、処理中のリクエストが終わってから DB と Redis の接続を閉じ、溜めたトレース・ログ・メトリクスを送り切ってプロセスを終える。
 * 待つ間に致命的なエラーが来ていれば exit 1、来ていなければ exit 0 で終え、何度呼んでも 1 回しか動かない
 */
const shutdown = async (signal: string): Promise<void> => {
  if (isShuttingDown) return
  isShuttingDown = true
  logger.info("Shutdown initiated", { signal })
  server.close(async () => {
    await Promise.all([
      db.$disconnect(),
      redis.quit(),
    ])
    logger.info("Shutdown completed")
    await shutdownTelemetry()
    process.exit(isExitingOnFatalError ? 1 : 0)
  })
}
process.on("SIGTERM", () => void shutdown("SIGTERM"))
process.on("SIGINT", () => void shutdown("SIGINT"))

/**
 * catch されなかった値を Error にして message と一緒に error のログに出し、HTTP の接続をすべて切って、溜めたトレース・ログ・メトリクスを送り切ってから exit 1 で終える。
 * 何度呼ばれても、動くのは 1 回目だけ
 */
const exitOnFatalError = (message: string, uncaughtValue: unknown): void => {
  // ログの書き込みが例外を起こす壊れ方だと、ログを出すたびに次の例外が来て、送り切るのを待つ間ずっと止まらないので、2 回目からはログも出さない
  if (isExitingOnFatalError) return
  isExitingOnFatalError = true
  // ログを出すところで投げても、2 回目として捨てられて終えられなくならないよう、終える処理は finally に置く
  try {
    logger.error(message, convertThrownValueToError(uncaughtValue))
  } finally {
    // 送り切るのを待つ間に、壊れているかもしれない状態でリクエストを処理しないように、接続も切る。
    // close だけでは、keep-alive の接続で来る次のリクエストを受けてしまう
    server.close()
    server.closeAllConnections()
    void shutdownTelemetry().then(() => process.exit(1))
  }
}

// setTimeout やイベントのコールバックの中など、unhandledExceptionHandler に届かない場所で投げられ、どこでも catch されなかった例外が来る
process.on("uncaughtException", (error) => exitOnFatalError("Uncaught exception", error))

// await していない Promise など、unhandledExceptionHandler に届かない場所で reject され、どこでも catch されなかったものが来る
process.on("unhandledRejection", (reason) => exitOnFatalError("Unhandled rejection", reason))
