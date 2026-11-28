import type { WorkRecord } from './db'

export const emptyRecord = (workId: string): WorkRecord => ({ workId, favorite: false, madeDates: [], updatedAt: 0 })

export const isEmpty = (r: WorkRecord) => !r.favorite && r.madeDates.length === 0

/** 2つの記録を合わせる。★はどちらかに付いていれば残し、つくった日は重ねずに合わせる */
export function mergeRecord(a: WorkRecord, b: WorkRecord): WorkRecord {
  return {
    workId: a.workId,
    favorite: a.favorite || b.favorite,
    madeDates: [...new Set([...a.madeDates, ...b.madeDates])].sort(),
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
    ...((a.title ?? b.title) !== undefined ? { title: a.title ?? b.title } : {}),
  }
}

const DATE = /^\d{4}-\d{2}-\d{2}$/

/**
 * 保存されていた（または読み込んだ）値が記録の形になっているかを確かめ、形をそろえて返す。
 * 形が違えば undefined。
 */
export function toRecord(x: unknown): WorkRecord | undefined {
  if (!x || typeof x !== 'object') return undefined
  const r = x as Record<string, unknown>
  if (typeof r.workId !== 'string' || !r.workId || r.workId.length > 200) return undefined
  if (typeof r.favorite !== 'boolean') return undefined
  if (!Array.isArray(r.madeDates) || !r.madeDates.every((d) => typeof d === 'string' && DATE.test(d))) return undefined
  if (typeof r.updatedAt !== 'number' || !Number.isFinite(r.updatedAt)) return undefined
  if (r.title !== undefined && (typeof r.title !== 'string' || r.title.length > 200)) return undefined
  return {
    workId: r.workId,
    favorite: r.favorite,
    madeDates: [...new Set(r.madeDates as string[])].sort(),
    updatedAt: r.updatedAt,
    ...(r.title !== undefined ? { title: r.title as string } : {}),
  }
}

export function toggleFavorite(r: WorkRecord, now: number): WorkRecord {
  return { ...r, favorite: !r.favorite, updatedAt: now }
}

export function addMade(r: WorkRecord, date: string, now: number): WorkRecord {
  if (r.madeDates.includes(date)) return r
  return { ...r, madeDates: [...r.madeDates, date].sort(), updatedAt: now }
}

export function removeMade(r: WorkRecord, date: string, now: number): WorkRecord {
  return { ...r, madeDates: r.madeDates.filter((d) => d !== date), updatedAt: now }
}
