/**
 * 頁を URL（url）へ移す
 */
export const assignLocation = (url: string) => {
  window.location.assign(url)
}

/**
 * 今の頁を読み込み直す
 */
export const reloadLocation = () => {
  window.location.reload()
}
