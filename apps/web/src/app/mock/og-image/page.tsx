import { LandingBoardSample } from "@/components/features/landing/LandingBoardSample"
import { LANDING_FEATURES } from "@/components/features/landing/LandingFeatureList"

/**
 * ランディングの OGP の画像（app/sign-in/opengraph-image.jpg）の元の頁。見出し・4 つの機能の札・ボードの見本を 1200×630 の枠に並べる。
 * 画像は、この頁を 1200×630・動きを減らす設定（ルミが静止画になる）で撮り、JPEG にして置き換える
 */
export default function MockOgImagePage() {
  return (
    <div className="relative flex h-[630px] w-[1200px] items-center overflow-hidden pl-[72px]">
      <div className="w-[640px]">
        <p className="flex items-center gap-3">
          <span className="size-5 rounded-[5px] bg-primary shadow-glow-primary-sm" />
          <span className="font-code text-[26px] font-medium tracking-tight text-fg">tech-english</span>
        </p>
        <p className="mt-10 text-[58px] leading-[1.3] font-bold tracking-tight text-fg">
          公式ドキュメントの
          <br />
          英語を、1 マスずつ。
        </p>
        <p className="mt-6 text-[24px] text-fg-muted">エンジニアのための英語の学習アプリ</p>
        <ul className="mt-10 flex gap-3">
          {LANDING_FEATURES.map(feature => (
            <li key={feature.name} className="flex items-center gap-2.5 rounded-full border border-line-strong bg-surface/80 px-5 py-2.5 text-[22px] font-bold text-fg">
              <svg aria-hidden className="size-7 text-select" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} viewBox="0 0 24 24">
                <path d={feature.iconPath} />
              </svg>
              {feature.name}
            </li>
          ))}
        </ul>
      </div>
      {/**
        * ユニットの帯と説明は画像では小さくて読めないので外し、マスとルミを大きく見せる
        */}
      <div className="absolute top-[22px] right-[100px] w-[400px] origin-top scale-[1.18] [&_figcaption]:hidden [&>figure>div>div:first-child]:hidden">
        <LandingBoardSample />
      </div>
    </div>
  )
}
