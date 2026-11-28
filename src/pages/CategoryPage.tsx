import { Link, useParams, useSearchParams } from 'react-router'
import Art from '../components/Art'
import { WorkGrid } from '../components/WorkCard'
import { category, isCategoryId } from '../data/categories'
import { worksIn } from '../data/works'
import NotFound from './NotFound'

export default function CategoryPage() {
  const { cat } = useParams()
  const [params, setParams] = useSearchParams()
  if (!isCategoryId(cat)) return <NotFound />
  const c = category(cat)
  const all = worksIn(cat)
  const easyCount = all.filter((w) => w.easy).length
  const easy = params.get('easy') === '1' && easyCount > 0
  const works = easy ? all.filter((w) => w.easy) : all
  return (
    <div className="page">
      <header className="cat-head" style={{ background: c.color }}>
        <Link to="/" className="round-btn" aria-label="もどる">←</Link>
        <h1>{c.label}</h1>
        <Art shape={c.icon} color="#ffffff" className="cat-head-art" />
      </header>
      {easyCount > 0 && (
        <div className="chips">
          <button className={`chip${easy ? '' : ' on'}`} onClick={() => setParams({}, { replace: true })}>
            ぜんぶ {all.length}
          </button>
          <button className={`chip${easy ? ' on' : ''}`} onClick={() => setParams({ easy: '1' }, { replace: true })}>
            かんたん {easyCount}
          </button>
        </div>
      )}
      <WorkGrid works={works} tint color={c.color} />
    </div>
  )
}
