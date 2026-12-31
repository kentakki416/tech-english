/**
 * 今のタブで url の画面へ移る
 */
export const assignLocation = (url: string) => {
  window.location.assign(url)
}

/**
 * 今の画面を読み込み直す
 */
export const reloadLocation = () => {
  window.location.reload()
}
