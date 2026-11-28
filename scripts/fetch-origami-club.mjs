#!/usr/bin/env node
// おりがみくらぶ（https://www.origami-club.com/ ・リンクフリー）の作品一覧を取り込み、
// src/data/sources/origami-club.json を生成する。
//
// 保存するのは作品名・説明・なかま・元ページと画像のURLだけ。画像そのものは保存せず、
// アプリが元サイトから表示する。HTML は .cache/html/ に残し、30日たったら取り直す。
//
//   npm run fetch:origami-club              キャッシュを使って取り込む
//   npm run fetch:origami-club -- --refresh キャッシュを使わずに取り直す
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as cheerio from 'cheerio'
import { classify, cleanName, isEasy, toId } from './origami-club-rules.mjs'

const BASE = 'https://www.origami-club.com/'
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const CACHE_DIR = path.join(ROOT, '.cache', 'html', 'origami-club')
const OUT = path.join(ROOT, 'src', 'data', 'sources', 'origami-club.json')
const CACHE_DAYS = 30
const INTERVAL_MS = 300
const refresh = process.argv.includes('--refresh')

// 作品の一覧ではないページ（リンク集・サイト案内・作家紹介など）
const SKIP_SECTIONS = new Set(['link', 'site', 'artist', 'orikata', 'kids', 'abc', '123', '3d'])

let lastFetch = 0

