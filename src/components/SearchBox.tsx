import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'

export default function SearchBox({ initial = '' }: { initial?: string }) {
  const [q, setQ] = useState(initial)
  const navigate = useNavigate()
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (q.trim()) navigate(`/sagasu?q=${encodeURIComponent(q.trim())}`)
  }
  return (
    <form className="search" role="search" onSubmit={submit}>
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="なまえで さがす（かぶとむし など）"
        aria-label="なまえで さがす"
        enterKeyHint="search"
      />
      <button type="submit" aria-label="さがす">🔍</button>
    </form>
  )
}
