/**
 * 頁を URL（url）へ移す。Stripe の支払い画面など、外の頁へ移るときに使う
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