/** ページごとに Shift_JIS と UTF-8 が混在するので、meta の charset を見て読み分ける */
export function decodeHtml(buf) {
  const head = Buffer.from(buf).subarray(0, 2048).toString('latin1')
  const charset = head.match(/charset=["']?([\w-]+)/i)?.[1]?.toLowerCase() ?? 'shift_jis'
  return new TextDecoder(/utf-?8/.test(charset) ? 'utf-8' : 'shift_jis').decode(buf)
}

/** サイト内の相対パス（例: insect/hercules/index.html）のHTMLを返す。無ければ null */
async function fetchPage(relPath) {
  const file = path.join(CACHE_DIR, relPath.replace(/[^a-zA-Z0-9._-]+/g, '_'))
  if (!refresh) {
    try {
      const s = await stat(file)
      if (Date.now() - s.mtimeMs < CACHE_DAYS * 86400_000) return decodeHtml(await readFile(file))
    } catch {
      // キャッシュなし
    }
  }
  const wait = lastFetch + INTERVAL_MS - Date.now()
  if (wait > 0) await new Promise((r) => setTimeout(r, wait))
  lastFetch = Date.now()
  const res = await fetch(new URL(encodeURI(relPath), BASE), {
    headers: { 'User-Agent': 'origami-zukan-fetch/0.1 (personal index)' },
  })
  if (!res.ok) return null
  const buf = Buffer.from(await res.arrayBuffer())
  await mkdir(CACHE_DIR, { recursive: true })
  await writeFile(file, buf)
  return decodeHtml(buf)
}

/** href をサイト内の「ディレクトリ/index.html」の相対パスにする。対象外は undefined */
function sitePath(href, pagePath) {
  if (!href || /^(mailto:|#|javascript:)/i.test(href.trim())) return undefined
  let url
  try {
    url = new URL(href.trim(), new URL(encodeURI(pagePath), BASE))
  } catch {
    return undefined
  }
  if (url.origin !== new URL(BASE).origin) return undefined
  const p = decodeURI(url.pathname).replace(/^\//, '')
  if (!p.endsWith('/index.html')) return undefined
  if (SKIP_SECTIONS.has(p.split('/')[0])) return undefined
  return p
}

const dirOf = (p) => p.replace(/\/index\.html$/, '')

/**
 * 一覧ページか作品ページかを見分け、一覧なら子のページ（画像つきのリンク）を返す。
 * 作品ページにも「折り図」の子ページへのリンクが1つあるが、画像が diagram.gif なので区別できる。
 */
export function listedChildren(html, pagePath) {
  const $ = cheerio.load(html)
  const base = dirOf(pagePath)
  const children = new Map()
  $('a[href]').each((_, a) => {
    const img = $(a).find('img').attr('src')
    if (!img || /diagram|video|back|top|print/i.test(img)) return
    const p = sitePath($(a).attr('href'), pagePath)
    if (!p || p === pagePath) return
    if (children.has(p)) return
    children.set(p, new URL(encodeURI(img), new URL(encodeURI(pagePath), BASE)).href)
  })
  // トップとなかまの入口は常に一覧。その下は、自分の下の階層に作品が3つ以上並んでいれば一覧
  // （作品ページは同じなかまの関連作品へのリンクを持つことがあるので、下の階層だけを数える）
  if (pagePath === 'index.html' || pagePath.split('/').length === 2) return { isList: true, children }
  const below = [...children.keys()].filter((p) => p.startsWith(`${base}/`))
  return { isList: below.length >= 3, children }
}

export function parseWork(html, pagePath) {
  const $ = cheerio.load(html)
  const pageUrl = new URL(encodeURI(pagePath), BASE)
  const title = cleanName($('title').first().text())
  let description = ''
  $('td').each((_, td) => {
    if (description) return
    const text = $(td).text().replace(/\s+/g, ' ').trim()
    if (title && text.startsWith(title) && text.length > title.length + 4 && text.length < 300) {
      description = text.slice(title.length).trim()
    }
  })
  const photo = $('img[src]')
    .map((_, img) => $(img).attr('src'))
    .get()
    .find((src) => /^[^./][^/]*\.(jpe?g|png|gif)$/i.test(src))
  const linkWith = (test) => {
    const a = $('a[href]').toArray().find((el) => test($(el).attr('href'), $(el).find('img').attr('src') ?? ''))
    return a ? new URL($(a).attr('href'), pageUrl).href : undefined
  }
  return {
    title,
    description,
    keywords: ($('meta[name="keywords"]').attr('content') ?? '').split(/[,、]/).map((s) => s.trim()).filter(Boolean),
    photo: photo ? new URL(encodeURI(photo), pageUrl).href : undefined,
    diagram: linkWith((href, img) => /^zu\.html$/i.test(href) || /diagram/i.test(img)),
    video: linkWith((href, img) => /^video\.html$/i.test(href) || /video/i.test(img)),
  }
}

async function main() {
  // 一覧ページを幅優先でたどり、そこに並ぶ作品ページを集める
  const queue = ['index.html']
  const visited = new Set(queue)
  const works = new Map() // 作品のパス → { lists: Set<一覧のディレクトリ>, thumb }
  const workHtml = new Map()
  while (queue.length) {
    const page = queue.shift()
    const html = await fetchPage(page)
    if (!html) continue
    const { isList, children } = listedChildren(html, page)
    if (!isList) {
      workHtml.set(page, html)
      continue
    }
    for (const [child, thumb] of children) {
      if (page !== 'index.html') {
        const w = works.get(child) ?? { lists: new Set(), thumb }
        w.lists.add(dirOf(page))
        works.set(child, w)
      }
      if (!visited.has(child)) {
        visited.add(child)
        queue.push(child)
      }
    }
  }

  const out = []
  let skipped = 0
  for (const [page, w] of works) {
    const html = workHtml.get(page)
    if (!html) continue // 一覧ページだった
    const d = parseWork(html, page)
    if (!d.title) {
      skipped++
      continue
    }
    const key = dirOf(page)
    const lists = [...w.lists].sort()
    out.push({
      id: toId(key),
      name: d.title,
      description: d.description || undefined,
      categories: classify({ name: d.title, keywords: d.keywords, lists, description: d.description }),
      easy: isEasy(lists) || undefined,
      lists,
      url: new URL(`${encodeURI(key)}/`, BASE).href,
      image: d.photo ?? w.thumb,
      thumb: w.thumb ?? d.photo,
      diagram: d.diagram,
      video: d.video,
    })
  }
  // 「sea dog」と「sea-dog」のように、別のパスが同じIDになることがある。
  // 同じ名前なら同じ作品として1つにし、違う名前なら番号を付けて分ける
  const seen = new Map()
  const unique = []
  for (const w of out) {
    const prev = seen.get(w.id)
    if (prev?.name === w.name) continue
    if (prev) w.id = `${w.id}-${[...seen.keys()].filter((k) => k.startsWith(w.id)).length + 1}`
    seen.set(w.id, w)
    unique.push(w)
  }
  out.length = 0
  out.push(...unique)
  out.sort((a, b) => a.id.localeCompare(b.id))
  await mkdir(path.dirname(OUT), { recursive: true })
  await writeFile(OUT, `${JSON.stringify(out, null, 1)}\n`)
  console.log(`pages ${visited.size} / works ${out.length} / skipped ${skipped}`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
