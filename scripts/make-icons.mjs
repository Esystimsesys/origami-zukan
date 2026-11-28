#!/usr/bin/env node
// public/favicon.svg から PWA のアイコン（PNG）を作る。Playwright のブラウザで描画する。
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const pub = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'public')
const svg = await readFile(path.join(pub, 'favicon.svg'), 'utf8')
const browser = await chromium.launch()
const page = await browser.newPage()
for (const [file, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<style>*{margin:0}svg{width:${size}px;height:${size}px;display:block}</style>${svg}`)
  await page.screenshot({ path: path.join(pub, file), omitBackground: false })
}
await browser.close()
