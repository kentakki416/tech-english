import type { ExistingTransferPassage, PassageImportPlan, StoredTransferPassage, StoredTransferSource } from "../lib/passage-transfer"

export interface PassageTransferRepository {
  /**
   * 取り込みの計画のうち、足すソース・タグと、足す・置き換える問題を 1 つのトランザクションで書く。移す先にあるソースは書かない。
   * 問題は公開中として書き、置き換える問題の公開日時は now にする。
   * 置き換える問題に計画の後で挑戦が入っていたら throw する（トランザクションごと戻る）
   */
  applyImport(plan: PassageImportPlan, now: Date): Promise<void>
  /**
   * `content_hash` カラムが contentHashes のどれかの問題を、状態を問わずに、状態・公開日時・挑戦の有無と、公開中なら中身とソースと一緒に返す
   */
  findPassagesByContentHash(contentHashes: string[]): Promise<ExistingTransferPassage[]>
  /**
   * 公開中の問題（状態が公開中で、公開日時・難易度・制限時間がある）を、公開日時と id の古い順に返す。
   * passageIds を渡すとその id だけに絞る
   */
  findPublishedPassages(passageIds: number[] | null): Promise<StoredTransferPassage[]>
  /**
   * 取得元（GitHub の `repository` カラム・サイトの `site_url` カラム）が origins のどれかのソースを、付いているタグと一緒に返す
   */
  findSourcesByOrigin(origins: { repositories: string[]; siteUrls: string[] }): Promise<StoredTransferSource[]>
  /**
   * names のどれかと大文字・小文字を区別せずに同じ名前のタグの名前を返す
   */
  findTagNames(names: string[]): Promise<string[]>
}
