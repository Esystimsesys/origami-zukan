import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import BlobImage from '../components/BlobImage'
import PhotoViewer from '../components/PhotoViewer'
import { category } from '../data/categories'
import { findWork, missingWork, SOURCE_LABEL } from '../data/works'
import { shortDate, today } from '../lib/date'
import { pushRecent } from '../lib/recent'
import { useStore, type PhotoMeta } from '../store/store'
import NotFound from './NotFound'

export default function Detail() {
  const { id = '' } = useParams()
  const found = findWork(id)
  const navigate = useNavigate()
  const store = useStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [viewing, setViewing] = useState<PhotoMeta>()
  const [cheer, setCheer] = useState(false)

  useEffect(() => {
    if (found) pushRecent(found.id)
  }, [found])

  // ずかんから消えた作品でも、記録や写真が残っていれば見られるようにする
  const saved = store.records.get(id)
  const hasPhotos = store.photos.some((p) => p.workId === id)
  if (!found && !store.ready) return null
  if (!found && !saved && !hasPhotos) return <NotFound />
  const work = found ?? missingWork(id, saved?.title)
  const c = category(work.categories[0])
  const r = store.record(work.id)
  const photos = store.photos.filter((p) => p.workId === work.id)
  const madeToday = r.madeDates.includes(today())

  const made = async () => {
    await store.addMade(work.id, today())
    setCheer(true)
    setTimeout(() => setCheer(false), 1600)
  }

  const onFile = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true)
    setError('')
    try {
      for (const f of Array.from(files)) await store.addPhoto(work.id, f)
      await store.addMadeIfNone(work.id, today())
    } catch {
      setError('しゃしんを ほぞんできませんでした')
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const back = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(`/nakama/${c.id}`))

  // おりがみくらぶは「おりず」と「どうが」、おりがみの時間は図解と動画のある作品ページ、
  // RAG Music は YouTube の動画と紹介記事
  const links = work.missing ? [] : [
    work.diagram && { href: work.diagram, icon: '📄', label: 'おりずで みる', main: true },
    work.source === 'origaminojikan' && { href: work.url, icon: '📄', label: 'おりかたを みる', main: true },
    work.video && { href: work.video, icon: '🎬', label: 'どうがで みる', main: !work.diagram && work.source !== 'origaminojikan' },
    work.source !== 'origaminojikan' &&
      work.url !== work.video && { href: work.url, icon: '🌐', label: work.source === 'ragnet' ? 'しょうかいを よむ' : 'さいとで みる', main: false },
  ].filter((l) => !!l)

  return (
    <div className="page">
      <header className={`hero${work.missing ? ' is-missing' : ''}`} style={{ background: c.color }}>
        <button className="round-btn hero-back" onClick={back} aria-label="もどる">←</button>
        <button
          className={`round-btn hero-fav${r.favorite ? ' on' : ''}`}
          onClick={() => store.toggleFavorite(work.id)}
          aria-pressed={r.favorite}
          aria-label="おきにいり"
        >
          {r.favorite ? '★' : '☆'}
        </button>
        {!work.missing && (
          <div className="hero-img">
            <img src={work.image} alt={work.name} referrerPolicy="no-referrer" className={work.source === 'ragnet' || work.source === 'youtube' ? 'video-still' : undefined} />
          </div>
        )}
        <h1>{work.name}</h1>
        {work.missing ? (
          <p className="hero-meta">いまの ずかんには ない さくひん</p>
        ) : (
          <p className="hero-meta">
            {c.label}
            {work.easy && ' ・ かんたん'}
            {' ・ '}
            {SOURCE_LABEL[work.source]}
            {work.by && `（${work.by}）`}
          </p>
        )}
      </header>

      {work.missing && (
        <p className="missing-note">
          もとの サイトから なくなったか、さがしても でてこなくなった さくひんです。きろくと しゃしんは のこっています。
        </p>
      )}

      <div className="acts">
        {links.map((l) => (
          <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className={`act${l.main ? ' main' : ''}`}>
            <span className="act-icon" aria-hidden="true">{l.icon}</span>
            {l.label}
          </a>
        ))}
      </div>

      <div className="acts">
        <button className={`act done${madeToday ? ' is-done' : ''}`} onClick={made} disabled={madeToday}>
          <span className="act-icon" aria-hidden="true">🎉</span>
          {madeToday ? 'きょう つくった！' : 'つくった！'}
        </button>
        <button className="act photo" onClick={() => fileRef.current?.click()} disabled={busy}>
          <span className="act-icon" aria-hidden="true">📷</span>
          {busy ? 'ほぞんちゅう…' : 'しゃしんを とる'}
        </button>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => onFile(e.target.files)} data-testid="photo-input" />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {cheer && <div className="cheer" aria-live="polite">🎉 すごい！</div>}

      {photos.length > 0 && (
        <section>
          <h2 className="h">つくった しゃしん</h2>
          <div className="photos">
            {photos.map((p) => (
              <button key={p.id} className="ph" onClick={() => setViewing(p)} aria-label="しゃしんを ひらく">
                <BlobImage blob={p.thumb} alt="" />
              </button>
            ))}
          </div>
        </section>
      )}

      {r.madeDates.length > 0 && (
        <section>
          <h2 className="h">つくった ひ</h2>
          <ul className="dates">
            {[...r.madeDates].reverse().map((d) => (
              <li key={d}>
                {shortDate(d)}
                <button
                  onClick={() => confirm(`${shortDate(d)} の きろくを けしますか？`) && store.removeMade(work.id, d)}
                  aria-label={`${shortDate(d)} の きろくを けす`}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {work.description && <p className="desc">{work.description}</p>}
      {viewing && <PhotoViewer photo={viewing} onClose={() => setViewing(undefined)} />}
    </div>
  )
}
