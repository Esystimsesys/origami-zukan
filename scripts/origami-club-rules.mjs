// おりがみくらぶの作品を、アプリの「なかま」に振り分けるルール。
// 取り込みスクリプトとテストの両方から使う。
import { finishCategories } from './category-rules.mjs'

/** <title> の「折り紙・」「折り図｜」などの前置きと「・そのた」を外す */
export function cleanName(title) {
  return title
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(折り紙|折紙|おりがみ|折り図)\s*[・｜|:：-]\s*/, '')
    .replace(/\s*[｜|]\s*おりがみくらぶ.*$/, '')
    .replace(/[・･]\s*その(た|他)$/, '')
    .trim()
}

/** 作品ページのパス（なかま/作品）から、URLで使えるIDを作る */
export function toId(key) {
  return `oc-${key.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
}

// 元サイトの一覧（ディレクトリ）→ アプリのなかま。前方一致で、先に書いたものを優先する
const LIST_RULES = [
  ['insect', 'mushi'],
  ['easy/dinosaur', 'kyoryu'],
  ['animal', 'doubutsu'],
  ['pet', 'doubutsu'],
  ['easy/animal', 'doubutsu'],
  ['easy/animal-face', 'doubutsu'],
  ['sea', 'umi'],
  ['easy/sea', 'umi'],
  ['traditional', 'dento'],
  ['fun', 'asobu'],
  ['plane', 'asobu'],
  ['easy/vehicle', 'norimono'],
  ['flower', 'hana'],
  ['fruit', 'hana'],
  ['snack', 'hana'],
  ['nature', 'hana'],
  ['easy/flowers', 'hana'],
  ['easy/food', 'hana'],
  ['xmas', 'kisetsu'],
  ['valentine', 'kisetsu'],
  ['holloween', 'kisetsu'],
  ['tanabata', 'kisetsu'],
  ['hina', 'kisetsu'],
  ['setubun', 'kisetsu'],
  ['easter', 'kisetsu'],
  ['nenga', 'kisetsu'],
  ['season', 'kisetsu'],
  ['mother', 'kisetsu'],
  ['father', 'kisetsu'],
  ['accessories', 'kazaru'],
  ['fashion', 'kazaru'],
  ['use', 'kazaru'],
  ['fumiture', 'kazaru'],
  ['decorate', 'kazaru'],
  ['kusudama', 'kazaru'],
  ['unit', 'kazaru'],
  ['craft', 'kazaru'],
  ['newspaper', 'kazaru'],
  ['longsize', 'kazaru'],
]

const EASY = /^easy(\/|$)/

/**
 * @param {{name: string, keywords?: string[], lists: string[], description?: string}} work
 * @returns {string[]} なかまのID。どれにも当てはまらなければ ['sonota']
 */
export function classify({ name, lists }) {
  const cats = new Set()
  for (const list of lists) {
    const hit = LIST_RULES.find(([prefix]) => list === prefix || list.startsWith(`${prefix}/`))
    if (hit) cats.add(hit[1])
  }
  return finishCategories(cats, name)
}

/** おりがみくらぶの「かんたん」一覧に載っている作品 */
export function isEasy(lists) {
  return lists.some((l) => EASY.test(l))
}
