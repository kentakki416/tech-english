/**
 * 見出し語の読み上げの音声（`word_audios` テーブル）のリポジトリ。行を作り生成の結果を書くのは cron の generate:word-audio なので、読み取りだけを持つ
 */
export interface WordAudioRepository {
  /**
   * lemmas のうち status = 'ready' の見出し語の mp3 のキーを、見出し語 → キーで返す。voice の変更で作り直している間（ready のまま確保された行）も前のキーを返す
   */
  findReadyKeysByLemmas(lemmas: string[]): Promise<Map<string, string>>
}
