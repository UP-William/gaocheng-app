import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { motion } from 'framer-motion'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Project } from '../lib/types'
import { STAGES } from '../lib/types'
import { currentStage, db, progressOf } from '../lib/db'
import { useLive } from '../lib/useLive'
import { cn, deadlineText, deadlineTone, fmtDate } from '../lib/utils'
import { Empty } from '../components/Empty'

export default function CalendarPage() {
  const projects = useLive(() => db.projects.filter((p) => !p.deleted).toArray(), [])
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [selected, setSelected] = useState(() => new Date())

  const all = projects ?? []
  const byDay = useMemo(() => {
    const map: Record<string, Project[]> = {}
    for (const p of all) {
      const key = p.deadline
      ;(map[key] ||= []).push(p)
    }
    return map
  }, [all])

  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
        end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
      }),
    [month],
  )

  const key = format(selected, 'yyyy-MM-dd')
  const dayProjects = (byDay[key] || []).sort((a, b) => a.status.localeCompare(b.status))
  const monthCount = all.filter((p) => isSameMonth(parseISO(p.deadline), month)).length

  return (
    <div className="px-5 pt-[max(20px,env(safe-area-inset-top))] lg:px-10 lg:pt-10">
      <header className="flex items-end justify-between">
        <div>
          <p className="text-[12px] text-mute">{format(new Date(), 'yyyy年M月d日', { locale: zhCN })}</p>
          <h1 className="mt-1.5 text-[30px] font-bold leading-none tracking-tight">
            日历<span className="text-brand">.</span>
          </h1>
          <p className="mt-2 text-[12.5px] text-sub">这个月有 {monthCount} 个截止日</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setMonth((m) => subMonths(m, 1))} className="icon-btn h-9 w-9" aria-label="上个月">
            <ChevronLeft size={17} />
          </button>
          <button
            onClick={() => {
              setMonth(startOfMonth(new Date()))
              setSelected(new Date())
            }}
            className="rounded-full border border-line bg-panel px-3 py-2 text-[11.5px] font-medium text-sub"
          >
            今天
          </button>
          <button onClick={() => setMonth((m) => addMonths(m, 1))} className="icon-btn h-9 w-9" aria-label="下个月">
            <ChevronRight size={17} />
          </button>
        </div>
      </header>

      <div className="mt-6 rounded-3xl border border-line bg-card p-4">
        <div className="flex items-center justify-between px-1 pb-3">
          <h2 className="text-[15px] font-semibold">{format(month, 'yyyy年M月', { locale: zhCN })}</h2>
          <span className="text-[10.5px] text-mute">截止日标记</span>
        </div>

        <div className="grid grid-cols-7 pb-1">
          {['一', '二', '三', '四', '五', '六', '日'].map((d) => (
            <div key={d} className="pb-2 text-center text-[10.5px] text-mute">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-0.5">
          {days.map((d) => {
            const k = format(d, 'yyyy-MM-dd')
            const list = byDay[k] || []
            const inMonth = isSameMonth(d, month)
            const isSel = isSameDay(d, selected)
            const isToday = isSameDay(d, new Date())
            return (
              <button
                key={k}
                onClick={() => setSelected(d)}
                className={cn(
                  'relative flex h-[46px] flex-col items-center justify-center rounded-xl transition',
                  !inMonth && 'opacity-35',
                )}
              >
                <span
                  className={cn(
                    'tabular grid h-7 w-7 place-items-center rounded-full text-[12.5px] transition',
                    isSel ? 'bg-brand font-semibold text-white' : isToday ? 'border border-line text-ink' : 'text-sub',
                  )}
                >
                  {format(d, 'd')}
                </span>
                <span className="mt-1 flex h-1.5 items-center gap-0.5">
                  {list.slice(0, 3).map((p) => (
                    <span
                      key={p.id}
                      className="h-1 w-1 rounded-full"
                      style={{
                        background: isSel ? 'rgba(255,255,255,.85)' : STAGES[currentStage(p)].color,
                      }}
                    />
                  ))}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-7">
        <div className="mb-3 flex items-center gap-2">
          <h2 className="text-[15px] font-semibold tracking-tight">
            {isSameDay(selected, new Date()) ? '今天' : fmtDate(selected, 'M月d日')}截止
          </h2>
          <span className="chip bg-panel text-mute">{dayProjects.length}</span>
        </div>

        {dayProjects.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line">
            <Empty
              icon={<CalendarDays size={24} strokeWidth={1.6} />}
              title="这天没有截止"
              hint="切换日期看看，或者去项目里调整截止时间。"
            />
          </div>
        ) : (
          <div className="space-y-2">
            {dayProjects.map((p, i) => {
              const st = STAGES[currentStage(p)]
              return (
                <motion.div key={p.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                  <Link
                    to={`/project/${p.id}`}
                    className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3"
                  >
                    <span className="h-9 w-1 shrink-0 rounded-full" style={{ background: st.color }} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold">{p.title}</span>
                      <span className="mt-1 flex items-center gap-2 text-[10.5px] text-mute">
                        <span>{st.name}</span>
                        <span>·</span>
                        <span className={deadlineTone(p.deadline)}>{deadlineText(p.deadline)}</span>
                      </span>
                    </span>
                    <span className="tabular text-[11px] text-sub">{progressOf(p)}%</span>
                  </Link>
                </motion.div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
