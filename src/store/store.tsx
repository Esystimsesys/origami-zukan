import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as idb from '../lib/db'
import type { Photo, WorkRecord } from '../lib/db'
import { addMade, emptyRecord, isEmpty, removeMade, toggleFavorite, toRecord } from '../lib/records'
import { shrink } from '../lib/photo'
import { findWork } from '../data/works'

/** 写真の一覧で持つのは中身（Blob）を除いた情報だけ。画像はその都度読み込む */
export type PhotoMeta = Omit<Photo, 'image' | 'thumb'> & { thumb: Blob }

interface Store {
  ready: boolean
  records: Map<string, WorkRecord>
  photos: PhotoMeta[]
  record: (workId: string) => WorkRecord
  toggleFavorite: (workId: string) => Promise<void>
  addMade: (workId: string, date: string) => Promise<void>
  removeMade: (workId: string, date: string) => Promise<void>
  /** まだ「つくった」の記録がなければ、date で記録する（写真をとったとき） */
  addMadeIfNone: (workId: string, date: string) => Promise<void>
  addPhoto: (workId: string, file: File) => Promise<void>
  removePhoto: (id: string) => Promise<void>
  reload: () => Promise<void>
}

const Ctx = createContext<Store | null>(null)

/**
 * 記録に残す作品名。YouTube の作品名は API の規約で30日を超えて保存できないので残さない
 */
function titleFor(workId: string): string | undefined {
  const w = findWork(workId)
  return w && w.source !== 'youtube' ? w.name : undefined
}

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [records, setRecords] = useState(new Map<string, WorkRecord>())
  const [photos, setPhotos] = useState<PhotoMeta[]>([])

  const reload = useCallback(async () => {
    const [rs, ps] = await Promise.all([idb.getRecords(), idb.getPhotos()])
    // 形の違う記録が保存されていても画面が落ちないように、読むときにも確かめる
    const valid = rs.map(toRecord).filter((r): r is WorkRecord => !!r)
    setRecords(new Map(valid.map((r) => [r.workId, r])))
    setPhotos(ps.map(({ image: _image, ...p }) => p).sort((a, b) => b.createdAt - a.createdAt))
    setReady(true)
  }, [])

  useEffect(() => {
    reload().catch(() => setReady(true))
  }, [reload])

  const record = useCallback((workId: string) => records.get(workId) ?? emptyRecord(workId), [records])

  // 画面の状態ではなく、保存されている最新の記録に変更を当てる
  const update = useCallback(async (workId: string, fn: (r: WorkRecord) => WorkRecord) => {
    const title = titleFor(workId)
    const next = await idb.updateRecord(
      workId,
      (cur) => {
        const base = (cur && toRecord(cur)) ?? emptyRecord(workId)
        return fn(title ? { ...base, title } : base)
      },
      isEmpty,
    )
    setRecords((prev) => {
      const m = new Map(prev)
      if (isEmpty(next)) m.delete(next.workId)
      else m.set(next.workId, next)
      return m
    })
  }, [])

  const store = useMemo<Store>(
    () => ({
      ready,
      records,
      photos,
      record,
      toggleFavorite: (id) => update(id, (r) => toggleFavorite(r, Date.now())),
      addMade: (id, date) => update(id, (r) => addMade(r, date, Date.now())),
      removeMade: (id, date) => update(id, (r) => removeMade(r, date, Date.now())),
      addMadeIfNone: (id, date) => update(id, (r) => (r.madeDates.length ? r : addMade(r, date, Date.now()))),
      addPhoto: async (workId, file) => {
        const [image, thumb] = await Promise.all([shrink(file, 1600), shrink(file, 400, 0.8)])
        const photo: Photo = { id: newId(), workId, createdAt: Date.now(), image, thumb }
        await idb.putPhoto(photo)
        setPhotos((prev) => [{ id: photo.id, workId, createdAt: photo.createdAt, thumb }, ...prev])
      },
      removePhoto: async (id) => {
        await idb.deletePhoto(id)
        setPhotos((prev) => prev.filter((p) => p.id !== id))
      },
      reload,
    }),
    [ready, records, photos, record, update, reload],
  )

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider の外では使えません')
  return s
}
