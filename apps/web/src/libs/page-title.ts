export const LOAD_ERROR_TITLE = "ページを読み込めませんでした"

/**
 * ページの題名を、読み込みの結果から決める。loading（見つからないときは null で解決し、ほかの失敗では reject するもの）が
 * 値で解決したら buildTitle の結果、null なら notFoundTitle、reject したら LOAD_ERROR_TITLE を返す
 */
export const resolveLoadedPageTitle = async <T>(
  loading: Promise<T | null>,
  { buildTitle, notFoundTitle }: { buildTitle: (data: T) => string, notFoundTitle: string },
): Promise<string> => {
  try {
    const data = await loading
    return data === null ? notFoundTitle : buildTitle(data)
  } catch {
    /**
     * reject したときは見つからないのかどうかが分からないので、「見つかりません」にせず読み込めなかったことを題名にする
     */
    return LOAD_ERROR_TITLE
  }
}
