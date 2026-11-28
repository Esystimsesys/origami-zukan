import type { ShapeId } from '../components/shapes'

export type CategoryId =
  | 'mushi'
  | 'kyoryu'
  | 'doubutsu'
  | 'umi'
  | 'dento'
  | 'asobu'
  | 'norimono'
  | 'hana'
  | 'kisetsu'
  | 'kazaru'
  | 'sonota'

export interface Category {
  id: CategoryId
  label: string
  color: string
  icon: ShapeId
}

/** ホームに並べる順。子どもが好きな むし・きょうりゅう を先頭にする */
export const CATEGORIES: Category[] = [
  { id: 'mushi', label: 'むし', color: '#4fae3a', icon: 'kabuto' },
  { id: 'kyoryu', label: 'きょうりゅう', color: '#f27a2a', icon: 'trex' },
  { id: 'doubutsu', label: 'どうぶつ', color: '#b0784a', icon: 'cat' },
  { id: 'umi', label: 'うみ・みず', color: '#2b9bc4', icon: 'fish' },
  { id: 'dento', label: 'でんとう', color: '#ec4f86', icon: 'tsuru' },
  { id: 'asobu', label: 'あそべる', color: '#4a6fd4', icon: 'plane' },
  { id: 'norimono', label: 'のりもの', color: '#e0483e', icon: 'car' },
  { id: 'hana', label: 'はな・たべもの', color: '#d94fae', icon: 'tulip' },
  { id: 'kisetsu', label: 'きせつ・ぎょうじ', color: '#22a596', icon: 'star' },
  { id: 'kazaru', label: 'かざる・つかう', color: '#8a62cf', icon: 'heart' },
  { id: 'sonota', label: 'そのほか', color: '#7d8691', icon: 'paper' },
]

const byId = new Map(CATEGORIES.map((c) => [c.id, c]))

export function category(id: CategoryId): Category {
  return byId.get(id) ?? byId.get('sonota')!
}

export function isCategoryId(id: string | undefined): id is CategoryId {
  return !!id && byId.has(id as CategoryId)
}
