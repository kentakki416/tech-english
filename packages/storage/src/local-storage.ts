import { promises as fs } from "node:fs"
import { dirname, isAbsolute, join, relative } from "node:path"

import type { Storage } from "./storage"

/**
 * baseDir の下のファイルに保存し、publicUrlPrefix の URL で配信させる Storage。書き込む側と配信する側が同じ filesystem を使えるときだけ使える
 */
export class LocalStorage implements Storage {
  constructor(
    private readonly _baseDir: string,
    private readonly _publicUrlPrefix: string,
  ) {}

  /**
   * body を baseDir の下の key のパスに書き（親のディレクトリも作る）、`{publicUrlPrefix}/{key}` を返す。baseDir の外を指す key は throw する
   */
  public async save(key: string, body: Buffer): Promise<string> {
    const fullPath = this._resolveSafePath(key)
    // 親のディレクトリ（baseDir と、key に含まれるサブディレクトリ）が無いと writeFile が ENOENT で失敗するので、先に作る
    await fs.mkdir(dirname(fullPath), { recursive: true })
    await fs.writeFile(fullPath, body)
    return `${this._publicUrlPrefix}/${key}`
  }

  /**
   * baseDir の下の key のファイルを消す。baseDir の外を指す key は throw する
   */
  public async delete(key: string): Promise<void> {
    try {
      await fs.unlink(this._resolveSafePath(key))
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err
    }
  }

  /**
   * key を baseDir の下のパスに解決して返す。`../` などで baseDir の外を指す key（path traversal）と、baseDir そのものを指す key は throw する
   */
  private _resolveSafePath(key: string): string {
    const fullPath = join(this._baseDir, key)
    const relativePath = relative(this._baseDir, fullPath)
    // key に信用できない値が入っても、baseDir の外のファイルを書いたり消したりしないよう、ここで止める
    if (relativePath === "" || relativePath.startsWith("..") || isAbsolute(relativePath)) {
      throw new Error(`Invalid storage key (path traversal detected): ${key}`)
    }
    return fullPath
  }
}
