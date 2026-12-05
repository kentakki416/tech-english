export const LOAD_ERROR_TITLE = "ページを読み込めませんでした"

/**
 * `loading` は見つからないときに null で解決し、ほかの失敗では reject する前提。
 * reject したときは見つからないのかどうかが分からないので、「見つかりません」にせず読み込めなかったことを題名にする
 */
export const resolveLoadedPageTitle = async <T>(
  loading: Promise<T | null>,
  { buildTitle, notFoundTitle }: { buildTitle: (data: T) => string, notFoundTitle: string },
): Promise<string> => {
  try {
    const data = await loading
    return data === null ? notFoundTitle : buildTitle(data)
  } catch {
    return LOAD_ERROR_TITLE
  }
}
