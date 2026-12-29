import { z } from "zod"

const cronEnvSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    DATABASE_REPLICA_URL: z.string().url().optional(),
    DATABASE_URL: z.string().url(),
    LOGGER_TYPE: z
      .enum(["pino", "winston", "console", "silent"])
      .default("pino"),
    LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
    /**
     * OpenTelemetry の送り先（OTLP）。無ければ SDK を起動しない。空文字は未設定と同じ
     */
    OTEL_EXPORTER_OTLP_ENDPOINT: z.preprocess((value) => (value === "" ? undefined : value), z.string().url().optional()),
    OTEL_SDK_DISABLED: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .default("false"),
    /**
     * デプロイしたイメージのタグ。OTel の resource の `service.version` に入れる。
     * build arg を渡さずにビルドしたイメージでは空文字になるので、空文字は未設定と同じ
     */
    SERVICE_VERSION: z.preprocess((value) => (value === "" ? undefined : value), z.string().optional()),
    /**
     * OTLP で送るアプリのログの最低のレベル。stdout に出すログと、SDK 自身のログ（`OTEL_LOG_LEVEL`）には効かない
     */
    TELEMETRY_LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("warn"),
    /**
     * generate-questions が Claude API に使うキー。他のタスクでは不要なので任意にし、必須かどうかは task の起動時に検査する。
     * 空文字は未設定と同じ扱いにする（`.env.local` に `ANTHROPIC_API_KEY=` だけ書かれていても他のタスクを止めない）
     */
    ANTHROPIC_API_KEY: z
      .string()
      .optional()
      .transform((value) => (value === "" ? undefined : value)),
    GENERATION_MODEL: z.string().min(1).default("claude-sonnet-5-5"),
    /**
     * generate-questions の解答キーを見ない検証のモデル（生成とは別のモデルに解かせる）
     */
    VERIFICATION_MODEL: z.string().min(1).default("claude-haiku-4-5-20251001"),
    /**
     * generate-questions が 1 回の実行で生成する件数の上限（費用の上限）
     */
    GENERATE_MAX_PASSAGES_PER_RUN: z.coerce.number().int().positive().default(10),
    /**
     * 確認待ちの下書き（status = draft）がこの件数以上なら generate-questions は生成しない（確認が追いつかないのに費用を使わないため）
     */
    GENERATE_MAX_PENDING_DRAFTS: z.coerce.number().int().positive().default(50),
    /**
     * generate-audio・generate-word-audio の音声合成。polly は Amazon Polly（AWS の資格情報が要る）、fake は無音の mp3 と等間隔の単語の時刻（ローカルの確認用）。
     * 未設定なら production は polly、それ以外は fake（手元に AWS の資格情報があっても、明示しない限り Polly を呼んで課金しないため）
     */
    TTS_PROVIDER: z.enum(["polly", "fake"]).optional(),
    /**
     * generate-audio・generate-word-audio の Polly の voice（Neural に対応したもの）。変えると、voice_id が違う ready の音声を生成タスクが確保し、
     * 次の実行から問題は AUDIO_MAX_PASSAGES_PER_RUN 件ずつ、単語は WORD_AUDIO_MAX_PER_RUN 語ずつ作り直す（text_hash にも voice を含むので保存キーも変わる）。
     * TTS_PROVIDER=fake のときの voice_id は fake:<TTS_VOICE_ID>（buildAudioVoiceId）
     */
    TTS_VOICE_ID: z.string().min(1).default("Joanna"),
    AWS_REGION: z.string().min(1).default("ap-northeast-1"),
    /**
     * generate-audio が 1 回の実行で確保する問題の上限（Polly の費用の上限）
     */
    AUDIO_MAX_PASSAGES_PER_RUN: z.coerce.number().int().positive().default(20),
    /**
     * generate-audio が今月（UTC の暦月。Polly の請求の月）に Polly で課金してよい文字数（audio_synthesis_usages の合計）。
     * 各問題を作る前に「今月の合計 + その問題の見込み」が超えるなら、確保を外して exit 1 で止める（作り直し・不具合の繰り返しで課金が膨らまないため）。
     * generate-word-audio（単語の発音）も同じ上限を使い、読み上げと合算して数える（単語は月 1 万語で約 10 万文字・約 $1.6）。
     * 既定の 180 万文字（約 $29）は、費用の試算の「月 300 問を公開」（1 問 4,800 文字 × 300 = 144 万文字・約 $23）に
     * 失敗の再試行・admin の作り直しの分として 25% の余裕を持たせ、Polly の Budgets の上限（$30）より手前で止まる値。
     * voice の変更などで公開済みの問題をまとめて作り直す月は、一時的に上げる
     */
    AUDIO_MONTHLY_CHARACTER_LIMIT: z.coerce.number().int().positive().default(1_800_000),
    /**
     * generate-word-audio（単語の発音）が 1 回の実行で確保する見出し語の上限。1 語は mp3 の 1 リクエスト（平均 約 10 文字）。
     * 課金は AUDIO_MONTHLY_CHARACTER_LIMIT で読み上げと合算して止める
     */
    WORD_AUDIO_MAX_PER_RUN: z.coerce.number().int().positive().default(300),
    /**
     * generate-audio・generate-word-audio の mp3 の保存先。local は AUDIO_STORAGE_LOCAL_DIR、s3 は AUDIO_STORAGE_S3_BUCKET。
     * production の local は 2 つのタスクの起動時に throw する。
     * スキーマでは検査しない（cron の他のタスクを止めないため）
     */
    AUDIO_STORAGE_TYPE: z.enum(["local", "s3"]).default("local"),
    /**
     * local の保存先（apps/cron からの相対。pnpm のスクリプトは apps/cron で動くので、リポジトリ直下の .storage/audio/ になり、api の /media 配信と共有する）
     */
    AUDIO_STORAGE_LOCAL_DIR: z.string().min(1).default("../../.storage/audio"),
    AUDIO_STORAGE_S3_BUCKET: z
      .string()
      .optional()
      .transform((value) => (value === "" ? undefined : value)),
    /**
     * import-starter-vocabulary が下書き（status: draft）の分野の語も取り込むか。無ければ NODE_ENV が production でないときだけ取り込む
     * （ローカルで下書きを単語帳で確かめるため）
     */
    STARTER_VOCABULARY_INCLUDE_DRAFTS: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
  })
  .superRefine((env, ctx) => {
    if (env.AUDIO_STORAGE_TYPE === "s3" && !env.AUDIO_STORAGE_S3_BUCKET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "AUDIO_STORAGE_S3_BUCKET is required when AUDIO_STORAGE_TYPE is 's3'",
        path: ["AUDIO_STORAGE_S3_BUCKET"],
      })
    }
  })
  .transform((env) => ({
    ...env,
    STARTER_VOCABULARY_INCLUDE_DRAFTS: env.STARTER_VOCABULARY_INCLUDE_DRAFTS ?? env.NODE_ENV !== "production",
    TTS_PROVIDER: env.TTS_PROVIDER ?? (env.NODE_ENV === "production" ? "polly" : "fake"),
  }))

const result = cronEnvSchema.safeParse(process.env)
if (!result.success) {
  console.error("Invalid environment variables:")
  console.error(JSON.stringify(result.error.format(), null, 2))
  process.exit(1)
}

export const env = result.data

export type CronEnv = typeof env
