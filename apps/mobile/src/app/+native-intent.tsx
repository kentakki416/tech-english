/**
 * OS から app に届いた deep link のパスを、expo-router が開く前に書き換える。GitHub ログインの戻り（`auth/callback`）はログイン画面に向け直し、
 * ほかのパスはそのまま返す
 */
export const redirectSystemPath = ({ path }: { initial: boolean, path: string }): string =>
  /**
   * Android では GitHub ログインの戻り（`techenglish://auth/callback?code=...`）が expo-router にも届き、
   * 該当する画面が無いため Unmatched Route になる。結果の受け取りは `WebBrowser.openAuthSessionAsync` が行うので、
   * ルーティングはログイン画面に向け直す
   */
  path.includes("auth/callback") ? "/sign-in" : path
