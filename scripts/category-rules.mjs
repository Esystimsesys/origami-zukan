// どのサイトの作品にも使う、名前による なかま の振り分け。
// 名前で振り分けるなかま。虫・恐竜はほかの一覧にも散らばっているので名前でも拾う。
// 「かぶと（兜）」「ありがとう」「はちまき」のような取り違えを避けるため、語を限定する。
export const NAME_RULES = [
  ['kyoryu', /恐竜|きょうりゅう|サウルス|さうるす|ザウルス|ざうるす|ドン$|どん$|ティラノ|てぃらの|トリケラ|とりけら|ラプトル|らぷとる|ぷてら|プテラ/],
  ['mushi', /虫|むし|ムシ|蝶|ちょうちょ|チョウ|とんぼ|トンボ|蜻蛉|せみ|セミ|蝉|くわがた|クワガタ|ばった|バッタ|かまきり|カマキリ|てんとう|テントウ|ほたる|ホタル|こおろぎ|コオロギ|すずむし|みのむし|かたつむり|カタツムリ|^くも$|クモ|蜘蛛|さそり|サソリ|^あり$|^アリ$|蜂|みつばち|ミツバチ|^はち$|たがめ|タガメ|玉虫|あげは|アゲハ/],
  ['norimono', /くるま|クルマ|車|でんしゃ|電車|しんかんせん|新幹線|ばす$|バス$|ふね|船|ヨット|よっと|ひこうき|飛行機|ろけっと|ロケット|とらっく|トラック|ヘリコプター/],
]

// 恐竜として誤って拾わないもの（名前の末尾が「ドン」でも恐竜ではない）
const NOT_KYORYU = /きんぎょ|ぺんぎん|ペンギン|かめ|カメ|にんじゃ|忍者|どんぐり|ドングリ|うどん|ウドン|ぱんどん|ふうせん/
const NOT_MUSHI = /ダチョウ|だちょう|うお|魚|取り網/
const NOT_NORIMONO = /風船|ふうせん|風車|かざぐるま/

/**
 * サイトの分類から決めた なかま に、名前から分かる なかま を足して仕上げる。
 * @param {Set<string>} cats サイトの分類から決めた なかま（書きかえる）
 * @param {string} name 作品名
 * @returns {string[]} どれにも当てはまらなければ ['sonota']
 */
export function finishCategories(cats, name) {
  for (const [cat, re] of NAME_RULES) {
    if (!re.test(name)) continue
    if (cat === 'kyoryu' && NOT_KYORYU.test(name)) continue
    if (cat === 'mushi' && NOT_MUSHI.test(name)) continue
    if (cat === 'norimono' && NOT_NORIMONO.test(name)) continue
    cats.add(cat)
  }
  // 虫や恐竜と分かったものは「どうぶつ」に重ねない（一覧で同じ作品が何度も出ないように）
  if (cats.has('mushi') || cats.has('kyoryu')) cats.delete('doubutsu')
  return cats.size ? [...cats] : ['sonota']
}
