export const LOAD_ERROR_TITLE = "ページを読み込めませんでした"

/**
 * `loading` は見つからないときに null で解決し、ほかの失敗では reject する前提。
 * reject したときは見つからないのかどうかが分からないので、「見つかりません」にせず読み込めなかったことを題名にする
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
