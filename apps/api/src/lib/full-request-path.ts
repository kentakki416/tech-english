import type { Request } from "express"

/**
 * 要求の API の全体のパス（`/api/attempt/99` など）を返す。router の中でも mount のパスを含め、クエリは含めない。
 * router の `/` のルートには末尾の `/` を付けない（`/api/user`）
 */
export const buildFullRequestPath = (req: Pick<Request, "baseUrl" | "path">): string => {
  /**
   * router の中の req.path は mount からの相対で、mount のパスは req.baseUrl に入る。
   * 型は string だが、どの route にも当たらず Express が 404 を返した後は undefined に戻る
   */
  const baseUrl = req.baseUrl ?? ""
  /**
   * mount のパスちょうどの要求は、Express が req.path を `/` にする
   */
  if (baseUrl !== "" && req.path === "/") {
    return baseUrl
  }
  return `${baseUrl}${req.path}`
}
