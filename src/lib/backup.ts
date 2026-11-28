import type { Photo, WorkRecord } from './db'
import { toRecord } from './records'

export interface BackupPhoto {
  id: string
  workId: string
  createdAt: number
  image: string
  thumb: string
}

export interface BackupFile {
  app: 'origami-zukan'
  version: 1
  exportedAt: string
  records: WorkRecord[]
  photos: BackupPhoto[]
}

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })

const toBlob = async (dataUrl: string) => (await fetch(dataUrl)).blob()

export async function makeBackup(records: WorkRecord[], photos: Photo[], now = new Date()): Promise<BackupFile> {
  return {
    app: 'origami-zukan',
    version: 1,
    exportedAt: now.toISOString(),
    records,
    photos: await Promise.all(
      photos.map(async (p) => ({
        id: p.id,
        workId: p.workId,
        createdAt: p.createdAt,
        image: await toDataUrl(p.image),
        thumb: await toDataUrl(p.thumb),
      })),
    ),
  }
}

const IMAGE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/
const shortText = (v: unknown) => typeof v === 'string' && v.length > 0 && v.length <= 200

function toPhoto(x: unknown): BackupPhoto | undefined {
  if (!x || typeof x !== 'object') return undefined
  const p = x as Record<string, unknown>
  if (!shortText(p.id) || !shortText(p.workId)) return undefined
  if (typeof p.createdAt !== 'number' || !Number.isFinite(p.createdAt)) return undefined
  if (typeof p.image !== 'string' || !IMAGE.test(p.image)) return undefined
  if (typeof p.thumb !== 'string' || !IMAGE.test(p.thumb)) return undefined
  return { id: p.id as string, workId: p.workId as string, createdAt: p.createdAt, image: p.image, thumb: p.thumb }
}

export class BackupError extends Error {}

/**
 * 保存ファイルを読み、すべての記録と写真の形を確かめる。
 * 1件でも形が違えば、何も書かずに全体を断る（壊れた記録を保存して画面が開けなくなるのを防ぐ）。
 */
export function parseBackup(text: string): BackupFile {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new BackupError('ファイルを よめませんでした')
  }
  const d = data as Record<string, unknown> | null
  if (d?.app !== 'origami-zukan' || d.version !== 1 || !Array.isArray(d.records) || !Array.isArray(d.photos)) {
    throw new BackupError('おりがみずかんの バックアップファイルでは ありません')
  }
  const records = d.records.map(toRecord)
  const photos = d.photos.map(toPhoto)
  if (records.some((r) => !r) || photos.some((p) => !p)) {
    throw new BackupError('ファイルの なかみが こわれているので よみこめませんでした')
  }
  return {
    app: 'origami-zukan',
    version: 1,
    exportedAt: typeof d.exportedAt === 'string' ? d.exportedAt : '',
    records: records as WorkRecord[],
    photos: photos as BackupPhoto[],
  }
}

/** 写真の画像（data URL）を Blob に戻す */
export async function toPhotos(backup: BackupFile): Promise<Photo[]> {
  return Promise.all(
    backup.photos.map(async (p) => ({ id: p.id, workId: p.workId, createdAt: p.createdAt, image: await toBlob(p.image), thumb: await toBlob(p.thumb) })),
  )
}
