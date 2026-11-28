import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { BackupError, makeBackup, parseBackup, toPhotos } from '../lib/backup'
import { getPhotos, getRecords, importAll } from '../lib/db'
import { mergeRecord } from '../lib/records'
import { today } from '../lib/date'
import { useStore } from '../store/store'

export default function Backup() {
  const { records, photos, reload } = useStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    setBusy(true)
    setMessage('')
    try {
      const data = await makeBackup(await getRecords(), await getPhotos())
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `origami-zukan-${today()}.json`
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
    } finally {
      setBusy(false)
    }
  }

  const load = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    setMessage('')
    try {
      // 形を確かめてから、記録と写真を1つのトランザクションでまとめて書く
      const backup = parseBackup(await file.text())
      const done = await importAll(backup.records, await toPhotos(backup), mergeRecord)
      await reload()
      setMessage(`よみこみました（きろく ${done.records}こ、あたらしい しゃしん ${done.photos}まい）`)
    } catch (e) {
      setMessage(e instanceof BackupError ? e.message : 'よみこめませんでした')
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="page pad">
      <Link to="/library" className="back-link">← マイライブラリ</Link>
      <h1 className="title">ほぞん・よみこみ</h1>
      <p className="note">
        きろくと しゃしんは この たんまつの なかだけに あります。きしゅへんこうの まえや、ときどき ファイルに ほぞんしておくと あんしんです。
      </p>
      <p className="note">いまの きろく {records.size}こ ・ しゃしん {photos.length}まい</p>
      <div className="stack">
        <button className="btn dark" onClick={save} disabled={busy}>ファイルに ほぞんする</button>
        <button className="btn" onClick={() => fileRef.current?.click()} disabled={busy}>ファイルから よみこむ</button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => load(e.target.files?.[0])} />
      </div>
      <p className="note small">よみこむと、いまの きろくに たされます（けされることは ありません）。</p>
      {message && <p className="message" role="status">{message}</p>}
    </div>
  )
}
