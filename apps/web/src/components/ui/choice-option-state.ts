/**
 * muted は採点の後の、正解でも自分の答えでもない選択肢
 */
export type ChoiceOptionState = "correct" | "default" | "muted" | "selected" | "wrong"

/**
 * 4 択の選択肢 1 つの見せ方を決める（番号はどれも元の番号）。採点の前は選んだ選択肢を selected、ほかを default に、
 * 採点の後は正解の選択肢を correct、選んだ不正解を wrong、ほかを muted にする
 */
export const resolveChoiceOptionState = ({
  answeredIndex,
  choiceIndex,
  correctIndex,
  selectedIndex,
}: {
  answeredIndex: number | null
  choiceIndex: number
  correctIndex: number | null
  selectedIndex: number | null
}): ChoiceOptionState => {
  if (correctIndex === null) return choiceIndex === selectedIndex ? "selected" : "default"
  if (choiceIndex === correctIndex) return "correct"
  if (choiceIndex === answeredIndex) return "wrong"
  return "muted"
}
