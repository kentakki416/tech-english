import { render, screen } from "@testing-library/react"

import type { ExpiredAttempt } from "@repo/api-schema"

import { ExpiredAttemptNotice } from "@/components/features/attempt/ExpiredAttemptNotice"

/**
 * 期限が切れた挑戦を作る。問題（ID 119）が公開中かを isPublished で決める
 */
const buildExpiredAttempt = (isPublished: boolean): ExpiredAttempt => ({
  id: 160,
  passage: { id: 119, difficulty: 1, is_published: isPublished, title: "Responding to events", word_count: 325 },
  started_at: "2026-12-04T06:40:44.410Z",
  status: "expired",
})

describe("ExpiredAttemptNotice", () => {
  describe("正常系", () => {
    it("公開中の問題は「問題を開く」で開始確認へ送る", () => {
      render(<ExpiredAttemptNotice attempt={buildExpiredAttempt(true)} />)

      expect(screen.getByRole("link", { name: "問題を開く" }).getAttribute("href")).toBe("/passages/119")
    })

    it("題のバッククォートで囲んだ英語はコードの見た目にし、バッククォートを出さない", () => {
      const attempt = buildExpiredAttempt(true)
      render(<ExpiredAttemptNotice attempt={{ ...attempt, passage: { ...attempt.passage, title: "Constraint Checking in `UPDATE` Statements" } }} />)

      expect(screen.getByText("UPDATE").tagName).toBe("CODE")
      expect(screen.getByRole("main").textContent).toContain("Constraint Checking in UPDATE Statements")
      expect(screen.getByRole("main").textContent).not.toContain("`")
    })
  })

  describe("異常系", () => {
    it("公開を終了した問題は「問題を開く」を出さず（開始確認が 404 になるため）、読解の一覧へのリンクだけにする。主要ボタンは上の戻るリンクと名前を分けて「ほかの問題を選ぶ」にする", () => {
      render(<ExpiredAttemptNotice attempt={buildExpiredAttempt(false)} />)

      expect(screen.queryByRole("link", { name: "問題を開く" })).toBeNull()
      expect(screen.getByRole("link", { name: "読解の一覧に戻る" }).getAttribute("href")).toBe("/passages")
      expect(screen.getByRole("link", { name: "ほかの問題を選ぶ" }).getAttribute("href")).toBe("/passages")
      expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/passages", "/passages"])
    })
  })
})
