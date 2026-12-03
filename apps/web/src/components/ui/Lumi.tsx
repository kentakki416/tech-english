import Image from "next/image"

export type LumiPose = "idle" | "read" | "think"

const LUMI_SRC: Record<LumiPose, string> = {
  idle: "/characters/lumi/lumi-idle.svg",
  read: "/characters/lumi/lumi-read.svg",
  think: "/characters/lumi/lumi-think.svg",
}

export function Lumi({
  alt = "",
  className = "",
  isEager = false,
  isFloating = false,
  pose,
  size,
}: {
  alt?: string
  className?: string
  isEager?: boolean
  isFloating?: boolean
  pose: LumiPose
  /**
   * width / height の属性（読み込む前に取る場所）。画面の幅で表示の大きさを変えるときは、className の size-* で上書きする
   */
  size: number
}) {
  return (
    <Image
      unoptimized
      alt={alt}
      className={`shrink-0 select-none ${isFloating ? "motion-safe:animate-bob" : ""} ${className}`}
      draggable={false}
      height={size}
      loading={isEager ? "eager" : "lazy"}
      src={LUMI_SRC[pose]}
      width={size}
    />
  )
}

export function EmptyStateLumi({ className = "", pose }: { className?: string, pose: LumiPose }) {
  /**
   * 空の状態は出るときは必ずファーストビューにあり、640px 以上ではルミが LCP の要素になるので、遅らせずに読む。
   * 640px 未満は 64px にし、375×667 でも空の状態のボタンをファーストビューに入れる
   */
  return <Lumi isEager className={`size-16 sm:size-30 ${className}`} pose={pose} size={120} />
}
