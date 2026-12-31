/**
 * params を `key=value` を `&` でつないだクエリ文字列にする。キーと値は encodeURIComponent で符号化する
 */
export const buildQueryString = (params: Record<string, string>): string =>
  // RN の URLSearchParams の実装差に左右されないよう、自分で組み立てる
  Object.entries(params)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join("&")
