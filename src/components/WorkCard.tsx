import { Link } from 'react-router'
import { category } from '../data/categories'
import type { Work } from '../data/works'
import { useStore } from '../store/store'
import Art from './Art'
import BlobImage from './BlobImage'

export default function WorkCard({ work, tint, color: fixed }: { work: Work; tint?: boolean; color?: string }) {
  const { record, photos, toggleFavorite } = useStore()
  const r = record(work.id)
  const own = photos.filter((p) => p.workId === work.id)
  const color = fixed ?? category(work.categories[0]).color
  // リンクの中にボタンを入れられないので、★ボタンはリンクと並べてカードの右上に重ねる
  return (
    <div className={`card${tint ? ' tint' : ''}`} style={{ ['--c' as string]: color }}>
      <Link to={`/w/${work.id}`} className="card-link">
        <div className="card-img">
          {own.length ? (
            <BlobImage blob={own[0].thumb} alt="" className="cover" />
          ) : work.missing ? (
            <Art shape="paper" color="#b9b9b9" className="card-missing" />
          ) : (
            <img src={work.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" className={work.source === 'ragnet' || work.source === 'youtube' ? 'cover' : undefined} />
          )}
          {r.madeDates.length > 0 && <span className="rib">✓ つくった</span>}
          {own.length > 0 && <span className="cnt">📷 {own.length}</span>}
        </div>
        <div className="card-name">{work.name}</div>
      </Link>
      <button
        type="button"
        className={`card-fav${r.favorite ? ' on' : ''}`}
        onClick={() => toggleFavorite(work.id)}
        aria-pressed={r.favorite}
        aria-label={`${work.name}を おきにいり`}
      >
        {r.favorite ? '★' : '☆'}
      </button>
    </div>
  )
}

/** color を渡すと、なかまのページのようにカードの色をそろえる */
export function WorkGrid({ works, tint, color }: { works: Work[]; tint?: boolean; color?: string }) {
  return (
    <div className="grid">
      {works.map((w) => (
        <WorkCard key={w.id} work={w} tint={tint} color={color} />
      ))}
    </div>
  )
}
