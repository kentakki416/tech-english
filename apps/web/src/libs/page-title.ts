export const LOAD_ERROR_TITLE = "ページを読み込めませんでした"

/**
 * 取得の結果からタブの題名を決める。取得の関数は見つからないときに null を返し、それ以外の失敗で throw する前提。
 * 失敗したときはページがエラーの画面になるので、「見つかりません」ではなくエラーの画面の見出しと同じ題名にする
 */
export const resolveLoadedPageTitle = async <T>(
  loading: Promise<T | null>,
  { notFoundTitle, toTitle }: { notFoundTitle: string, toTitle: (data: T) => string },
): Promise<string> => {
  try {
    const data = await loading
    return data === null ? notFoundTitle : toTitle(data)
  } catch {
    return LOAD_ERROR_TITLE
  }
}
