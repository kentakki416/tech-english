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
  isFloating = false,
  pose,
  size,
}: {
  alt?: string
  className?: string
  isFloating?: boolean
  pose: LumiPose
  size: number
}) {
  return (
    <Image
      unoptimized
      alt={alt}
      className={`shrink-0 select-none ${isFloating ? "motion-safe:animate-bob" : ""} ${className}`}
      draggable={false}
      height={size}
      src={LUMI_SRC[pose]}
      width={size}
    />
  )
}
