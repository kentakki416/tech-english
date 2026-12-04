/* eslint-disable no-console */
import { readFile } from "node:fs/promises"
import { createServer } from "node:http"
import path from "node:path"

import { LUMI_OUTPUT_DIR } from "../src/targets"

import { buildHtml, bundlePage } from "./bundle-page"

const CONTENT_TYPES: Record<string, string | undefined> = {
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
}

const PORT = Number(process.env.CHARACTER_3D_PREVIEW_PORT ?? 3990)
const charactersDir = path.resolve(__dirname, "../../..", LUMI_OUTPUT_DIR, "..")

const BODY = `<style>
body { background: #161728; color: #c8cae0; font: 14px system-ui; margin: 24px; }
.row { align-items: flex-end; display: flex; gap: 24px; }
#sprite { background-repeat: no-repeat; height: 195px; width: 195px; }
</style>
<div class="row"><canvas id="model"></canvas><div id="sprite" title="書き出したシート"></div></div>
<p><select id="pose"></select> <label><input id="spin" type="checkbox"> 回す</label> <button id="jump" type="button">ジャンプ（3D と書き出したシート）</button></p>
<div class="row"><canvas id="lantern"></canvas><div id="lantern-sprite" style="background-repeat:no-repeat;height:240px;width:240px" title="書き出したシート"></div></div>
<p><button id="open" type="button">蛍籠を開く（3D と書き出したシート）</button></p>`

const main = async () => {
  const html = buildHtml(await bundlePage("preview-page"), BODY)
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost")
    if (url.pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html)
      return
    }
    const file = path.resolve(charactersDir, `.${url.pathname.replace(/^\/characters/, "")}`)
    if (!url.pathname.startsWith("/characters/") || !file.startsWith(`${charactersDir}${path.sep}`)) {
      res.writeHead(404).end()
      return
    }
    const contentType = CONTENT_TYPES[path.extname(file)]
    if (!contentType) {
      res.writeHead(404).end()
      return
    }
    readFile(file).then((body) => {
      res.writeHead(200, { "content-type": contentType }).end(body)
    }, () => res.writeHead(404).end())
  })
  server.listen(PORT, "127.0.0.1", () => console.log(`http://127.0.0.1:${PORT}/`))
}

main().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
