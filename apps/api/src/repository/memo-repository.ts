import type { Memo } from "@repo/domain"

export type CreateMemoInput = Pick<Memo, "body" | "title">

export type UpdateMemoInput = Pick<Memo, "body" | "title">

export interface MemoRepository {
  /**
   * メモを作り、作ったメモを返す
   */
  create(data: CreateMemoInput): Promise<Memo>
  /**
   * メモを物理削除する。対象が無いときは throw する
   */
  deleteById(id: number): Promise<void>
  /**
   * 全メモを作った日時の新しい順に返す
   */
  findAll(): Promise<Memo[]>
  /**
   * ID のメモを返す。無ければ null
   */
  findById(id: number): Promise<Memo | null>
  /**
   * メモのタイトルと本文を上書きし、更新後のメモを返す。対象が無いときは throw する
   */
  update(id: number, data: UpdateMemoInput): Promise<Memo>
}
