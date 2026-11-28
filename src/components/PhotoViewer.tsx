import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getPhoto } from '../lib/db'
import { findWork } from '../data/works'
import { useStore, type PhotoMeta } from '../store/store'
import BlobImage from './BlobImage'

/** 写真を大きく見る。作品へのリンクと、けすボタンつき */
export default function PhotoViewer({ photo, onClose, showWork }: { photo: PhotoMeta; onClose: () => void; showWork?: boolean }) {
  const { removePhoto } = useStore()
  const [image, setImage] = useState<Blob>()
  const work = findWork(photo.workId)
  useEffect(() => {
    let alive = true
    void getPhoto(photo.id).then((p) => {
      if (alive) setImage(p?.image)
    })
    return () => {
      alive = false
    }
  }, [photo.id])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const remove = async () => {
    if (!confirm('この しゃしんを けしますか？')) return
    await removePhoto(photo.id)
    onClose()
  }
  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label="しゃしん">
      <button className="round-btn viewer-close" onClick={onClose} aria-label="とじる">✕</button>
      <div className="viewer-img">{image ? <BlobImage blob={image} alt={work?.name ?? 'しゃしん'} /> : <BlobImage blob={photo.thumb} alt="" />}</div>
      <div className="viewer-bar">
        <span>{new Date(photo.createdAt).toLocaleDateString('ja-JP')}</span>
        {showWork && work && (
          <Link to={`/w/${work.id}`} className="viewer-work">{work.name} ›</Link>
        )}
        <button className="viewer-del" onClick={remove}>けす</button>
      </div>
    </div>
  )
}
