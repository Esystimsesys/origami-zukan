#!/usr/bin/env node
// YouTube の折り紙の動画を、YouTube Data API v3 で探して src/data/sources/youtube.json を生成する。
//
// API キーは環境変数 YOUTUBE_API_KEY、なければ macOS のキーチェーン
// （サービス名 origami-zukan-youtube）から読む。キーが無ければ何もしない。
//
// YouTube API の規約で、取得したデータ（タイトルなど）は30日を超えて保存しない。
// そのため youtube.json は Git に入れず、公開時に CI が毎回取り直す（.github/workflows/deploy.yml）。
//
//   npm run fetch:youtube
import { execFileSync } from 'node:child_process'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { finishCategories } from './category-rules.mjs'

const API = 'https://www.googleapis.com/youtube/v3/'
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const SOURCES = path.join(ROOT, 'src', 'data', 'sources')
const OUT = path.join(SOURCES, 'youtube.json')

/**
 * 検索することば と、見つかった動画の なかま。
 * search.list は1回100ユニット・1日100回までなので、ことばの数はその範囲におさめる。
 */
export const QUERIES = [
  ...[
    'ティラノサウルス', 'トリケラトプス', 'ステゴサウルス', 'プテラノドン', 'ブラキオサウルス',
    'スピノサウルス', 'アンキロサウルス', 'パラサウロロフス', 'ヴェロキラプトル', 'イグアノドン',
    'ディプロドクス', 'モササウルス', 'プレシオサウルス', 'パキケファロサウルス', 'アロサウルス',
    '恐竜 簡単', '恐竜 立体', '恐竜 子供',
  ].map((q) => ({ q: `折り紙 ${q}`, category: 'kyoryu' })),
  ...[
    'カブトムシ', 'クワガタ', 'ヘラクレスオオカブト', 'セミ', 'トンボ', 'カマキリ', 'バッタ',
    'てんとう虫', 'ちょうちょ', 'ホタル', '虫 簡単',
  ].map((q) => ({ q: `折り紙 ${q}`, category: 'mushi' })),
]

// 折り紙の動画だけを残す。ほかの工作・ゲーム実況・おもちゃ紹介などを除く
const ORIGAMI = /折り紙|折紙|おりがみ|オリガミ|origami/i
const NOT_ORIGAMI = /粘土|ねんど|レゴ|LEGO|プラモ|マイクラ|Minecraft|ガチャ|開封|ゲーム|実況|ペーパークラフト|切り絵/i

