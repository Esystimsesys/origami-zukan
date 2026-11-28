import type { CategoryId } from './categories'
import origamiClub from './sources/origami-club.json'
import origaminojikan from './sources/origaminojikan.json'
import ragnet from './sources/ragnet.json'

// YouTube の作品は API の規約で30日を超えて保存できないため Git に入れず、
// 公開時に取り込む（scripts/fetch-youtube.mjs）。ファイルが無ければ空にする
const youtubeFile = import.meta.glob<{ default: unknown[] }>('./sources/youtube.json', { eager: true })
const youtube = Object.values(youtubeFile)[0]?.default ?? []
import { normalize } from '../lib/text'

export type SourceId = 'origami-club' | 'origaminojikan' | 'ragnet' | 'youtube'

export interface Work {
  id: string
  source: SourceId
  name: string
  description?: string
  categories: CategoryId[]
  /** 元サイトの「かんたん」一覧に載っている */
  easy?: boolean
  /** 元サイトの作品ページ */
  url: string
  image: string
  thumb: string
  /** 折り図のページ */
  diagram?: string
  /** 折り方の動画（ページ） */
  video?: string
  /** YouTube のチャンネル名 */
  by?: string
  /** 記録はあるが、いまのずかんに無い作品（元サイトから消えた・YouTube の検索から外れた など） */
  missing?: boolean
}

export const SOURCE_LABEL: Record<SourceId, string> = {
  'origami-club': 'おりがみくらぶ',
  origaminojikan: 'おりがみの時間',
  ragnet: 'RAG Music',
  youtube: 'YouTube',
}

interface Raw {
  id: string
  name: string
  description?: string
  categories: string[]
  easy?: boolean
  url: string
  image: string
  thumb: string
  diagram?: string
  video?: string
  by?: string
}

const toWork = (source: SourceId) => (r: Raw): Work => ({
  id: r.id,
  source,
  name: r.name,
  description: r.description,
  categories: r.categories as CategoryId[],
  easy: r.easy,
  url: r.url,
  image: r.image,
  thumb: r.thumb,
  diagram: r.diagram,
  video: r.video,
  by: r.by,
})

/**
 * 全作品。なかまの中では、サイトごとに1件ずつ交互に並べて、
 * 件数の多いおりがみくらぶだけが続かないようにする。
 */
export const WORKS: Work[] = interleave([
  (origamiClub as Raw[]).map(toWork('origami-club')),
  (origaminojikan as Raw[]).map(toWork('origaminojikan')),
  (ragnet as Raw[]).map(toWork('ragnet')),
  (youtube as Raw[]).map(toWork('youtube')),
])

export function interleave<T>(lists: T[][]): T[] {
  const out: T[] = []
  const max = Math.max(...lists.map((l) => l.length))
  for (let i = 0; i < max; i++) for (const l of lists) if (i < l.length) out.push(l[i])
  return out
}

const byId = new Map(WORKS.map((w) => [w.id, w]))
export const findWork = (id: string | undefined) => (id ? byId.get(id) : undefined)

/** ずかんから消えた作品の代わりに表示する。記録に残した作品名があれば使う */
export function missingWork(id: string, title?: string): Work {
  return { id, source: 'origami-club', name: title ?? 'みつからない さくひん', categories: ['sonota'], url: '', image: '', thumb: '', missing: true }
}

export const worksIn = (cat: CategoryId) => WORKS.filter((w) => w.categories.includes(cat))

const index = new Map(WORKS.map((w) => [w.id, normalize(`${w.name} ${w.description ?? ''}`)]))

export function search(query: string, works: Work[] = WORKS): Work[] {
  const words = query.split(/\s+/).map(normalize).filter(Boolean)
  if (!words.length) return works
  const hits = works.filter((w) => words.every((q) => index.get(w.id)!.includes(q)))
  // 名前に入っているものを先に
  const inName = (w: Work) => words.every((q) => normalize(w.name).includes(q))
  return [...hits.filter(inName), ...hits.filter((w) => !inName(w))]
}
