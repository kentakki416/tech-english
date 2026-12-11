/**
 * 選択肢の 0 始まりの位置を、表示の記号（0 → A、1 → B …）にする
 */
export const convertChoiceIndexToLetter = (choiceIndex: number): string =>
  String.fromCharCode("A".charCodeAt(0) + choiceIndex)
