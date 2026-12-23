import { render, screen } from "@testing-library/react"

import { SkillMastery } from "@/components/features/learning-record/SkillMastery"
import type { LearningProgress } from "@/features/learning-record/learning-progress"

/**
 * 単語帳を 1 回だけ終えた人の到達度（読解・文法・学習パスはまだ）。定着した単語の数（masteredCount）を差し替えて描く
 */
const renderMastery = ({ masteredCount }: { masteredCount: number }) => {
  const mastery: LearningProgress["mastery"] = {
    grammar: { chapter_count: 8, completed_chapter_count: 0 },
    path: { completed_unit_count: 0, current_unit_number: 1, has_started: false, unit_states: ["current", "upcoming"] },
    reading: {
      accuracy_percent: null,
      by_difficulty: ([1, 2, 3] as const).map(difficulty => ({ accuracy_percent: null, correct_count: 0, difficulty, passage_count: 0, question_count: 0 })),
      correct_count: 0,
      passage_count: 0,
      question_count: 0,
    },
    vocabulary: { mastered_count: masteredCount },
  }
  return render(<SkillMastery mastery={mastery} readingAttemptCount={0} readingNoAssistAccuracyPercent={null} totalStudySeconds={11} />)
}

describe("SkillMastery", () => {
  describe("正常系", () => {
    it("単語の到達度の数は、答えのボタンの「覚えた」を使った「覚えた単語」と呼ばず、「定着した単語」と呼ぶ", () => {
      renderMastery({ masteredCount: 3 })

      expect(screen.getByText("定着した単語")).toBeTruthy()
      expect(screen.queryByText(/覚えた単語/)).toBeNull()
    })

    it("定着した単語が 0 語なら、30 日後の復習でも「覚えた」を付けた単語が数えられることを添える", () => {
      renderMastery({ masteredCount: 0 })

      expect(screen.getByText("30 日後の復習でも「覚えた」を付けた単語が、ここに数えられます。")).toBeTruthy()
    })

    it("定着した単語が 1 語でもあれば、数え方の添え書きを出さない", () => {
      renderMastery({ masteredCount: 1 })

      expect(screen.queryByText(/ここに数えられます/)).toBeNull()
    })
  })
})
