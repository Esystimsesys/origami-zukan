import { describe, expect, it } from 'vitest'
import { cleanRagName, parseArticle } from './fetch-ragnet.mjs'

describe('cleanRagName', () => {
  it('見出しの飾りと「の折り方」を外す', () => {
    expect(cleanRagName('夏にピッタリ！カブトムシの折り方')).toBe('カブトムシ')
    expect(cleanRagName('かわいいミツバチの折り方')).toBe('かわいいミツバチ')
    expect(cleanRagName('スピノサウルス')).toBe('スピノサウルス')
  })
})

describe('parseArticle', () => {
  it('JSON-LD の HowTo と動画を組にする。動画のないものは除く', () => {
    const ld = {
      '@graph': [
        { '@type': 'HowTo', name: 'ティラノサウルス', url: 'https://hoiku.ragnet.co.jp/x#s1', video: { '@id': '#video1' } },
        { '@type': 'HowTo', name: '動画なし', url: 'https://hoiku.ragnet.co.jp/x#s2' },
        { '@type': 'VideoObject', '@id': '#video1', contentUrl: 'https://www.youtube.com/watch?v=abc123', thumbnailUrl: 'https://i.ytimg.com/vi/abc123/sddefault.jpg' },
      ],
    }
    const html = `<script type="application/ld+json">${JSON.stringify(ld)}</script><script type="application/ld+json">{broken</script>`
    expect(parseArticle(html)).toEqual([
      {
        name: 'ティラノサウルス',
        url: 'https://hoiku.ragnet.co.jp/x#s1',
        description: undefined,
        video: 'https://www.youtube.com/watch?v=abc123',
        thumb: 'https://i.ytimg.com/vi/abc123/sddefault.jpg',
      },
    ])
  })
})
