"use client"

import Image, { getImageProps } from "next/image"

import { useIsCharacterMotionStopped } from "@/components/ui/character-motion"

const REDUCED_MOTION_MEDIA = "(prefers-reduced-motion: reduce)"

/**
 * キャラクターの案の絵 1 枚を size の大きさで描く。srcBase は拡張子を除いた URL で、静止画は `{srcBase}.svg`、動く版は `{srcBase}-motion.svg`。
 * isAnimated なら動く版を出し、OS の動きを減らす設定がオンなら静止画に替える。設定の「キャラクターの動きを止める」がオンなら、isAnimated に関わらず静止画にする
 */
export function CharacterSampleImage({ isAnimated = true, size, srcBase }: { isAnimated?: boolean, size: number, srcBase: string }) {
  const isCharacterMotionStopped = useIsCharacterMotionStopped()
  const stillSrc = `${srcBase}.svg`
  const imageProps = {
    className: "shrink-0 select-none",
    draggable: false,
    height: size,
    unoptimized: true,
    width: size,
  } as const

  if (!isAnimated || isCharacterMotionStopped) return <Image {...imageProps} alt="" src={stillSrc} />

  const { props: motionImgProps } = getImageProps({ ...imageProps, alt: "", src: `${srcBase}-motion.svg` })
  return (
    <picture className="contents">
      <source className="hidden" media={REDUCED_MOTION_MEDIA} srcSet={stillSrc} />
      <img {...motionImgProps} alt="" />
    </picture>
  )
}
