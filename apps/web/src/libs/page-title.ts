export const LOAD_ERROR_PAGE_TITLE = "ページを読み込めませんでした"

/**
 * 取得の結果からタブの題名を決める。取得の関数は見つからないときに null を返し、それ以外の失敗で throw する前提
 */
export const resolveLoadedPageTitle = async <T>(
  loading: Promise<T | null>,
  { notFoundTitle, toTitle }: { notFoundTitle: string, toTitle: (data: T) => string },
): Promise<string> => {
  const data = await loading.catch(() => null)
  return data === null ? notFoundTitle : toTitle(data)
}
