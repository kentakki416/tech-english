import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3"

import type { Storage } from "./storage"

const CONTENT_TYPE_BY_EXT: Record<string, string> = {
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  mp3: "audio/mpeg",
  png: "image/png",
  svg: "image/svg+xml",
  webp: "image/webp",
}

/**
 * key の拡張子から、保存するオブジェクトの Content-Type を推定する。未知の拡張子は undefined
 */
const inferContentType = (key: string): string | undefined => {
  const extension = key.split(".").pop()?.toLowerCase() ?? ""
  /**
   * Content-Type を付けなければ、S3 の既定（binary/octet-stream）になる
   */
  return CONTENT_TYPE_BY_EXT[extension]
}

/**
 * 保存時の Cache-Control の既定（1 日）
 */
const DEFAULT_CACHE_CONTROL = "public, max-age=86400"

/**
 * S3 実装。公開読み取りバケットに PutObject し公開 URL を返す。
 * 書き込み側と配信側が filesystem を共有できない本番（別コンテナ）向け。
 */
export class S3Storage implements Storage {
  private readonly _client: S3Client
  private readonly _bucket: string
  private readonly _cacheControl: string
  private readonly _publicUrlBase: string

  /**
   * bucket に保存し、publicUrlBase の URL で配信する S3Storage を作る。
   * cacheControl は保存するオブジェクトの Cache-Control。キーに内容のハッシュを含めるなど、内容が変わればキーも変わる用途では長期にできる
   */
  constructor(bucket: string, publicUrlBase: string, region?: string, cacheControl: string = DEFAULT_CACHE_CONTROL) {
    this._client = new S3Client(region ? { region } : {})
    this._bucket = bucket
    this._cacheControl = cacheControl
    /**
     * 末尾スラッシュを除いて key と二重スラッシュにならないようにする
     */
    this._publicUrlBase = publicUrlBase.replace(/\/+$/, "")
  }

  /**
   * body を bucket の key に、Cache-Control と拡張子から推定した Content-Type を付けて PutObject し、`{publicUrlBase}/{key}` を返す
   */
  public async save(key: string, body: Buffer): Promise<string> {
    await this._client.send(
      new PutObjectCommand({
        Body: body,
        Bucket: this._bucket,
        CacheControl: this._cacheControl,
        ContentType: inferContentType(key),
        Key: key,
      }),
    )
    return `${this._publicUrlBase}/${key}`
  }

  /**
   * bucket の key のオブジェクトを DeleteObject で消す
   */
  public async delete(key: string): Promise<void> {
    await this._client.send(new DeleteObjectCommand({ Bucket: this._bucket, Key: key }))
  }
}
