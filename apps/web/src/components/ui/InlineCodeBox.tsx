import type { ReactNode } from "react"

/**
 * インラインコード（code。中身の文字は text）を、直前の開き括弧と直後の閉じ括弧・句読点（before・after）と一緒に、コードが行の途中で分かれないように描く。
 * 空白を含むコードは箱にして、行に入らなければ箱ごと次の行へ送り、1 行より長いときだけ語の間で折り返す。空白の無いコードは折り返さない。
 * canHangAfter なら、空白を含むコードと after を合わせて行をはみ出す分が 0.6em までのとき、after を行の右の外へはみ出させて 1 行に収める。
 * after の前では折らない
 */
export function InlineCodeBox({ after, before, canHangAfter = false, code, text }: {
  after?: ReactNode
  before?: ReactNode
  canHangAfter?: boolean
  code: ReactNode
  text: string
}) {
  // `was rejected` のようなコードが行末で分かれると別々の 2 つのコードに見えるので、inline-block で丸ごと次の行へ送る。
  // whitespace-nowrap にすると行より長いコードが枠の縁で切れるので、max-w-full で行の幅の中で折り返す。
  // inline-block の前後では括弧・句読点の禁則が効かず、「（」が行末に、「）。」が行頭に残るので、前後の約物も同じ箱に入れる。
  // 箱の中でも after の前に wbr を入れないのは、wbr で折れるのはコードが行に入って after だけが入らないときで、句読点 1 字だけの行か句読点で始まる行ができるため
  if (/\s/.test(text)) {
    // 行の幅で頭打ちにすると、コードと句点を合わせて行をわずかに超えるだけでコードを語の間で折るので、箱を中身の幅にして、句点 1 つ分（0.6em）まで行の外へはみ出させる
    if (after && canHangAfter) return <span className="inline-block w-max max-w-[calc(100%_+_0.6em)]">{before}{code}{after}</span>
    return <span className="inline-block max-w-full">{before}{code}{after}</span>
  }
  // `docker-compose.yaml` のような 1 語も、ハイフンの後で折り返すと 2 つのコードに見えるので折り返さない。
  // Chrome は whitespace-nowrap の中の wbr でも行を分けるので、wbr を入れない
  return <span className="whitespace-nowrap">{before}{code}{after}</span>
}
