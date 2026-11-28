import { describe, expect, it } from 'vitest'
import { CATEGORIES } from './categories'
import { WORKS, interleave, search, worksIn } from './works'

describe('作品データ', () => {
  it('IDが重ならず、なかま・画像・元ページがそろっている', () => {
    const ids = new Set(WORKS.map((w) => w.id))
    expect(ids.size).toBe(WORKS.length)
    const known = new Set(CATEGORIES.map((c) => c.id))
    for (const w of WORKS) {
      expect(w.name, w.id).not.toBe('')
      expect(w.categories.length, w.id).toBeGreaterThan(0)
      for (const c of w.categories) expect(known.has(c), `${w.id} ${c}`).toBe(true)
      expect(w.url, w.id).toMatch(/^https:\/\//)
      expect(w.image, w.id).toMatch(/^https:\/\//)
      expect(w.thumb, w.id).toMatch(/^https:\/\//)
    }
  })

  it('虫と恐竜を厚めに持っている', () => {
    expect(worksIn('mushi').length).toBeGreaterThanOrEqual(60)
    expect(worksIn('kyoryu').length).toBeGreaterThanOrEqual(60)
  })

  it('取り込みが文字化けしていない', () => {
    expect(WORKS.filter((w) => /[縺謚繧�]/.test(w.name))).toEqual([])
  })
})

describe('search', () => {
  it('ひらがな・カタカナどちらでも見つかり、名前に入っているものが先', () => {
    const a = search('かぶとむし')
    expect(a.length).toBeGreaterThan(5)
    expect(search('カブトムシ').map((w) => w.id)).toEqual(a.map((w) => w.id))
    const firstDescOnly = a.findIndex((w) => !/かぶとむし|カブトムシ/.test(w.name))
    if (firstDescOnly >= 0) expect(a.slice(firstDescOnly).every((w) => !/かぶとむし|カブトムシ/.test(w.name))).toBe(true)
  })
})

describe('interleave', () => {
  it('リストから1件ずつ交互に取る', () => {
    expect(interleave([['1', '2', '3'], ['a']])).toEqual(['1', 'a', '2', '3'])
  })
})
