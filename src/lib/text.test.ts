import { describe, expect, it } from 'vitest'
import { normalize } from './text'

describe('normalize', () => {
  it('カタカナ・全角・空白のゆれをそろえる', () => {
    expect(normalize('カブトムシ')).toBe(normalize('かぶとむし'))
    expect(normalize('ＡＢＣ　ステゴ')).toBe('abcすてご')
  })
})
