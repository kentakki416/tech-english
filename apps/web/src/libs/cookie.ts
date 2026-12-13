/**
 * `document.cookie`（`a=1; b=2`）から、名前（name）が一致する cookie の値を取り出す。無ければ undefined
 */
export const findCookieValue = (cookieHeader: string, name: string): string | undefined =>
  cookieHeader
    .split(";")
    .map(pair => pair.trim())
    .find(pair => pair.startsWith(`${name}=`))
    ?.slice(name.length + 1)
