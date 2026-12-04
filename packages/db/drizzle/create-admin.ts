/* eslint-disable no-console */
/**
 * admins に email を登録する。既にあれば何もしない（何度流しても同じ結果になる）
 *
 * 成功しても失敗しても、出力に email を出さない。本番の出力は CloudWatch Logs と Actions のログに残る
 * （email は Actions の入力として既に残るので、コマンドの出力にまで重ねない）
 */
import { parseArgs } from "node:util"

import { normalizeEmail } from "@repo/domain"

import { createDrizzleClient } from "../src/drizzle/client"
import { admins } from "../src/drizzle/schema"

import { formatCommandFailure } from "./command-failure"
import { EMAIL_PATTERN } from "./email-pattern"

const main = async () => {
  const { values } = parseArgs({ options: { email: { type: "string" } } })
  if (!values.email || !EMAIL_PATTERN.test(values.email)) {
    console.error("Usage: admin:create --email <email>")
    process.exit(1)
  }
  const email = normalizeEmail(values.email)

  const db = createDrizzleClient()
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

main().catch((e: unknown) => {
  console.error(formatCommandFailure("Failed to create admin", e))
  process.exit(1)
})
