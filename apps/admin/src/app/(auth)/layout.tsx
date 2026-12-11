import React from "react"

import { AppLogo } from "@/components/layout/AppLogo"
import GridShape from "@/components/layout/GridShape"
import ThemeTogglerTwo from "@/components/layout/ThemeTogglerTwo"
import { appConfig } from "@/config/app"

/**
 * サインイン画面などの枠を表示する。左に画面（children）、広い画面では右にロゴとアプリの説明、右下にテーマの切り替えボタンを出す
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative p-6 bg-white z-1 dark:bg-gray-900 sm:p-0">
      <div className="relative flex lg:flex-row w-full h-screen justify-center flex-col  dark:bg-gray-900 sm:p-0">
        {children}
        <div className="lg:w-1/2 w-full h-full bg-brand-950 dark:bg-white/5 lg:grid items-center hidden">
          <div className="relative items-center justify-center  flex z-1">
            <GridShape />
            <div className="flex flex-col items-center max-w-xs">
              <AppLogo className="mb-4" tone="inverse" />
              <p className="text-center text-gray-400 dark:text-white/60">
                {appConfig.description}
              </p>
            </div>
          </div>
        </div>
        <div className="fixed bottom-6 right-6 z-50 hidden sm:block">
          <ThemeTogglerTwo />
        </div>
      </div>
    </div>
  )
}
