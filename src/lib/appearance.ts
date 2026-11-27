export type Texture = 'solid' | 'silk' | 'dots'

export type Look = {
  paletteId: string
  custom: [string, string, string, string]
  texture: Texture
  level: number
}

export type Palette = {
  id: string
  name: string
  note: string
  colors: [string, string, string, string]
}

/** 四色一组：主色 / 副色 / 暖雾 / 冷雾，都取自莫奈画里的灰调 */
export const PALETTES: Palette[] = [
  { id: 'gaocheng', name: '稿红', note: '品牌原色', colors: ['#FF2E4D', '#FF6B81', '#FFD9C6', '#E6E1FF'] },
  { id: 'lily', name: '睡莲', note: '蓝绿紫', colors: ['#5E7F9E', '#8FB3A7', '#C9BBD8', '#F0D9C4'] },
  { id: 'sunrise', name: '日出', note: '橙粉蓝', colors: ['#DF7358', '#F2B57F', '#9DB8C9', '#F6E6CF'] },
  { id: 'poppy', name: '罂粟', note: '砖红草绿', colors: ['#B8453C', '#E39A55', '#6F8A68', '#F2E1BF'] },
  { id: 'mist', name: '雾', note: '灰蓝藕粉', colors: ['#6F8494', '#A7B6BE', '#C7BEC3', '#ECE6DC'] },
  { id: 'meadow', name: '草甸', note: '绿黄紫', colors: ['#5F8451', '#C7B25B', '#B4A2C8', '#EEE9D6'] },
]

export const TEXTURES: { id: Texture; name: string; hint: string }[] = [
  { id: 'solid', name: '纯色', hint: '干净无纹理' },
  { id: 'silk', name: '滑丝', hint: '细密丝光斜纹' },
  { id: 'dots', name: '点缀', hint: '纸面细颗粒' },
]

const KEY = 'gc_look_v1'

export const DEFAULT_LOOK: Look = {
  paletteId: 'gaocheng',
  custom: ['#5E7F9E', '#8FB3A7', '#C9BBD8', '#F0D9C4'],
  texture: 'solid',
  level: 0.45,
}

export function paletteOf(look: Look): Palette {
  if (look.paletteId === 'custom') {
    return { id: 'custom', name: '自定义', note: '你配的四色', colors: look.custom }
  }
  return PALETTES.find((p) => p.id === look.paletteId) ?? PALETTES[0]
}

export function loadLook(): Look {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...DEFAULT_LOOK, custom: [...DEFAULT_LOOK.custom] as Look['custom'] }
    const parsed = JSON.parse(raw) as Partial<Look>
    const custom = Array.isArray(parsed.custom) && parsed.custom.length === 4 ? (parsed.custom as Look['custom']) : DEFAULT_LOOK.custom
    const texture: Texture = parsed.texture === 'silk' || parsed.texture === 'dots' ? parsed.texture : 'solid'
    return {
      paletteId: typeof parsed.paletteId === 'string' ? parsed.paletteId : DEFAULT_LOOK.paletteId,
      custom,
      texture,
      level: typeof parsed.level === 'number' ? Math.min(1, Math.max(0, parsed.level)) : DEFAULT_LOOK.level,
    }
  } catch {
    return { ...DEFAULT_LOOK, custom: [...DEFAULT_LOOK.custom] as Look['custom'] }
  }
}

export function saveLook(look: Look) {
  try {
    localStorage.setItem(KEY, JSON.stringify(look))
  } catch {
    /* ignore quota */
  }
}

function triplet(hex: string): string {
  let h = hex.replace('#', '').trim()
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  if (!/^[0-9a-fA-F]{6}$/.test(h)) h = '5E7F9E'
  return `${parseInt(h.slice(0, 2), 16)} ${parseInt(h.slice(2, 4), 16)} ${parseInt(h.slice(4, 6), 16)}`
}

function rgba(hex: string, alpha: number): string {
  return `rgba(${triplet(hex).split(' ').join(',')},${alpha})`
}

/** 把四色写进 CSS 变量；纹理写进 <html data-tex>，全站立即生效 */
export function applyLook(look: Look) {
  const root = document.documentElement
  const [c1, c2, c3, c4] = paletteOf(look).colors
  root.style.setProperty('--brand-rgb', triplet(c1))
  root.style.setProperty('--brand-2-rgb', triplet(c2))
  root.style.setProperty('--brand-3-rgb', triplet(c3))
  root.style.setProperty('--brand-4-rgb', triplet(c4))
  root.style.setProperty('--mesh-1', rgba(c2, 0.7))
  root.style.setProperty('--mesh-2', rgba(c3, 0.62))
  root.style.setProperty('--mesh-3', rgba(c4, 0.66))
  root.style.setProperty('--mesh-d1', rgba(c1, 0.2))
  root.style.setProperty('--mesh-d2', rgba(c3, 0.18))
  const lv = look.level
  root.style.setProperty('--tex-silk', String(0.1 + lv * 0.28))
  root.style.setProperty('--tex-dot', String(0.04 + lv * 0.13))
  root.style.setProperty('--tex-silk-dark', String(0.03 + lv * 0.08))
  root.style.setProperty('--tex-dot-dark', String(0.04 + lv * 0.12))
  root.dataset.tex = look.texture

  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta && !document.documentElement.classList.contains('dark')) meta.setAttribute('content', '#F3F3EE')
}
