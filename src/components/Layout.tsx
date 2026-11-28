import { NavLink, Outlet, useLocation } from 'react-router'
import { useEffect } from 'react'

const TABS = [
  { to: '/', label: 'さがす', icon: '🔍', match: (p: string) => p === '/' || /^\/(nakama|sagasu|w)\b/.test(p) },
  { to: '/library', label: 'マイライブラリ', icon: '📚', match: (p: string) => p.startsWith('/library') },
  { to: '/photos', label: 'しゃしん', icon: '📷', match: (p: string) => p.startsWith('/photos') },
]

export default function Layout() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <div className="app">
      <main className="main">
        <Outlet />
      </main>
      <nav className="tabbar" aria-label="メニュー">
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} className={() => `tab${t.match(pathname) ? ' on' : ''}`} aria-current={t.match(pathname) ? 'page' : undefined}>
            <span className="tab-icon" aria-hidden="true">{t.icon}</span>
            {t.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
