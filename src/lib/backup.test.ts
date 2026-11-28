import { describe, expect, it } from 'vitest'
import { BackupError, parseBackup, toPhotos } from './backup'

const png = 'data:image/png;base64,iVBORw0KGgo='

const valid = {
  app: 'origami-zukan',
  version: 1,
  exportedAt: '2026-11-25T00:00:00.000Z',
  records: [{ workId: 'w1', favorite: true, madeDates: ['2026-11-01'], updatedAt: 1, title: 'かぶと' }],
  photos: [{ id: 'p1', workId: 'w1', createdAt: 1, image: png, thumb: png }],
}

const parse = (over: object) => () => parseBackup(JSON.stringify({ ...valid, ...over }))

describe('parseBackup', () => {
  it('形の合ったファイルを読む', async () => {
    const b = parseBackup(JSON.stringify(valid))
    expect(b.records).toEqual(valid.records)
    const [photo] = await toPhotos(b)
    expect(photo.image.size).toBeGreaterThan(0)
  })

  it('JSON でないファイル・ほかのアプリのファイルは断る', () => {
    expect(() => parseBackup('not json')).toThrow(BackupError)
    expect(() => parseBackup('{"app":"other"}')).toThrow('バックアップファイルでは ありません')
  })

  it('記録や写真が1件でも壊れていれば全体を断る', () => {
    const broken = 'ファイルの なかみが こわれている'
    expect(parse({ records: [{ workId: 'w1', favorite: true, updatedAt: 1 }] })).toThrow(broken) // madeDates なし
    expect(parse({ records: [{ workId: 'w1', favorite: 'yes', madeDates: [], updatedAt: 1 }] })).toThrow(broken)
    expect(parse({ records: [{ workId: 'w1', favorite: true, madeDates: ['きのう'], updatedAt: 1 }] })).toThrow(broken)
    expect(parse({ records: [{ workId: 'w1', favorite: true, madeDates: [], updatedAt: 'x' }] })).toThrow(broken)
    expect(parse({ photos: [{ id: 'p1', workId: 'w1', createdAt: 1, image: 'https://example.com/a.jpg', thumb: png }] })).toThrow(broken)
    expect(parse({ photos: [{ id: 'p1', createdAt: 1, image: png, thumb: png }] })).toThrow(broken)
  })
})
