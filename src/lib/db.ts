import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

/** 作品ごとの記録 */
export interface WorkRecord {
  workId: string
  favorite: boolean
  /** つくった日（YYYY-MM-DD）。同じ作品を何度もつくったら増える */
  madeDates: string[]
  updatedAt: number
  /** 記録したときの作品名。作品がずかんから消えても記録を見分けられるように残す */
  title?: string
}

/** 子どもがつくった作品の写真 */
export interface Photo {
  id: string
  workId: string
  createdAt: number
  /** 長辺 1600px までに縮めた JPEG */
  image: Blob
  /** 一覧用の長辺 400px の JPEG */
  thumb: Blob
}

interface Schema extends DBSchema {
  records: { key: string; value: WorkRecord }
  photos: { key: string; value: Photo; indexes: { byWork: string } }
}

const DB_NAME = 'origami-zukan'
let dbPromise: Promise<IDBPDatabase<Schema>> | undefined

export function db() {
  dbPromise ??= openDB<Schema>(DB_NAME, 1, {
    upgrade(d) {
      d.createObjectStore('records', { keyPath: 'workId' })
      d.createObjectStore('photos', { keyPath: 'id' }).createIndex('byWork', 'workId')
    },
  })
  return dbPromise
}

export const getRecords = async () => (await db()).getAll('records')

/**
 * 保存されている最新の記録に fn を当てて書き戻す（1つのトランザクションで読み書きする）。
 * 画面が持っている古い状態から書くと、ほかの操作で先に保存された内容を上書きしてしまうため。
 * 空になった記録は消す。書いた結果を返す。
 */
export async function updateRecord(
  workId: string,
  fn: (current: WorkRecord | undefined) => WorkRecord,
  isEmpty: (r: WorkRecord) => boolean,
): Promise<WorkRecord> {
  const tx = (await db()).transaction('records', 'readwrite')
  const next = fn(await tx.store.get(workId))
  if (isEmpty(next)) await tx.store.delete(workId)
  else await tx.store.put(next)
  await tx.done
  return next
}

export const getPhotos = async () => (await db()).getAll('photos')
export const putPhoto = async (p: Photo) => (await db()).put('photos', p)
export const deletePhoto = async (id: string) => (await db()).delete('photos', id)
export const getPhoto = async (id: string) => (await db()).get('photos', id)

/**
 * 読み込んだ記録と写真を、1つのトランザクションで今の記録に合わせる。
 * 途中で失敗したら何も書かれない。
 */
export async function importAll(
  records: WorkRecord[],
  photos: Photo[],
  merge: (current: WorkRecord, incoming: WorkRecord) => WorkRecord,
): Promise<{ records: number; photos: number }> {
  const tx = (await db()).transaction(['records', 'photos'], 'readwrite')
  const rs = tx.objectStore('records')
  const ps = tx.objectStore('photos')
  let added = 0
  for (const r of records) {
    const cur = await rs.get(r.workId)
    await rs.put(cur ? merge(cur, r) : r)
  }
  for (const p of photos) {
    if (await ps.get(p.id)) continue
    await ps.put(p)
    added++
  }
  await tx.done
  return { records: records.length, photos: added }
}
