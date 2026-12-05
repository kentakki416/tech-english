import { render, screen } from "@testing-library/react"

import { ExpiredDialog } from "@/components/features/attempt/ExpiredDialog"

describe("ExpiredDialog", () => {
  describe("正常系", () => {
    it("公開中の問題は「問題を開く」で開始確認へ送り、「問題一覧に戻る」も出す", () => {
      render(<ExpiredDialog passage={{ id: 119, is_published: true }} />)

      expect(screen.getByRole("link", { name: "問題を開く" }).getAttribute("href")).toBe("/passages/119")
      expect(screen.getByRole("link", { name: "問題一覧に戻る" }).getAttribute("href")).toBe("/passages")
    })
  })

  describe("異常系", () => {
    it("公開を終了した問題は「問題を開く」を出さず（開始確認が 404 になるため）、「問題一覧に戻る」だけにする", () => {
      render(<ExpiredDialog passage={{ id: 117, is_published: false }} />)

      expect(screen.queryByRole("link", { name: "問題を開く" })).toBeNull()
      expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/passages"])
    })
  })
})
