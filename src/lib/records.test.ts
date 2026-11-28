import { describe, expect, it } from 'vitest'
import { addMade, emptyRecord, isEmpty, mergeRecord, removeMade, toggleFavorite } from './records'

describe('records', () => {
  it('★の付け外しと、つくった日の追加・削除', () => {
    let r = emptyRecord('w1')
    r = toggleFavorite(r, 1)
    expect(r.favorite).toBe(true)
    r = addMade(r, '2026-11-25', 2)
    r = addMade(r, '2026-11-25', 3)
    r = addMade(r, '2026-11-20', 4)
    expect(r.madeDates).toEqual(['2026-11-20', '2026-11-25'])
    r = removeMade(toggleFavorite(r, 5), '2026-11-20', 6)
    r = removeMade(r, '2026-11-25', 7)
    expect(isEmpty(r)).toBe(true)
  })

  it('合わせるときは★を残し、日付を重ねない', () => {
    const a = { workId: 'w', favorite: false, madeDates: ['2026-11-01'], updatedAt: 10 }
    const b = { workId: 'w', favorite: true, madeDates: ['2026-11-01', '2026-10-01'], updatedAt: 5 }
    expect(mergeRecord(a, b)).toEqual({ workId: 'w', favorite: true, madeDates: ['2026-10-01', '2026-11-01'], updatedAt: 10 })
  })
})

describe('toRecord', () => {
  it('形の違う値は undefined、合っていれば日付をそろえて返す', async () => {
    const { toRecord } = await import('./records')
    expect(toRecord({ workId: 'w', favorite: true, updatedAt: 1 })).toBeUndefined()
    expect(toRecord(null)).toBeUndefined()
    expect(toRecord({ workId: 'w', favorite: false, madeDates: ['2026-11-02', '2026-11-01', '2026-11-02'], updatedAt: 1 })).toEqual({
      workId: 'w',
      favorite: false,
      madeDates: ['2026-11-01', '2026-11-02'],
      updatedAt: 1,
    })
  })
})
