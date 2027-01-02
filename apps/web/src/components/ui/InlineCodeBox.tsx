import type { ReactNode } from "react"

/**
 * インラインコード（code。中身の文字は text）を、直前の開き括弧と直後の閉じ括弧・句読点（before・after）と一緒に、コードが行の途中で分かれないように描く。
 * コードを箱にして、行に入らなければ箱ごと次の行へ送り、1 行より長いときだけ箱の中で行の幅で折る（空白を含むコードは語の間で、1 語のコードはハイフンの後か語の途中で）。
 * canHangAfter なら、空白を含むコードと after を合わせて行をはみ出す分が 0.6em までのとき、after を行の右の外へはみ出させて 1 行に収める。
 * after の前に折れる所を作らない
 */
export function InlineCodeBox({ after, before, canHangAfter = false, code, text }: {
  after?: ReactNode
  before?: ReactNode
  canHangAfter?: boolean
  code: ReactNode
  text: string
}) {
  // `docker-compose.yaml`・`was rejected` のようなコードが行末で分かれると別々の 2 つのコードに見えるので、inline-block で丸ごと次の行へ送る。
  // whitespace-nowrap にすると行より長いコード（長い設定のキー・URL）が行の外へはみ出してページごと横に動くので、max-w-full と break-words で行の幅の中で折る。
  // break-words では、行より長いコードの最後の行が行の幅まで埋まると、Chrome は after の前でも折る（句読点だけの行になる）。
  // word-break: break-all なら after は最後の字と同じ行に残るが、ハイフンの後より語の途中で先に折り、最小幅が縮んで文法の表の列の幅も変わるので採らない。
  // inline-block の前後では括弧・句読点の禁則が効かず、「（」が行末に、「）。」が行頭に残るので、前後の約物も同じ箱に入れる。
  // 箱の中でも after の前に wbr を入れないのは、wbr で折れるのはコードが行に入って after だけが入らないときで、句読点 1 字だけの行か句読点で始まる行ができるため
  if (after && canHangAfter && /\s/.test(text)) {
    // 行の幅で頭打ちにすると、コードと句点を合わせて行をわずかに超えるだけでコードを語の間で折るので、箱を中身の幅にして、句点 1 つ分（0.6em）まで行の外へはみ出させる
    return <span className="inline-block w-max max-w-[calc(100%_+_0.6em)] break-words">{before}{code}{after}</span>
  }
  return <span className="inline-block max-w-full break-words">{before}{code}{after}</span>
}
