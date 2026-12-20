import { render, screen } from "@testing-library/react"

import { ExpiredDialog } from "@/components/features/attempt/ExpiredDialog"

describe("ExpiredDialog", () => {
  describe("正常系", () => {
    it("公開中の問題は「問題を開く」で開始確認へ送り、「読解の一覧に戻る」も出す", () => {
      render(<ExpiredDialog passage={{ id: 119, is_published: true }} />)

      expect(screen.getByRole("link", { name: "問題を開く" }).getAttribute("href")).toBe("/passages/119")
      expect(screen.getByRole("link", { name: "読解の一覧に戻る" }).getAttribute("href")).toBe("/passages")
    })

    it("開いたときに「問題を開く」にフォーカスを移す（背面は操作できないので、ダイアログの中から始める）", () => {
      render(<ExpiredDialog passage={{ id: 119, is_published: true }} />)

      expect(document.activeElement).toBe(screen.getByRole("link", { name: "問題を開く" }))
    })
  })

  describe("異常系", () => {
    it("公開を終了した問題は「問題を開く」を出さず（開始確認が 404 になるため）、読解の一覧への「ほかの問題を選ぶ」だけにする", () => {
      render(<ExpiredDialog passage={{ id: 117, is_published: false }} />)

      expect(screen.queryByRole("link", { name: "問題を開く" })).toBeNull()
      expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/passages"])
      expect(screen.getByRole("link", { name: "ほかの問題を選ぶ" })).toBeTruthy()
    })

    it("公開を終了した問題は、開いたときに「ほかの問題を選ぶ」にフォーカスを移す", () => {
      render(<ExpiredDialog passage={{ id: 117, is_published: false }} />)

      expect(document.activeElement).toBe(screen.getByRole("link", { name: "ほかの問題を選ぶ" }))
    })
  })
})
