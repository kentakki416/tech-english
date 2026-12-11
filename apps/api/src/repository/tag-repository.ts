import type { Tag, TagColor } from "@repo/domain"

export type TagInput = Pick<Tag, "color" | "name">

/**
 * sourceCount はこのタグを付けているソースの数
 */
export type TagWithSourceCount = Tag & { sourceCount: number }

/**
 * lower(name) の unique 制約に違反したら duplicate（大文字・小文字だけが違う名前を含む）
 */
export type TagSaveResult = { kind: "duplicate" } | { kind: "saved"; tag: Tag }

export interface TagRepository {
  /**
   * タグを作り、作ったタグを saved で返す。名前がほかのタグと重複すれば作らずに duplicate
   */
  create(input: TagInput): Promise<TagSaveResult>
  /**
   * タグを消す。消せたら true、無ければ false。紐付いた source_tags は CASCADE で消える
   */
  delete(id: number): Promise<boolean>
  /**
   * 全タグを、そのタグを付けているソースの数と一緒に、名前の順（lower(name)）、同じなら id の順で返す
   */
  findAll(): Promise<TagWithSourceCount[]>
  /**
   * 渡した id のうち存在するタグだけを返す（順不同）。空の配列なら DB を引かずに空の配列
   */
  findByIds(ids: number[]): Promise<Tag[]>
  /**
   * 全タグの色を返す（重複あり・順不同）
   */
  findColors(): Promise<TagColor[]>
  /**
   * タグの名前と色を上書きし、更新後のタグを saved で返す。タグが無ければ not_found、名前がほかのタグと重複すれば duplicate
   */
  update(id: number, input: TagInput): Promise<TagSaveResult | { kind: "not_found" }>
}
