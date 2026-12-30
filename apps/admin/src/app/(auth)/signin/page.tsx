import { Metadata } from "next"
import { redirect } from "next/navigation"

import GoogleSignInButton from "@/components/features/auth/GoogleSignInButton"
import Alert from "@/components/ui/alert/Alert"
import { SIGN_IN_ERROR_MESSAGES, SIGN_IN_ERROR_PARAM, SignInError } from "@/features/auth/sign-in-errors"
import { getAccessToken } from "@/libs/auth"
import { shouldRefreshAccessToken } from "@/libs/auth-cookies"
import { REDIRECT_PARAM, resolveSafeRedirectPath } from "@/libs/safe-redirect"

import { startGoogleOAuth } from "./actions"

export const metadata: Metadata = {
  title: "サインイン",
}

const isProduction = process.env.NODE_ENV === "production"

type Props = {
  searchParams: Promise<{ [SIGN_IN_ERROR_PARAM]?: string; [REDIRECT_PARAM]?: string }>
}

/**
 * サインイン画面。失敗の理由（`?error=` があれば）と Google でサインインするボタン、production でなければ dev admin でログインするリンクを表示する。
 * `?error=` が無く、期限の近くない access token の cookie があれば、画面を出さずに戻り先（`?redirect=`）に送る
 */
export default async function SignIn({ searchParams }: Props) {
  const { [SIGN_IN_ERROR_PARAM]: error, [REDIRECT_PARAM]: redirectParam } = await searchParams
  const redirectPath = resolveSafeRedirectPath(redirectParam)

  const accessToken = await getAccessToken()
  // proxy の更新が同時に来た別のリクエストに先を越されて失敗しても、新しい cookie はそのリクエストで届いているので、使える access token があれば元の画面に戻す。
  // `?error=` があるときは戻さない。外のサイトのリンクから開かれた signout は cookie を消さずにここへ送るので、api が認めない access token
  // （偽物・鍵を作り直す前のもの）が期限内のまま残り、戻すと画面 → api の 401 → signout → ここ、の往復が止まらない
  if (!error && accessToken && !shouldRefreshAccessToken(accessToken)) {
    redirect(redirectPath)
  }

  // `?error=__proto__` で Object.prototype のプロパティを取り出して描画で落ちないよう、Object.hasOwn で確かめてから引く
  const errorMessage = error
    ? Object.hasOwn(SIGN_IN_ERROR_MESSAGES, error)
      ? SIGN_IN_ERROR_MESSAGES[error as SignInError]
      : SIGN_IN_ERROR_MESSAGES.auth_failed
    : null

  return (
    <div className="flex w-full flex-1 flex-col lg:w-1/2">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
        <div className="mb-5 sm:mb-8">
          <h1 className="mb-2 text-title-sm font-semibold text-gray-800 dark:text-white/90 sm:text-title-md">
            サインイン
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            管理画面に登録された Google アカウントでサインインしてください
          </p>
        </div>

        {errorMessage && (
          <div className="mb-5">
            <Alert message={errorMessage} title="サインインできませんでした" variant="error" />
          </div>
        )}

        <form action={startGoogleOAuth}>
          <input name={REDIRECT_PARAM} type="hidden" value={redirectPath} />
          <GoogleSignInButton />
        </form>

        {!isProduction && (
          <>
            <div className="relative py-3 sm:py-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200 dark:border-gray-800" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="bg-white p-2 text-gray-400 dark:bg-gray-900 sm:px-5 sm:py-2">
                  開発環境のみ
                </span>
              </div>
            </div>
            {/* Route Handler（cookie を書いて戻り先に送る）なので、先読みされる Link ではなく a にする */}
            <a
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-3 text-sm font-medium text-gray-700 ring-1 ring-gray-300 transition ring-inset hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-400 dark:ring-gray-700 dark:hover:bg-white/3 dark:hover:text-gray-300"
              href={redirectPath === "/" ? "/api/dev/login" : `/api/dev/login?${new URLSearchParams({ [REDIRECT_PARAM]: redirectPath })}`}
            >
              dev admin でログイン
            </a>
          </>
        )}
      </div>
    </div>
  )
}
