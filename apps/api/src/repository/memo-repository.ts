import type { Memo } from "@repo/domain"

export type CreateMemoInput = Pick<Memo, "body" | "title">

export type UpdateMemoInput = Pick<Memo, "body" | "title">

export interface MemoRepository {
  create(data: CreateMemoInput): Promise<Memo>
  deleteById(id: number): Promise<void>
  findAll(): Promise<Memo[]>
  findById(id: number): Promise<Memo | null>
  update(id: number, data: UpdateMemoInput): Promise<Memo>
}
