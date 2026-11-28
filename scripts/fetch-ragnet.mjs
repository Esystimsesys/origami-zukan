#!/usr/bin/env node
// RAG Music の恐竜・虫の折り紙まとめ記事から、作品名と折り方動画（YouTube）を取り込み、
// src/data/sources/ragnet.json を生成する。
//
// 記事に埋め込まれた構造化データ（JSON-LD の HowTo と VideoObject）だけを読む。
// 保存するのは作品名・記事のURL・動画のURLとサムネイルのURLだけ。
//
//   npm run fetch:ragnet              キャッシュを使って取り込む
//   npm run fetch:ragnet -- --refresh キャッシュを使わずに取り直す
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as cheerio from 'cheerio'
import { finishCategories } from './category-rules.mjs'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const CACHE_DIR = path.join(ROOT, '.cache', 'html', 'ragnet')
const OUT = path.join(ROOT, 'src', 'data', 'sources', 'ragnet.json')
const CACHE_DAYS = 30
const INTERVAL_MS = 500
const refresh = process.argv.includes('--refresh')

/**
 * 取り込む記事と、その作品のなかま。
 * なかまが null の記事（いろいろな作品のまとめ）は、名前から なかま が分かる作品だけを取る。
 */
export const ARTICLES = [
  { slug: 'dinosaur-origami', category: 'kyoryu' },
  { slug: 'dinosaur-easy-origami', category: 'kyoryu' },
  { slug: '3-years-dinosaur-easy-origami', category: 'kyoryu' },
  { slug: 'beetle-origami', category: 'mushi' },
  { slug: 'bug-easy-origami', category: 'mushi' },
  { slug: 'boy-origami', category: null },
  { slug: 'boy-easy-origami', category: null },
]

let lastFetch = 0

async function fetchPage(url) {
  const file = path.join(CACHE_DIR, new URL(url).pathname.replace(/[^a-zA-Z0-9._-]+/g, '_'))
  if (!refresh) {
    try {
      const s = await stat(file)
      if (Date.now() - s.mtimeMs < CACHE_DAYS * 86400_000) return await readFile(file, 'utf8')
    } catch {
      // キャッシュなし
    }
  }
  const wait = lastFetch + INTERVAL_MS - Date.now()
  if (wait > 0) await new Promise((r) => setTimeout(r, wait))
  lastFetch = Date.now()
  const res = await fetch(url, { headers: { 'User-Agent': 'origami-zukan-fetch/0.1 (personal index)' } })
  if (!res.ok) return null
  const html = await res.text()
  await mkdir(CACHE_DIR, { recursive: true })
  await writeFile(file, html)
  return html
}

/** 記事の JSON-LD から、作品（HowTo）と動画（VideoObject）の組を取り出す */
export function parseArticle(html) {
  const $ = cheerio.load(html)
  const nodes = []
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const data = JSON.parse($(el).text())
      const list = Array.isArray(data) ? data : (data['@graph'] ?? [data])
      nodes.push(...list)
    } catch {
      // 壊れた JSON-LD は読み飛ばす
    }
  })
  const videos = new Map(nodes.filter((n) => n['@type'] === 'VideoObject').map((n) => [n['@id'], n]))
  return nodes
    .filter((n) => n['@type'] === 'HowTo' && n.name)
    .map((n) => {
      const v = videos.get(n.video?.['@id'])
      return {
        name: String(n.name).trim(),
        url: n.url,
        description: n.review?.reviewBody,
        video: v?.contentUrl,
        thumb: v?.thumbnailUrl,
      }
    })
    .filter((w) => w.video)
}

/** 「夏にピッタリ！カブトムシの折り方」→「カブトムシ」のように、見出しの飾りを外す */
export function cleanRagName(title) {
  const last = title.split(/[！!]/).map((s) => s.trim()).filter(Boolean).pop() ?? title
  const name = last.replace(/(の)?(折り方|折りかた|おりかた|折り紙|おりがみ)(・折り紙)?$/, '').trim()
  return name || title.trim()
}

const youtubeId = (url) => url.match(/[?&]v=([\w-]{6,})/)?.[1] ?? url.match(/youtu\.be\/([\w-]{6,})/)?.[1]

async function main() {
  const out = new Map()
  for (const { slug, category } of ARTICLES) {
    for (let page = 1; page < 30; page++) {
      const url = `https://www.ragnet.co.jp/${slug}${page > 1 ? `/${page}` : ''}`
      const html = await fetchPage(url)
      if (!html) break
      const items = parseArticle(html)
      if (!items.length) break
      for (const w of items) {
        const vid = youtubeId(w.video)
        if (!vid) continue
        const name = cleanRagName(w.name)
        const cats = category ? [category] : finishCategories(new Set(), name)
        if (cats[0] === 'sonota') continue
        const id = `rag-${vid.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
        const prev = out.get(id)
        if (prev) {
          for (const c of cats) if (!prev.categories.includes(c)) prev.categories.push(c)
          continue
        }
        out.set(id, {
          id,
          name,
          description: w.description,
          categories: cats,
          url: w.url,
          // sddefault は 4:3 の上下に黒帯が入るので、一覧には 16:9 の mqdefault を使う。
          // 作品ページの大きな画像は sddefault を 16:9 に切り抜いて表示する
          image: w.thumb,
          thumb: w.thumb.replace(/\/(sd|hq|maxres)default\.jpg$/, '/mqdefault.jpg'),
          video: w.video,
        })
      }
    }
  }
  const list = [...out.values()].sort((a, b) => a.id.localeCompare(b.id))
  await mkdir(path.dirname(OUT), { recursive: true })
  await writeFile(OUT, `${JSON.stringify(list, null, 1)}\n`)
  const count = (c) => list.filter((w) => w.categories.includes(c)).length
  console.log(`works ${list.length} (kyoryu ${count('kyoryu')}, mushi ${count('mushi')})`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
