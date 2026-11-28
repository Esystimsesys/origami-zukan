import { Link, useSearchParams } from 'react-router'
import { WorkGrid } from '../components/WorkCard'
import { findWork, missingWork, type Work } from '../data/works'
import { useStore } from '../store/store'

type Show = 'all' | 'fav' | 'made'

export default function Library() {
  const { records, ready } = useStore()
  const [params, setParams] = useSearchParams()
  const show = (['fav', 'made'].includes(params.get('show') ?? '') ? params.get('show') : 'all') as Show
  // 新しく記録したものを先に
  const rs = [...records.values()].sort((a, b) => b.updatedAt - a.updatedAt)
  // ずかんから消えた作品も、記録が見えなくならないように代わりのカードで出す
  const pick = (f: (r: (typeof rs)[number]) => boolean) => rs.filter(f).map((r) => findWork(r.workId) ?? missingWork(r.workId, r.title))
  const lists: Record<Show, Work[]> = {
    all: pick(() => true),
    fav: pick((r) => r.favorite),
    made: pick((r) => r.madeDates.length > 0),
  }
  const chips: [Show, string][] = [['all', 'ぜんぶ'], ['fav', '★ おきにいり'], ['made', '✓ つくった']]
  return (
    <div className="page">
      <div className="strip" />
      <header className="hello">
        <small>あつめた おりがみ</small>
        <h1>マイライブラリ</h1>
        <Link to="/hozon" className="head-link">ほぞん・よみこみ</Link>
      </header>
      <div className="chips">
        {chips.map(([k, label]) => (
          <button key={k} className={`chip${show === k ? ' on' : ''}`} onClick={() => setParams(k === 'all' ? {} : { show: k }, { replace: true })}>
            {label} {lists[k].length}
          </button>
        ))}
      </div>
      {ready && lists[show].length === 0 && (
        <p className="empty">
          {show === 'made' ? 'さくひんの「つくった！」を おすと ここに あつまるよ' : 'さくひんの ☆ を おすと ここに あつまるよ'}
        </p>
      )}
      <WorkGrid works={lists[show]} />
    </div>
  )
}
