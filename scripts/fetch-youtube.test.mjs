import { describe, expect, it } from 'vitest'
import { QUERIES, cleanVideoTitle, seconds, toWork } from './fetch-youtube.mjs'

describe('cleanVideoTitle', () => {
  it('かっこ・ハッシュタグ・英語の併記・飾りを外して作品名にする', () => {
    expect(cleanVideoTitle('【折り紙】簡単！ティラノサウルスの折り方 Origami T-Rex #shorts')).toBe('ティラノサウルス')
    expect(cleanVideoTitle('折り紙で作る立体カブトムシ｜おりがみチャンネル')).toBe('立体カブトムシ')
    expect(cleanVideoTitle('🦖恐竜 トリケラトプスの作り方【おりがみ】')).toBe('恐竜 トリケラトプス')
    expect(cleanVideoTitle('Origami Dinosaur')).toBe('Origami Dinosaur')
  })
})

describe('seconds', () => {
  it('ISO 8601 の長さを秒にする', () => {
    expect(seconds('PT1H2M3S')).toBe(3723)
    expect(seconds('PT45S')).toBe(45)
    expect(seconds(undefined)).toBe(0)
  })
})

describe('toWork', () => {
  const item = (title) => ({ id: { videoId: 'Ab_C-1' }, snippet: { title, channelTitle: 'おりがみ&amp;ちゃんねる' } })
  const detail = (duration) => ({ contentDetails: { duration } })

  it('折り紙の動画を作品の形にする', () => {
    expect(toWork(item('【折り紙】ステゴサウルスの折り方'), detail('PT8M'), 'kyoryu')).toEqual({
      id: 'yt-ab-c-1',
      name: 'ステゴサウルス',
      by: 'おりがみ&ちゃんねる',
      categories: ['kyoryu'],
      url: 'https://www.youtube.com/watch?v=Ab_C-1',
      image: 'https://i.ytimg.com/vi/Ab_C-1/hqdefault.jpg',
      thumb: 'https://i.ytimg.com/vi/Ab_C-1/mqdefault.jpg',
      video: 'https://www.youtube.com/watch?v=Ab_C-1',
    })
  })

  it('折り紙でない動画と、短すぎる・長すぎる動画は除く', () => {
    expect(toWork(item('恐竜のおもちゃ開封'), detail('PT5M'), 'kyoryu')).toBeUndefined()
    expect(toWork(item('折り紙ガチャ開封'), detail('PT5M'), 'kyoryu')).toBeUndefined()
    expect(toWork(item('折り紙 恐竜'), detail('PT20S'), 'kyoryu')).toBeUndefined()
    expect(toWork(item('折り紙 恐竜 作業ライブ'), detail('PT2H'), 'kyoryu')).toBeUndefined()
  })
})

describe('QUERIES', () => {
  it('1日の search.list の上限（100回）に収まる', () => {
    expect(QUERIES.length).toBeLessThanOrEqual(100)
  })
})
