import { useState } from 'react'
import BlobImage from '../components/BlobImage'
import PhotoViewer from '../components/PhotoViewer'
import { findWork } from '../data/works'
import { useStore, type PhotoMeta } from '../store/store'

export default function Photos() {
  const { photos, ready } = useStore()
  const [viewing, setViewing] = useState<PhotoMeta>()
  return (
    <div className="page">
      <div className="strip" />
      <header className="hello">
        <small>つくった さくひん</small>
        <h1>しゃしん</h1>
      </header>
      {ready && photos.length === 0 && <p className="empty">さくひんの ページで「しゃしんを とる」を おすと ここに ならぶよ</p>}
      <div className="album">
        {photos.map((p) => (
          <button key={p.id} className="pic" onClick={() => setViewing(p)} aria-label={`${findWork(p.workId)?.name ?? ''} の しゃしん`}>
            <BlobImage blob={p.thumb} alt="" />
            <span>{findWork(p.workId)?.name}</span>
          </button>
        ))}
      </div>
      {viewing && <PhotoViewer photo={viewing} onClose={() => setViewing(undefined)} showWork />}
    </div>
  )
}
