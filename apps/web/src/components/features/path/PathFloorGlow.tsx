import { defineClassNames } from "@/libs/class-names"

/**
 * 光の輪の中心を、ルミの足の位置からこの分だけ手前（下）に置く
 */
const GLOW_DROP = 10

const GLOW_CLASS = defineClassNames("absolute -mt-20 ml-[-150px] h-40 w-[300px] bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--color-primary)_24%,transparent),color-mix(in_srgb,var(--color-primary)_8%,transparent)_55%,transparent)]")

/**
 * ルミが立つ点（left・top。置く先の要素の中の位置）を中心に、ルミが床を照らす光の輪を、読み上げない飾りとして出す。
 * マスより先に置き、マスの下の床に描く。強制カラーでは出さない
 */
export function PathFloorGlow({ left, top }: { left: number | string, top: number }) {
  return (
    /**
     * 横は、置く先の両脇の画面の余白（16px）まで描いて切る。375px では切れ目が画面の端に重なって見えず、横のスクロールも出ない。
     * 縦は切らず、ユニットをまたぐジャンプで光が次のユニットのマスまで滑るのを見せる
     */
    <div aria-hidden className="pointer-events-none absolute -inset-x-4 inset-y-0 overflow-x-clip forced-colors:hidden">
      {/**
        * 光の位置は、余白を足す前の置く先の大きさの中で決める
        */}
      <div className="absolute inset-x-4 inset-y-0">
        <span className={GLOW_CLASS} data-lumi-part="glow" style={{ left, top: top + GLOW_DROP }} />
      </div>
    </div>
  )
}
