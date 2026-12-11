import Image from "next/image"
import React from "react"

/**
 * 画像を 3 列に並べる見本（狭い画面では 1 列）
 */
export default function ThreeColumnImageGrid() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      <div>
        <Image
          src="/images/demo/grid-image/image-04.png"
          alt=" grid"
          className="w-full border border-gray-200 rounded-xl dark:border-gray-800"
          width={338}
          height={192}
        />
      </div>

      <div>
        <Image
          src="/images/demo/grid-image/image-05.png"
          alt=" grid"
          className="w-full border border-gray-200 rounded-xl dark:border-gray-800"
          width={338}
          height={192}
        />
      </div>

      <div>
        <Image
          src="/images/demo/grid-image/image-06.png"
          alt=" grid"
          className="w-full border border-gray-200 rounded-xl dark:border-gray-800"
          width={338}
          height={192}
        />
      </div>
    </div>
  )
}
