import Image from "next/image"

/**
 * 利用者のアイコンを丸く描く。avatarUrl があればその画像を、無ければ名前の頭文字（大文字）を出し、名前（無ければ「ユーザー」）で読み上げる
 */
export function UserAvatar({
  avatarUrl,
  className,
  name,
  size,
}: {
  avatarUrl: string | null
  /**
   * 表示の大きさ（size-*）はここで決める
   */
  className: string
  name: string | null
  /**
   * 画像の取得の大きさ（px）
   */
  size: number
}) {
  const label = name ?? "ユーザー"
  if (avatarUrl) {
    return (
      <Image
        alt={label}
        className={`shrink-0 rounded-full border border-line-strong bg-raised ${className}`}
        height={size}
        src={avatarUrl}
        width={size}
      />
    )
  }
  return (
    <span
      aria-label={label}
      className={`grid shrink-0 place-items-center rounded-full border border-line-strong bg-raised font-semibold text-fg ${className}`}
      role="img"
    >
      {name?.charAt(0).toUpperCase() ?? ""}
    </span>
  )
}
