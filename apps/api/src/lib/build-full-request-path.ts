import type { Request } from "express"

/**
 * 要求の API の全体のパス（`/api/attempt/99` など）を返す。router の中でも mount のパスを含め、クエリは含めない。
 * `/` だけのとき以外は、末尾の `/` を 1 つ落とす（`/api/user/` も `/api/user`）
 */
export const buildFullRequestPath = (req: Pick<Request, "baseUrl" | "path">): string => {
  /**
   * router の中の req.path は mount からの相対で、mount のパスは req.baseUrl に入る。
   * 型は string だが、どの route にも当たらず Express が 404 を返した後は undefined に戻る
   */
  const fullPath = `${req.baseUrl ?? ""}${req.path}`
  /**
   * Express は既定で末尾の `/` の有無を区別せず同じ route に当てる。mount のパスちょうどの要求は router の中で req.path が `/` になり、
   * 落とさないと同じ要求の行（router に入る前と後）で `path` が食い違う
   */
  if (fullPath.length > 1 && fullPath.endsWith("/")) {
    return fullPath.slice(0, -1)
  }
  return fullPath
}
