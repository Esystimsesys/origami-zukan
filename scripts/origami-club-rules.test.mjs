import { describe, expect, it } from 'vitest'
import { classify, cleanName, isEasy, toId } from './origami-club-rules.mjs'

describe('cleanName', () => {
  it('前置きと「・そのた」を外す', () => {
    expect(cleanName('折り紙・へらくれすおおかぶと')).toBe('へらくれすおおかぶと')
    expect(cleanName('おりがみ・ハンドバッグ')).toBe('ハンドバッグ')
    expect(cleanName('折り図｜へらくれすおおかぶと')).toBe('へらくれすおおかぶと')
    expect(cleanName('ぎがとのさうるす・そのた')).toBe('ぎがとのさうるす')
  })
})

describe('toId', () => {
  it('空白やかっこを含むパスもURLで使える形にする', () => {
    expect(toId('insect/stag beetle')).toBe('oc-insect-stag-beetle')
    expect(toId('animal/animal(big)/lion2')).toBe('oc-animal-animal-big-lion2')
  })
})

describe('classify', () => {
  const c = (name, lists = ['others']) => classify({ name, lists })

  it('元サイトの一覧でなかまを決める', () => {
    expect(c('カブトムシ', ['insect'])).toEqual(['mushi'])
    expect(c('らいおん', ['animal/animal(big)'])).toEqual(['doubutsu'])
    expect(c('いぬのかお', ['easy/animal-face'])).toEqual(['doubutsu'])
  })

  it('ほかの一覧に散らばった虫・恐竜を名前で拾う', () => {
    expect(c('ていらのさうるす')).toEqual(['kyoryu'])
    expect(c('ぷてらのどん')).toEqual(['kyoryu'])
    expect(c('おんぶてんとうむし', ['fun'])).toContain('mushi')
  })

  it('虫・恐竜は「どうぶつ」に重ねない', () => {
    expect(c('ぶらきおさうるす', ['animal/reptiles'])).toEqual(['kyoryu'])
  })

  it('名前の一部が似ているだけのものは拾わない', () => {
    expect(c('ダチョウ', ['animal/bard'])).toEqual(['doubutsu'])
    expect(c('ちょうちょううお', ['sea'])).toEqual(['umi'])
    expect(c('風船ウサギ', ['plane'])).toEqual(['asobu'])
    expect(c('きんぎょ', ['sea'])).toEqual(['umi'])
    expect(c('かぶと', ['traditional'])).toEqual(['dento'])
    expect(c('回る風車', ['fun'])).toEqual(['asobu'])
    expect(c('虫取り網', ['use'])).toEqual(['kazaru'])
  })

  it('どれにも当たらなければ そのほか', () => {
    expect(c('おとこのこのかお', ['easy/human-face'])).toEqual(['sonota'])
  })
})

describe('isEasy', () => {
  it('かんたん一覧に載っていれば true', () => {
    expect(isEasy(['easy/dinosaur'])).toBe(true)
    expect(isEasy(['insect'])).toBe(false)
  })
})
