import { createContext, useContext } from 'react'
import type { User } from './types'
import { DEFAULT_LOOK } from './appearance'
import type { Look, Texture } from './appearance'

export const AuthCtx = createContext<{
  user: User | null
  setUser: (u: User) => void
  logout: () => void
}>({ user: null, setUser: () => {}, logout: () => {} })

export const useAuth = () => useContext(AuthCtx)

export type Theme = 'dark' | 'light'

export const ThemeCtx = createContext<{ theme: Theme; toggle: () => void }>({
  theme: 'light',
  toggle: () => {},
})

export const useTheme = () => useContext(ThemeCtx)

export const AppearanceCtx = createContext<{
  look: Look
  setPalette: (id: string) => void
  setCustomColor: (index: number, color: string) => void
  setTexture: (texture: Texture) => void
  setLevel: (level: number) => void
  reset: () => void
}>({
  look: DEFAULT_LOOK,
  setPalette: () => {},
  setCustomColor: () => {},
  setTexture: () => {},
  setLevel: () => {},
  reset: () => {},
})

export const useAppearance = () => useContext(AppearanceCtx)
