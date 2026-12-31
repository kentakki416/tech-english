import type { Metadata } from "next"
import Image from "next/image"

import { buildLumiMotionSrc, buildLumiStillSrc, LUMI_POSES } from "@/components/ui/lumi-poses"

export const metadata: Metadata = {
  title: "ルミのポーズ",
}

const SIZES = [48, 96, 160]

const GROUNDS = [
  { className: "bg-canvas text-fg-muted", label: "暗い地" },
  { className: "bg-primary text-on-primary", label: "黄緑の地" },
  { className: "bg-paper text-ink-muted", label: "紙の地" },
]

/**
 * ルミのポーズの見本の画面。動く版と、地の色ごとの静止画を大きさ別に並べて表示する
 */
export default function LumiPosesPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-xl font-semibold text-fg">ルミのポーズ</h1>
      <section className="mt-8">
        <h2 className="text-base font-semibold text-fg">動く版（160px）</h2>
        <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6">
          {LUMI_POSES.map(pose => (
            <li key={pose} className="flex flex-col items-center gap-2">
              <Image unoptimized alt="" height={160} src={buildLumiMotionSrc(pose)} width={160} />
              <span className="font-code text-xs text-fg-muted">{pose}</span>
            </li>
          ))}
        </ul>
      </section>
      {GROUNDS.map(ground => (
        <section key={ground.label} className="mt-10">
          <h2 className="text-base font-semibold text-fg">静止画（{ground.label}）</h2>
          <div className={`mt-4 overflow-x-auto rounded-card p-4 ${ground.className}`}>
            <table>
              <tbody>
                {LUMI_POSES.map(pose => (
                  <tr key={pose}>
                    <th className="pr-2 text-left font-code text-xs font-normal" scope="row">{pose}</th>
                    {SIZES.map(size => (
                      <td key={size} className="p-2">
                        <Image unoptimized alt="" height={size} src={buildLumiStillSrc(pose)} width={size} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </main>
  )
}
