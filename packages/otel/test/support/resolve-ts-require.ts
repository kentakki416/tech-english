import { registerHooks } from "node:module"

/**
 * src のモジュールが拡張子を付けずに require した相対パスを、同じ名前の .ts のファイルに解決する Node の hook を登録する
 */
export const registerTsRequireResolution = (): void => {
  registerHooks({
    resolve: (specifier, context, nextResolve) => {
      try {
        return nextResolve(specifier, context)
      } catch (err: unknown) {
        if (!specifier.startsWith(".")) throw err
        return { ...nextResolve(`${specifier}.ts`, context), format: "module-typescript" }
      }
    },
  })
}
