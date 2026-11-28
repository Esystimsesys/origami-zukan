import { useSearchParams } from 'react-router'
import SearchBox from '../components/SearchBox'
import { WorkGrid } from '../components/WorkCard'
import { search } from '../data/works'

export default function SearchPage() {
  const [params] = useSearchParams()
  const q = params.get('q') ?? ''
  const works = q ? search(q) : []
  return (
    <div className="page">
      <div className="strip" />
      <SearchBox key={q} initial={q} />
      <p className="count">{q ? `「${q}」 ${works.length}こ` : ''}</p>
      {q && works.length === 0 && <p className="empty">みつからなかったよ。ひらがなや カタカナでも さがしてみてね</p>}
      <WorkGrid works={works} tint />
    </div>
  )
}
