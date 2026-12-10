/**
 * robots.txt の User-agent と照合するボットの名前。サイトの管理者はこの名前で止められる（robots.txt を守る）
 */
export const CRAWLER_NAME = "TechEnglishBot"

/**
 * 取得先の管理者がどのサービスのボットか分かるようにする
 */
export const COLLECTOR_USER_AGENT = `${CRAWLER_NAME}/1.0`
