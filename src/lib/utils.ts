import { format, differenceInCalendarDays, parseISO } from 'date-fns'
import { zhCN } from 'date-fns/locale'

export function cn(...xs: Array<string | false | null | undefined>) {
  return xs.filter(Boolean).join(' ')
}

export function fmtDate(d: string | number | Date, f = 'M月d日') {
  try {
    const date = typeof d === 'string' ? parseISO(d) : new Date(d)
    return format(date, f, { locale: zhCN })
  } catch {
    return String(d)
  }
}

export function daysLeft(deadline: string) {
  try {
    return differenceInCalendarDays(parseISO(deadline), new Date())
  } catch {
    return 0
  }
}

export function deadlineText(deadline: string) {
  const n = daysLeft(deadline)
  if (n < 0) return `逾期 ${Math.abs(n)} 天`
  if (n === 0) return '今天截止'
  if (n === 1) return '明天截止'
  return `剩 ${n} 天`
}

export function deadlineTone(deadline: string) {
  const n = daysLeft(deadline)
  if (n < 0) return 'text-brand'
  if (n <= 3) return 'text-amber-400'
  return 'text-mute'
}

export function debounce<T extends (...args: never[]) => void>(fn: T, ms: number) {
  let t: ReturnType<typeof setTimeout>
  return (...args: Parameters<T>) => {
    clearTimeout(t)
    t = setTimeout(() => fn(...args), ms)
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export const GRADIENTS = [
  'linear-gradient(145deg,#FF5F6D 0%,#FFC371 100%)',
  'linear-gradient(145deg,#6A11CB 0%,#2575FC 100%)',
  'linear-gradient(145deg,#11998E 0%,#38EF7D 100%)',
  'linear-gradient(145deg,#FC5C7D 0%,#6A82FB 100%)',
  'linear-gradient(145deg,#F7971E 0%,#FFD200 100%)',
  'linear-gradient(145deg,#232526 0%,#414345 100%)',
]

export const TONES = ['#FF5F6D', '#6A11CB', '#11998E', '#FC5C7D', '#F7971E', '#414345']

export function safeName(name: string) {
  return name.replace(/[\\/:*?"<>|]/g, '_')
}

export function fileIcon(name: string) {
  const ext = (name.split('.').pop() || '').toLowerCase()
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'heic'].includes(ext)) return { label: 'IMG', color: '#10B981' }
  if (ext === 'pdf') return { label: 'PDF', color: '#EF4444' }
  if (['doc', 'docx'].includes(ext)) return { label: 'DOC', color: '#3B82F6' }
  if (['ppt', 'pptx'].includes(ext)) return { label: 'PPT', color: '#F97316' }
  if (['xls', 'xlsx', 'csv'].includes(ext)) return { label: 'XLS', color: '#22C55E' }
  if (['zip', 'rar', '7z'].includes(ext)) return { label: 'ZIP', color: '#A855F7' }
  if (['psd', 'ai', 'sketch', 'fig'].includes(ext)) return { label: 'SRC', color: '#8B5CF6' }
  if (['mp4', 'mov', 'webm'].includes(ext)) return { label: 'VID', color: '#EC4899' }
  return { label: ext.slice(0, 3).toUpperCase() || 'FILE', color: '#71717A' }
}
