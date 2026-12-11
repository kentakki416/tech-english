import axios from "axios"

import { env } from "@/env"

import { Memo } from "./memo.entity"

const client = axios.create({ baseURL: env.EXPO_PUBLIC_API_URL })

export const memoApi = {
  /**
   * メモをすべて取得し、Memo の配列にして返す
   */
  async getAll(): Promise<Memo[]> {
    const result = await client.get("/api/memo")
    return result.data.memos.map((memo: Memo) => new Memo(memo))
  },

  /**
   * タイトルと本文でメモを作り、作ったメモを返す
   */
  async create(title: string, body: string): Promise<Memo> {
    const result = await client.post("/api/memo", { title, body })
    return new Memo(result.data)
  },

  /**
   * ID のメモのタイトルと本文を書き換え、書き換えた後のメモを返す
   */
  async update(id: string, title: string, body: string): Promise<Memo> {
    const result = await client.put(`/api/memo/${id}`, { title, body })
    return new Memo(result.data)
  },

  /**
   * ID のメモを消す
   */
  async delete(id: string): Promise<void> {
    await client.delete(`/api/memo/${id}`)
    return
  }
}