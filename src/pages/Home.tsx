import { Link } from 'react-router'
import Art from '../components/Art'
import SearchBox from '../components/SearchBox'
import { CATEGORIES } from '../data/categories'
import { findWork, worksIn } from '../data/works'
import { recentIds } from '../lib/recent'
import WorkCard from '../components/WorkCard'

export default function Home() {
  const recent = recentIds().map(findWork).filter((w) => !!w)
  return (
    <div className="page">
      <div className="strip" />
      <header className="hello">
        <small>きょうは なにを おる？</small>
        <h1>おりがみずかん</h1>
      </header>
      <SearchBox />
      <div className="cats">
        {CATEGORIES.map((c, i) => (
          <Link key={c.id} to={`/nakama/${c.id}`} className={`cat${i < 2 ? ' big' : ''}`} style={{ background: c.color }}>
            {c.label}
            <small>{worksIn(c.id).length}こ</small>
            <Art shape={c.icon} color="#ffffff" className="cat-art" />
          </Link>
        ))}
      </div>
      {recent.length > 0 && (
        <section>
          <h2 className="h">さいきん みた</h2>
          <div className="row">
            {recent.map((w) => (
              <WorkCard key={w.id} work={w} tint />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
