import { describe, expect, it } from 'vitest'
import { categoryMap, toWork } from './fetch-origaminojikan.mjs'

const cats = categoryMap([
  { id: 19, slug: 'bugs', parent: 6 },
  { id: 10, slug: 'animals', parent: 6 },
  { id: 3, slug: 'seasonal-events', parent: 0 },
  { id: 9, slug: 'halloween', parent: 3 },
  { id: 25, slug: 'summer', parent: 23 },
])

const work = (over) => ({
  id: 1,
  title: { rendered: 'セミ&#8203;' },
  link: 'https://origaminojikan.com/20206#id_1',
  categories: [19, 25],
  content: {
    rendered:
      '<img src="https://i.moshimo.com/af/i/impression?a=1"><figure><img width="1080" src="https://origaminojikan.com/wp-content/uploads/2026/01/origami_1.jpg" class="wp-image-2"></figure>' +
      '<iframe src="https://www.youtube.com/embed/AbC-123_x"></iframe>',
  },
  ...over,
})

describe('おりがみの時間の取り込み', () => {
  it('サイトのカテゴリと名前から なかま を決め、季節のカテゴリは使わない。見えない文字は外す', () => {
    expect(toWork(work(), cats)).toEqual({
      id: 'oj-1',
      name: 'セミ',
      categories: ['mushi'],
      url: 'https://origaminojikan.com/20206#id_1',
      image: 'https://origaminojikan.com/wp-content/uploads/2026/01/origami_1.jpg',
      thumb: 'https://origaminojikan.com/wp-content/uploads/2026/01/origami_1.jpg',
      video: 'https://www.youtube.com/watch?v=AbC-123_x',
    })
    expect(toWork(work({ title: { rendered: 'おばけ' }, categories: [9] }), cats).categories).toEqual(['kisetsu'])
  })

  it('完成写真のない作品とワークシートは除く', () => {
    expect(toWork(work({ content: { rendered: '<p>なし</p>' } }), cats)).toBeUndefined()
    expect(toWork(work({ title: { rendered: '4月のおりがみワークシート' } }), cats)).toBeUndefined()
  })
})
