/**
 * バイナリ（PNG・SVG など）を key で保存し、公開 URL を返すストレージ
 */
export interface Storage {
  /**
   * body を key で保存して公開 URL を返す
   */
  save(key: string, body: Buffer): Promise<string>
  /**
   * key で保存したものを消す。無ければ何もしない
   */
  delete(key: string): Promise<void>
}
