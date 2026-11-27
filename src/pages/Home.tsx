import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { motion } from 'framer-motion'
import { ArrowUpRight, FolderOpen, Plus, Settings2 } from 'lucide-react'
import type { Project } from '../lib/types'
import { STAGES } from '../lib/types'
import { currentStage, db, progressOf } from '../lib/db'
import { useLive } from '../lib/useLive'
import { cn, daysLeft, GRADIENTS } from '../lib/utils'
import { ProjectCard } from '../components/ProjectCard'
import { ProjectMenuSheet, ProjectSettingsSheet } from '../components/ProjectSheets'
import { Empty } from '../components/Empty'
import { useNewProject } from '../components/NewProject'

type Tab = 'active' | 'all' | 'archived'

export default function Home() {
  const projects = useLive(() => db.projects.filter((p) => !p.deleted).toArray(), [])
  const [tab, setTab] = useState<Tab>('active')
  const [menu, setMenu] = useState<Project | null>(null)
  const [edit, setEdit] = useState<Project | null>(null)
  const { openNew } = useNewProject()
  const navigate = useNavigate()

  const all = projects ?? []
  const active = all.filter((p) => p.status === 'active')

  const list = useMemo(() => {
    const arr =
      tab === 'active' ? active : tab === 'archived' ? all.filter((p) => p.status === 'archived') : all
    return [...arr].sort((a, b) => {
      if (tab === 'all') return b.updatedAt - a.updatedAt
      return a.deadline.localeCompare(b.deadline)
    })
  }, [all, active, tab])

  const dueSoon = active.filter((p) => {
    const d = daysLeft(p.deadline)
    return d >= 0 && d <= 7
  }).length
  const avg = active.length
    ? Math.round(active.reduce((s, p) => s + progressOf(p), 0) / active.length)
    : 0

  const tabs: { key: Tab; label: string; n: number }[] = [
    { key: 'active', label: '进行中', n: active.length },
    { key: 'all', label: '全部', n: all.length },
    { key: 'archived', label: '归档', n: all.length - active.length },
  ]

  const feature = active[0] || all[0]
  const featureStage = feature ? STAGES[currentStage(feature)] : null

  return (
    <div className="pb-6">
      <header className="px-4 pt-[max(16px,env(safe-area-inset-top))] lg:px-8 lg:pt-8">
        <div className="flex items-center justify-between">
          <p className="text-[12px] text-mute">{format(new Date(), 'M月d日 EEEE', { locale: zhCN })}</p>
          <Link
            to="/me"
            className="grid h-8 w-8 place-items-center rounded-full border border-line bg-card text-[12px] font-semibold text-sub shadow-soft lg:hidden"
          >
            我
          </Link>
        </div>

        <section className="mesh relative mt-4 overflow-hidden rounded-[26px] border border-line shadow-soft lg:mt-6 lg:rounded-[32px]">
          <div className="relative z-10 flex flex-col gap-8 px-5 py-6 lg:flex-row lg:items-end lg:justify-between lg:px-10 lg:py-11">
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-sub/80">
                Gaocheng · design flow
              </p>
              <h1 className="mt-3 text-[36px] font-bold leading-[0.98] tracking-[-0.035em] lg:text-[62px]">
                在做的事<span className="text-brand">.</span>
              </h1>
              <p className="mt-3 max-w-[420px] text-[13px] leading-relaxed text-sub">
                {active.length
                  ? `${active.length} 个项目正在进行，别让灵感凉掉。草图、材料、建模、落地、反馈，都留在这条线上。`
                  : '还没有进行中的项目，开始第一个吧。'}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <button
                  onClick={openNew}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-[13px] font-medium text-bg shadow-soft transition hover:opacity-90 active:scale-95"
                >
                  新建项目 <ArrowUpRight size={15} />
                </button>
                <Link
                  to="/calendar"
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card/70 px-4 py-2.5 text-[12.5px] font-medium text-sub backdrop-blur transition hover:text-ink"
                >
                  看截止时间
                </Link>
              </div>

              <div className="mt-6 grid max-w-md grid-cols-3 gap-2">
                {[
                  { v: active.length, label: '进行中' },
                  { v: dueSoon, label: '7 天内截止' },
                  { v: `${avg}%`, label: '平均进度' },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-2xl border border-line bg-card/70 px-3 py-2.5 backdrop-blur"
                  >
                    <div className="tabular text-[19px] font-semibold leading-none tracking-tight">{s.v}</div>
                    <div className="mt-1.5 text-[10px] text-mute">{s.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {feature && (
              <Link
                to={`/project/${feature.id}`}
                className="group relative hidden w-[330px] shrink-0 overflow-hidden rounded-[24px] border border-line bg-card shadow-lift lg:block"
              >
                <div className="relative aspect-[4/3] overflow-hidden">
                  {feature.cover ? (
                    <img src={feature.cover} alt="" className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]" />
                  ) : (
                    <div className="h-full w-full" style={{ background: GRADIENTS[feature.tone % GRADIENTS.length] }} />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                  <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
                    <span className="truncate text-[13px] font-semibold text-white">{feature.title}</span>
                    <span className="shrink-0 rounded-full bg-white/85 px-2 py-1 text-[10px] font-medium text-ink">
                      {featureStage?.name} · {progressOf(feature)}%
                    </span>
                  </div>
                </div>
              </Link>
            )}
          </div>
        </section>

        <div className="mt-6 flex items-center justify-between gap-3 lg:mt-8">
          <div className="inline-flex items-center gap-1 rounded-full border border-line bg-card p-1 shadow-soft">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={cn(
                  'relative rounded-full px-3.5 py-1.5 text-[12px] transition',
                  tab === t.key ? 'bg-ink font-medium text-bg' : 'text-sub hover:text-ink',
                )}
              >
                {t.label}
                <span className={cn('ml-1 text-[10px]', tab === t.key ? 'text-bg/60' : 'text-mute')}>{t.n}</span>
              </button>
            ))}
          </div>
          <p className="hidden text-[11px] text-mute lg:block">点卡片进入时间线 · 右上角可换封面</p>
        </div>
      </header>

      <div className="px-4 pt-4 lg:px-8 lg:pt-6">
        {list.length === 0 ? (
          <Empty
            icon={<FolderOpen size={26} strokeWidth={1.6} />}
            title={tab === 'archived' ? '还没有归档的项目' : '这里还很空'}
            hint={
              tab === 'archived'
                ? '完成的项目可以归档，之后仍能翻看过程记录。'
                : '一个项目 = 一条时间线 + 一堆过程图 + 文件 + 备忘录。'
            }
            action={
              tab !== 'archived' ? (
                <button
                  onClick={openNew}
                  className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-[13px] font-semibold text-white shadow-brand"
                >
                  <Plus size={15} /> 新建一个项目
                </button>
              ) : undefined
            }
          />
        ) : (
          <motion.div layout className="columns-2 gap-3 md:columns-3 lg:columns-4 lg:gap-4">
            {list.map((p, i) => (
              <div key={p.id} className="mb-5 break-inside-avoid lg:mb-6">
                <ProjectCard project={p} index={i} onMenu={setMenu} />
              </div>
            ))}
          </motion.div>
        )}
      </div>

      <div className="px-4 pb-2 lg:px-8">
        <div className="flex items-center gap-3 rounded-2xl border border-dashed border-line bg-card/60 px-4 py-3.5">
          <Settings2 size={15} className="shrink-0 text-mute" />
          <p className="text-[11.5px] leading-relaxed text-mute">
            封面可以换成自己的图：打开项目 → 右上角「换封面」，或项目选项里更换。
          </p>
          <button
            onClick={() => navigate('/me')}
            className="ml-auto shrink-0 text-[11.5px] font-medium text-sub lg:hidden"
          >
            去同步
          </button>
        </div>
      </div>

      <ProjectMenuSheet
        project={menu}
        open={!!menu}
        onClose={() => setMenu(null)}
        onEdit={() => {
          if (menu) setEdit(menu)
        }}
      />
      {edit && <ProjectSettingsSheet project={edit} open={!!edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
