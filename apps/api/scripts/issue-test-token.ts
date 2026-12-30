import { generateAccessToken, generateRefreshToken } from "../src/lib/jwt"

/**
 * 引数の userId のユーザーの access token と refresh token を発行し、userId と合わせて JSON で標準出力に書く。
 * refresh token は Redis に記録しないので、token の更新には使えない
 */
const printTestTokens = () => {
  const userId = Number(process.argv[2])
  if (!Number.isInteger(userId) || userId <= 0) {
    process.stderr.write("Usage: ts-node scripts/issue-test-token.ts <userId>\n")
    process.exit(1)
  }
  const accessToken = generateAccessToken(userId)
  const { token: refreshToken } = generateRefreshToken(userId)
  process.stdout.write(`${JSON.stringify({ access: accessToken, refresh: refreshToken, userId })}\n`)
}

printTestTokens()
