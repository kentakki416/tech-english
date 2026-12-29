/* eslint-disable no-console */
/**
 * admins に email を登録する。既にあれば何もしない（何度流しても同じ結果になる）
 *
 * 成功しても失敗しても、出力に email を出さない。本番の出力は CloudWatch Logs と Actions のログに残る
 * （email は Actions の入力として既に残るので、コマンドの出力にまで重ねない）
 */
import { parseArgs } from "node:util"

import { normalizeEmail } from "@repo/domain"

import { env } from "../migrate/env"
import { createDrizzleClient } from "../src/drizzle/client"
import { admins } from "../src/drizzle/schema"

import { formatCommandFailure } from "./command-failure"
import { EMAIL_PATTERN } from "./email-pattern"

/**
 * --email の email を正規化して admins に登録し、作った id か、既にあることを出力する。email の形が違えば使い方を出して終了コード 1 で終わる
 */
const createAdmin = async () => {
  const { values } = parseArgs({ options: { email: { type: "string" } } })
  if (!values.email || !EMAIL_PATTERN.test(values.email)) {
    console.error("Usage: admin:create --email <email>")
    process.exit(1)
  }
  const email = normalizeEmail(values.email)

  const db = createDrizzleClient({ url: env.DATABASE_URL })
  try {
    const [created] = await db
      .insert(admins)
      .values({ email })
      .onConflictDoNothing({ target: admins.email })
      .returning({ id: admins.id })
    console.log(created ? `Created admin (id=${created.id})` : "Admin already exists")
  } finally {
    await db.$disconnect()
  }
}

createAdmin().catch((error: unknown) => {
  console.error(formatCommandFailure("Failed to create admin", error))
  process.exit(1)
})
