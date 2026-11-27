import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { CalendarDays, FolderOpen, House, Plus, UserRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '../lib/utils'
import { useAuth } from '../lib/appctx'
import { useNewProject } from './NewProject'

const ITEMS: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/', label: '项目', icon: House },
  { to: '/calendar', label: '日历', icon: CalendarDays },
  { to: '/files', label: '文件', icon: FolderOpen },
  { to: '/me', label: '我的', icon: UserRound },
]

export function Layout() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const { openNew } = useNewProject()
  const hideNav = pathname.startsWith('/project/')

  return (
    <div className="min-h-screen">
      {/* desktop top bar */}
      {!hideNav && (
        <header className="sticky top-0 z-40 hidden border-b border-line bg-bg/80 backdrop-blur-xl lg:block">
        <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center gap-7 px-8">
          <NavLink to="/" className="flex shrink-0 items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-brand text-[13px] font-bold text-white shadow-brand">
              稿
            </span>
            <span className="text-[15px] font-semibold leading-none tracking-wide">稿程</span>
          </NavLink>

          <nav className="flex items-center gap-1">
            {ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12.5px] transition',
                    isActive
                      ? 'bg-card font-medium text-ink shadow-soft'
                      : 'text-sub hover:bg-card hover:text-ink',
                  )
                }
              >
                <Icon size={15} strokeWidth={1.9} />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2.5">
            <button
              onClick={openNew}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[12.5px] font-medium text-bg transition hover:opacity-90 active:scale-95"
            >
              <Plus size={14} /> 新建项目
            </button>
            <NavLink
              to="/me"
              className="grid h-9 w-9 place-items-center rounded-full border border-line bg-card text-[12.5px] font-semibold text-sub shadow-soft"
            >
              {(user?.username || '访').slice(0, 1).toUpperCase()}
            </NavLink>
          </div>
        </div>
      </header>
      )}

      <main className={cn('mx-auto w-full max-w-[1180px]', !hideNav && 'pb-32 lg:pb-20')}>
        <Outlet />
      </main>

      {/* mobile floating pill nav */}
      {!hideNav && (
        <nav className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden">
          <div className="mx-auto flex h-[64px] max-w-md items-center rounded-[26px] border border-line bg-card px-1.5 shadow-[0_10px_40px_rgba(17,17,16,.16)]">
            {ITEMS.slice(0, 2).map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-[9.5px] transition',
                    isActive ? 'font-semibold text-ink' : 'text-mute',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} />
                    <span>{label}</span>
                  </>
                )}
              </NavLink>
            ))}

            <button
              onClick={openNew}
              aria-label="新建项目"
              className="-mt-7 grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full bg-brand text-white shadow-brand ring-[5px] ring-bg transition active:scale-95"
            >
              <Plus size={24} strokeWidth={2.4} />
            </button>

            {ITEMS.slice(2).map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-[9.5px] transition',
                    isActive ? 'font-semibold text-ink' : 'text-mute',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} />
                    <span>{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}