function apiKey() {
  if (process.env.YOUTUBE_API_KEY) return process.env.YOUTUBE_API_KEY
  if (process.platform !== 'darwin') return undefined
  try {
    return execFileSync('security', ['find-generic-password', '-s', 'origami-zukan-youtube', '-w'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return undefined
  }
}

async function call(method, params, key) {
  const url = new URL(method, API)
  for (const [k, v] of Object.entries({ ...params, key })) url.searchParams.set(k, String(v))
  const res = await fetch(url)
  if (!res.ok) {
    const body = await res.text()
    // キーをログに出さない
    throw new Error(`${method} ${res.status}: ${body.slice(0, 300)}`)
  }
  return res.json()
}

const decode = (s) =>
  s
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')

/**
 * 動画のタイトルから作品名を作る。
 * 「【折り紙】簡単！ティラノサウルスの折り方 Origami T-Rex #shorts」→「ティラノサウルス」
 */
export function cleanVideoTitle(title) {
  let s = decode(title)
    .replace(/#\S+/g, ' ')
    .replace(/[【[［(（〔<＜《].*?[】\]］)）〕>＞》]/g, ' ')
    .replace(/\p{Extended_Pictographic}|️/gu, ' ')
  // 英語の併記（「… Origami T-Rex」）と、区切り記号の後ろの付け足しを落とす
  s = s.split(/\s*[|｜/／]\s*/)[0]
  s = s.replace(/\s+(how to|origami|easy|tutorial)\b.*$/i, '')
  // 「簡単！」「子供でも作れる」のような飾りを外し、「〜の折り方」で終わらせない
  const parts = s.split(/[！!？?。]/).map((p) => p.trim()).filter(Boolean)
  const main = parts.find((p) => /の?(折り方|折りかた|おりかた|作り方)/.test(p)) ?? parts.pop() ?? s
  const name = main
    .replace(/(折り紙|折紙|おりがみ)(で(作る|つくる|折る|おる)|で|の)?/g, '')
    .replace(/の?(簡単な|かんたんな)?(折り方|折りかた|おりかた|作り方|つくりかた)(を紹介|解説)?.*$/, '')
    .replace(/^(簡単|かんたん)(な|に)?/, '')
    .replace(/\s+/g, ' ')
    .trim()
  return name || decode(title).trim()
}

/** ISO 8601 の動画の長さ（PT1H2M3S）を秒にする */
export function seconds(iso) {
  const m = iso?.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/)
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0
}

/** 検索結果と動画の詳細から、作品に使う動画を選んで形をそろえる */
export function toWork(item, detail, category) {
  const title = item.snippet.title
  if (!ORIGAMI.test(title) || NOT_ORIGAMI.test(title)) return undefined
  // 折り方の説明にならない短すぎる動画と、まとめ・ライブ配信の長い動画を除く
  const sec = seconds(detail?.contentDetails?.duration)
  if (sec < 45 || sec > 40 * 60) return undefined
  const id = item.id.videoId
  const name = cleanVideoTitle(title)
  const cats = finishCategories(new Set([category]), name)
  return {
    id: `yt-${id.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name,
    by: decode(item.snippet.channelTitle),
    categories: cats,
    url: `https://www.youtube.com/watch?v=${id}`,
    image: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    thumb: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
    video: `https://www.youtube.com/watch?v=${id}`,
  }
}

/** ほかのサイトの作品として取り込み済みの動画ID */
async function knownVideoIds() {
  const ids = new Set()
  for (const file of ['ragnet.json', 'origaminojikan.json']) {
    try {
      for (const w of JSON.parse(await readFile(path.join(SOURCES, file), 'utf8'))) {
        const id = w.video?.match(/[?&]v=([\w-]+)/)?.[1]
        if (id) ids.add(id)
      }
    } catch {
      // まだ取り込んでいないサイトは飛ばす
    }
  }
  return ids
}

async function main() {
  const key = apiKey()
  if (!key) {
    console.log('YOUTUBE_API_KEY がないので YouTube の取り込みを飛ばします')
    return
  }
  const known = await knownVideoIds()
  const found = new Map() // 動画ID → { item, category }
  for (const { q, category } of QUERIES) {
    const res = await call('search', {
      part: 'snippet',
      type: 'video',
      q,
      maxResults: 25,
      regionCode: 'JP',
      relevanceLanguage: 'ja',
      safeSearch: 'strict',
    }, key)
    for (const item of res.items ?? []) {
      const id = item.id?.videoId
      if (id && !known.has(id) && !found.has(id)) found.set(id, { item, category })
    }
  }
  // 長さは videos.list でまとめて取る（50件で1ユニット）
  const details = new Map()
  const ids = [...found.keys()]
  for (let i = 0; i < ids.length; i += 50) {
    const res = await call('videos', { part: 'contentDetails', id: ids.slice(i, i + 50).join(',') }, key)
    for (const v of res.items ?? []) details.set(v.id, v)
  }
  const out = []
  for (const [id, { item, category }] of found) {
    const w = toWork(item, details.get(id), category)
    if (w) out.push(w)
  }
  out.sort((a, b) => a.id.localeCompare(b.id))
  await mkdir(SOURCES, { recursive: true })
  await writeFile(OUT, `${JSON.stringify(out, null, 1)}\n`)
  const count = (c) => out.filter((w) => w.categories.includes(c)).length
  console.log(`found ${found.size} / works ${out.length} (kyoryu ${count('kyoryu')}, mushi ${count('mushi')})`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
