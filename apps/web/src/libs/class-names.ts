/**
 * 受け取ったクラスをそのまま返す。定数に置いたクラスを、この関数で包んで lint（`tailwindcss/no-custom-classname`）に調べさせる。
 * lint が調べるのは `className` と、eslint の設定の `callees` に書いた関数の引数だけで、ただの定数の中は見ないため
 */
export const defineClassNames = <T extends Record<string, string> | readonly string[] | string>(classNames: T): T => classNames
