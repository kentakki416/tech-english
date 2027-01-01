import Image, { getImageProps } from "next/image"
import type { ReactEventHandler } from "react"

import { buildLumiMotionSrc, buildLumiStillSrc, type LumiPose } from "./lumi-poses"

const REDUCED_MOTION_MEDIA = "(prefers-reduced-motion: reduce)"

/**
 * キャラクターのルミを、pose の姿・size の大きさの画像で描く。isAnimated なら動く版を出し、動きを減らす設定では静止画に替える。
 * isEager でなければ、見える近くに来るまで読み込みを遅らせる
 */
export function Lumi({
  alt = "",
  className = "",
  isAnimated = true,
  isEager = false,
  onLoad,
  pose,
  size,
}: {
  alt?: string
  className?: string
  /**
   * false なら静止画だけを出す。48px 以下と、長い文を読む画面（読解の問題の本文、文法の節の本文。読む視野の端で動くと気が散る）と、
   * 同じ画面に 2 体以上出すときの主役以外（1 つの画面で動くルミは 1 体まで）で渡す
   */
  isAnimated?: boolean
  isEager?: boolean
  /**
   * 絵を読み終えたときに呼ぶ。渡すと、<ViewTransition> の中で新しく出す・絵を替えるときも、React が読み終わるまで commit を待たない。
   * React の `<img>` の文書の「View Transition の間は画像の読み込みを待つ」決まり（onLoad か loading="lazy" の付いた img は待たない）による。
   * この決まりは Next に同梱の experimental の React だけが持ち、vitest が使う React には無いので、テストでは確かめられない
   */
  onLoad?: ReactEventHandler<HTMLImageElement>
  pose: LumiPose
  /**
   * width / height の属性（読み込む前に取る場所）。画面の幅で表示の大きさを変えるときは、className の size-* で上書きする
   */
  size: number
}) {
  const imageProps = {
    className: `shrink-0 select-none ${className}`,
    draggable: false,
    height: size,
    loading: isEager ? "eager" : "lazy",
    unoptimized: true,
    width: size,
  } as const

  if (!isAnimated) return <Image {...imageProps} alt={alt} src={buildLumiStillSrc(pose)} onLoad={onLoad} />

  const { props: motionImgProps } = getImageProps({ ...imageProps, alt, src: buildLumiMotionSrc(pose) })
  return (
    <picture className="contents">
      {/*
        * 動く版は SVG の中の CSS で動く。img で読んだ SVG の中の prefers-reduced-motion はブラウザやテストの道具によって効かないことがあるので、動きを減らす設定では静止画に替えて確かに止める。
        * source は display: none ではないので、picture が contents だと親の flex の子になって gap を 1 つ増やす。hidden で外す
        */}
      <source className="hidden" media={REDUCED_MOTION_MEDIA} srcSet={buildLumiStillSrc(pose)} />
      {/* getImageProps は onLoad を返さないので、img に直接付ける */}
      <img {...motionImgProps} alt={alt} onLoad={onLoad} />
    </picture>
  )
}
