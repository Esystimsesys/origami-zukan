import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { getPhotos, getRecords, importAll, updateRecord, type Photo, type WorkRecord } from './db'
import { addMade, emptyRecord, isEmpty, mergeRecord, toggleFavorite } from './records'

const upd = (id: string, fn: (r: WorkRecord) => WorkRecord) => updateRecord(id, (cur) => fn(cur ?? emptyRecord(id)), isEmpty)

describe('updateRecord', () => {
  it('同時に行った変更が、どちらも残る（古い状態で上書きしない）', async () => {
    // 写真の保存中に★を付けた場合を想定し、2つの変更を同時に走らせる
    await Promise.all([upd('race', (r) => toggleFavorite(r, 1)), upd('race', (r) => addMade(r, '2026-11-25', 2))])
    const r = (await getRecords()).find((x) => x.workId === 'race')!
    expect(r.favorite).toBe(true)
    expect(r.madeDates).toEqual(['2026-11-25'])
  })

  it('空になった記録は消す', async () => {
    await upd('empty', (r) => toggleFavorite(r, 1))
    await upd('empty', (r) => toggleFavorite(r, 2))
    expect((await getRecords()).some((x) => x.workId === 'empty')).toBe(false)
  })
})

describe('importAll', () => {
  it('いまの記録に合わせ、同じ写真は増やさない', async () => {
    await upd('imp', (r) => addMade(r, '2026-11-20', 9))
    const photo: Photo = { id: 'ph1', workId: 'imp', createdAt: 1, image: new Blob(['a']), thumb: new Blob(['b']) }
    const incoming: WorkRecord = { workId: 'imp', favorite: true, madeDates: ['2026-11-01'], updatedAt: 1 }
    expect(await importAll([incoming], [photo], mergeRecord)).toEqual({ records: 1, photos: 1 })
    expect(await importAll([incoming], [photo], mergeRecord)).toEqual({ records: 1, photos: 0 })
    const r = (await getRecords()).find((x) => x.workId === 'imp')!
    expect(r).toMatchObject({ favorite: true, madeDates: ['2026-11-01', '2026-11-20'] })
    expect((await getPhotos()).filter((p) => p.id === 'ph1')).toHaveLength(1)
  })
})
