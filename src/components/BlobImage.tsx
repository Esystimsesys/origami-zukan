import { useEffect, useState } from 'react'

/** IndexedDB の写真（Blob）を表示する。画面から消えたら URL を解放する */
export default function BlobImage({ blob, alt, className }: { blob: Blob; alt: string; className?: string }) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    const u = URL.createObjectURL(blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [blob])
  return url ? <img src={url} alt={alt} className={className} /> : null
}
