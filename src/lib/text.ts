/** カタカナ→ひらがな、全角英数→半角、小文字化、空白除去。検索の表記ゆれを吸収する */
export function normalize(s: string): string {
  return s
    .normalize('NFKC')
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[ー－‐]/g, 'ー')
    .replace(/\s+/g, '')
    .toLowerCase()
}
