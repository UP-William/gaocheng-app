import { useCallback, useEffect, useMemo, useState } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import type { User } from './lib/types'
import { getCurrentUser, setSession } from './lib/auth'
import { AppearanceCtx, AuthCtx, ThemeCtx } from './lib/appctx'
import type { Theme } from './lib/appctx'
import { applyLook, DEFAULT_LOOK, loadLook, saveLook } from './lib/appearance'
import type { Look } from './lib/appearance'
import { seedDemo } from './lib/demo'
import { ToastProvider } from './components/Toast'
import { DialogProvider } from './components/Dialog'
import { NewProjectProvider } from './components/NewProject'
import { Layout } from './components/Layout'
import Login from './pages/Login'
import Home from './pages/Home'
import ProjectPage from './pages/Project'
import CalendarPage from './pages/Calendar'
import FilesPage from './pages/Files'
import MePage from './pages/Me'

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => {
    // 旧版本默认深色，升级到浅色版时一次性切换；之后尊重用户选择
    if (!localStorage.getItem('gc_theme_v2')) return 'light'
    return localStorage.getItem('gc_theme') === 'dark' ? 'dark' : 'light'
  })
  const [look, setLook] = useState<Look>(() => {
    const l = loadLook()
    applyLook(l)
    return l
  })
  const [user, setUser] = useState<User | null | undefined>(undefined)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('gc_theme', theme)
    localStorage.setItem('gc_theme_v2', '1')
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0B0B0C' : '#F3F3EE')
  }, [theme])

  useEffect(() => {
    applyLook(look)
    saveLook(look)
  }, [look])

  useEffect(() => {
    getCurrentUser()
      .then((u) => setUser(u ?? null))
      .catch(() => setUser(null))
  }, [])

  useEffect(() => {
    if (user) void seedDemo()
  }, [user])

  const logout = useCallback(() => {
    setSession(null)
    setUser(null)
  }, [])

  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), [])

  const auth = useMemo(
    () => ({ user: user ?? null, setUser: (u: User) => setUser(u), logout }),
    [user, logout],
  )
  const themeValue = useMemo(() => ({ theme, toggle }), [theme, toggle])

  const appearance = useMemo(
    () => ({
      look,
      setPalette: (id: string) => setLook((l) => ({ ...l, paletteId: id })),
      setCustomColor: (index: number, color: string) =>
        setLook((l) => {
          const custom = [...l.custom] as Look['custom']
          custom[index] = color
          return { ...l, custom, paletteId: 'custom' }
        }),
      setTexture: (texture: Look['texture']) => setLook((l) => ({ ...l, texture })),
      setLevel: (level: number) => setLook((l) => ({ ...l, level })),
      reset: () =>
        setLook({ ...DEFAULT_LOOK, custom: [...DEFAULT_LOOK.custom] as Look['custom'] }),
    }),
    [look],
  )

  if (user === undefined) {
    return (
      <div className="grid min-h-screen place-items-center bg-bg">
        <div className="flex flex-col items-center gap-4">
          <div className="grid h-14 w-14 animate-pulse place-items-center rounded-2xl bg-brand text-[22px] font-bold text-white shadow-brand">
            稿
          </div>
          <p className="text-[11px] tracking-[0.2em] text-mute">GAOCHENG</p>
        </div>
      </div>
    )
  }

  return (
    <AppearanceCtx.Provider value={appearance}>
      <ThemeCtx.Provider value={themeValue}>
        <ToastProvider>
          <DialogProvider>
            <AuthCtx.Provider value={auth}>
              <HashRouter>
                {user ? (
                  <NewProjectProvider>
                    <Routes>
                      <Route element={<Layout />}>
                        <Route path="/" element={<Home />} />
                        <Route path="/calendar" element={<CalendarPage />} />
                        <Route path="/files" element={<FilesPage />} />
                        <Route path="/me" element={<MePage />} />
                        <Route path="/project/:id" element={<ProjectPage />} />
                        <Route path="*" element={<Navigate to="/" replace />} />
                      </Route>
                    </Routes>
                  </NewProjectProvider>
                ) : (
                  <Routes>
                    <Route path="*" element={<Login onDone={(u) => setUser(u)} />} />
                  </Routes>
                )}
              </HashRouter>
            </AuthCtx.Provider>
          </DialogProvider>
        </ToastProvider>
      </ThemeCtx.Provider>
    </AppearanceCtx.Provider>
  )
}
