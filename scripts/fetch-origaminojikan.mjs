#!/usr/bin/env node
// おりがみの時間（https://origaminojikan.com/）の作品（折り紙・単体）を取り込み、
// src/data/sources/origaminojikan.json を生成する。
//
// サイトの WordPress REST API（/wp-json/wp/v2/work）から読む。
// 利用規約は折り方の工程の転載・再編集を禁止しているので、保存するのは作品名・なかま・
// 作品ページと完成写真のURL・YouTube の動画URLだけにする。
//
//   npm run fetch:origaminojikan              キャッシュを使って取り込む
//   npm run fetch:origaminojikan -- --refresh キャッシュを使わずに取り直す
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { finishCategories } from './category-rules.mjs'

const API = 'https://origaminojikan.com/wp-json/wp/v2/'
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const CACHE_DIR = path.join(ROOT, '.cache', 'api', 'origaminojikan')
const OUT = path.join(ROOT, 'src', 'data', 'sources', 'origaminojikan.json')
const CACHE_DAYS = 30
const INTERVAL_MS = 500
const refresh = process.argv.includes('--refresh')

// サイトのカテゴリ（slug）→ アプリのなかま。季節・月のカテゴリはほぼ全作品に付くので使わない
const CATEGORY_RULES = {
  bugs: 'mushi',
  animals: 'doubutsu',
  birds: 'doubutsu',
  'water-creature': 'umi',
  traditional: 'dento',
  'fun-origami': 'asobu',
  vehicle: 'norimono',
  plants: 'hana',
  flower: 'hana',
  tree: 'hana',
  foods: 'hana',
  useful: 'kazaru',
  decorations: 'kazaru',
  wreath: 'kazaru',
  'clothes-accessories': 'kazaru',
}
// 「行事｜イベント」の下のカテゴリは きせつ・ぎょうじ にする
const EVENTS_PARENT = 'seasonal-events'

let lastFetch = 0

async function fetchJson(rel) {
  const file = path.join(CACHE_DIR, `${rel.replace(/[^a-zA-Z0-9._-]+/g, '_')}.json`)
  if (!refresh) {
    try {
      const s = await stat(file)
      if (Date.now() - s.mtimeMs < CACHE_DAYS * 86400_000) return JSON.parse(await readFile(file, 'utf8'))
    } catch {
      // キャッシュなし
    }
  }
  const wait = lastFetch + INTERVAL_MS - Date.now()
  if (wait > 0) await new Promise((r) => setTimeout(r, wait))
  lastFetch = Date.now()
  const res = await fetch(API + rel, { headers: { 'User-Agent': 'origami-zukan-fetch/0.1 (personal index)' } })
  if (res.status === 400) return null // ページの終わり
  if (!res.ok) throw new Error(`${res.status} ${rel}`)
  const data = await res.json()
  await mkdir(CACHE_DIR, { recursive: true })
  await writeFile(file, JSON.stringify(data))
  return data
}

const decode = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[\u200b-\u200d\ufeff]/g, '')
    .trim()

/** カテゴリID → アプリのなかま の対応表を作る */
export function categoryMap(wpCategories) {
  const bySlug = new Map(wpCategories.map((c) => [c.slug, c]))
  const events = bySlug.get(EVENTS_PARENT)?.id
  const map = new Map()
  for (const c of wpCategories) {
    if (CATEGORY_RULES[c.slug]) map.set(c.id, CATEGORY_RULES[c.slug])
    else if (events && c.parent === events) map.set(c.id, 'kisetsu')
  }
  return map
}

/** REST API の作品1件をアプリの形にする。写真のないものは除く */
export function toWork(w, catMap) {
  const html = w.content?.rendered ?? ''
  // 本文の最初の写真が完成写真（アイキャッチの場合と、図解の先頭の場合がある）
  const image = html.match(/<img[^>]+src="(https:\/\/origaminojikan\.com\/wp-content\/uploads\/[^"]+\.(?:jpe?g|png|webp))"/i)?.[1]
  if (!image) return undefined
  const youtube = html.match(/youtube(?:-nocookie)?\.com\/embed\/([\w-]{6,})/)?.[1]
  const name = decode(w.title?.rendered ?? '')
  // 月ごとのワークシート（印刷用のまとめ）は作品ではないので除く
  if (!name || /ワークシート/.test(name)) return undefined
  const cats = new Set(w.categories.map((id) => catMap.get(id)).filter(Boolean))
  return {
    id: `oj-${w.id}`,
    name,
    categories: finishCategories(cats, name),
    url: w.link,
    image,
    thumb: image,
    video: youtube ? `https://www.youtube.com/watch?v=${youtube}` : undefined,
  }
}

async function main() {
  const wpCategories = []
  for (let page = 1; ; page++) {
    const list = await fetchJson(`categories?per_page=100&page=${page}&_fields=id,slug,parent`)
    if (!list?.length) break
    wpCategories.push(...list)
    if (list.length < 100) break
  }
  const catMap = categoryMap(wpCategories)

  const out = []
  for (let page = 1; ; page++) {
    const list = await fetchJson(`work?per_page=100&page=${page}&_fields=id,title,link,categories,content`)
    if (!list?.length) break
    for (const w of list) {
      const work = toWork(w, catMap)
      if (work) out.push(work)
    }
    if (list.length < 100) break
  }
  out.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  await mkdir(path.dirname(OUT), { recursive: true })
  await writeFile(OUT, `${JSON.stringify(out, null, 1)}\n`)
  const count = (c) => out.filter((w) => w.categories.includes(c)).length
  console.log(`works ${out.length} (mushi ${count('mushi')}, kyoryu ${count('kyoryu')}, sonota ${count('sonota')})`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
