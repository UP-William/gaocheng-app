import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Archive,
  ArchiveRestore,
  Check,
  ImagePlus,
  Pencil,
  RefreshCcw,
  Trash2,
  CalendarDays,
  SlidersHorizontal,
} from 'lucide-react'
import type { Project } from '../lib/types'
import { autoProgress, softDeleteProject, touchProject } from '../lib/db'
import { fmtDate, GRADIENTS } from '../lib/utils'
import { compressImage, makeCover } from '../lib/image'
import { Sheet } from './Sheet'
import { useToast } from './Toast'
import { useConfirm } from './Dialog'

export function ProjectMenuSheet({
  project,
  open,
  onClose,
  onEdit,
}: {
  project: Project | null
  open: boolean
  onClose: () => void
  onEdit: () => void
}) {
  const toast = useToast()
  const confirm = useConfirm()
  const navigate = useNavigate()
  if (!project) return null

  const row = 'flex w-full items-center gap-3 rounded-2xl px-3.5 py-3.5 text-left text-[14.5px] transition active:bg-card'

  async function toggleArchive() {
    if (!project) return
    const next = project.status === 'active' ? 'archived' : 'active'
    await touchProject(project.id, { status: next })
    toast(next === 'archived' ? '已归档' : '已恢复到进行中')
    onClose()
  }

  async function remove() {
    if (!project) return
    const ok = await confirm({
      title: '删除这个项目？',
      desc: `「${project.title}」的图片、文件和备忘录都会被删除。删除会同步到其他设备。`,
      ok: '删除',
      danger: true,
    })
    if (!ok) return
    await softDeleteProject(project.id)
    onClose()
    toast('项目已删除')
    navigate('/')
  }

  return (
    <Sheet open={open} onClose={onClose} title="项目选项" desc={project.title}>
      <div className="space-y-1 pb-2">
        <div className="mb-2 flex items-center gap-3 rounded-2xl border border-line bg-card px-3.5 py-3">
          <CalendarDays size={16} className="text-mute" />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-mute">截止 {fmtDate(project.deadline, 'yyyy年M月d日')}</p>
            <p className="truncate text-[13px] text-sub">当前进度 {autoProgress(project)}%</p>
          </div>
          <span className="chip bg-brand/10 text-brand">{project.status === 'active' ? '进行中' : '已归档'}</span>
        </div>

        <button className={row} onClick={() => { onClose(); onEdit() }}>
          <Pencil size={17} className="text-sub" />
          编辑项目信息
        </button>
        <button className={row} onClick={toggleArchive}>
          {project.status === 'active' ? (
            <Archive size={17} className="text-sub" />
          ) : (
            <ArchiveRestore size={17} className="text-sub" />
          )}
          {project.status === 'active' ? '归档项目' : '恢复到进行中'}
        </button>
        <button className={`${row} text-brand`} onClick={remove}>
          <Trash2 size={17} />
          删除项目
        </button>
      </div>
    </Sheet>
  )
}

export function ProjectSettingsSheet({
  project,
  open,
  onClose,
}: {
  project: Project
  open: boolean
  onClose: () => void
}) {
  const [title, setTitle] = useState(project.title)
  const [deadline, setDeadline] = useState(project.deadline)
  const [estimate, setEstimate] = useState(project.estimate ? String(project.estimate) : '')
  const [mode, setMode] = useState<Project['progressMode']>(project.progressMode)
  const [manual, setManual] = useState(project.manualProgress ?? autoProgress(project))
  const [cover, setCover] = useState<string | undefined>(project.cover)
  const [coverBusy, setCoverBusy] = useState(false)
  const coverRef = useRef<HTMLInputElement>(null)
  const toast = useToast()

  useEffect(() => {
    if (!open) return
    setTitle(project.title)
    setDeadline(project.deadline)
    setEstimate(project.estimate ? String(project.estimate) : '')
    setMode(project.progressMode)
    setManual(project.manualProgress ?? autoProgress(project))
    setCover(project.cover)
  }, [open, project])

  async function pickCover(list: FileList | null) {
    const f = list?.[0]
    if (!f) return
    if (!f.type.startsWith('image/')) {
      toast('请选择一张图片', 'err')
      return
    }
    setCoverBusy(true)
    try {
      const data = await compressImage(f)
      const next = await makeCover(data)
      await touchProject(project.id, { cover: next })
      setCover(next)
      toast('封面已更新')
    } catch {
      toast('封面处理失败，换一张试试', 'err')
    } finally {
      setCoverBusy(false)
    }
  }

  async function resetCover() {
    await touchProject(project.id, { cover: undefined })
    setCover(undefined)
    toast('已恢复默认封面')
  }

  async function save() {
    const name = title.trim()
    if (!name) {
      toast('项目名称不能为空', 'err')
      return
    }
    await touchProject(project.id, {
      title: name,
      deadline,
      estimate: estimate ? Number(estimate) : undefined,
      progressMode: mode,
      manualProgress: mode === 'manual' ? manual : undefined,
    })
    toast('已保存')
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="项目设置"
      footer={
        <button
          onClick={save}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-3.5 text-[15px] font-semibold text-white shadow-brand transition active:scale-[.98]"
        >
          <Check size={16} /> 保存修改
        </button>
      }
    >
      <div className="space-y-4 pb-2">
        <div>
          <label className="mb-1.5 block text-[12px] font-medium text-sub">项目封面</label>
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-2">
            <div className="relative h-[64px] w-[96px] shrink-0 overflow-hidden rounded-xl border border-line">
              {cover ? (
                <img src={cover} alt="" className="h-full w-full object-cover" />
              ) : (
                <div
                  className="h-full w-full"
                  style={{ background: GRADIENTS[project.tone % GRADIENTS.length] }}
                />
              )}
            </div>
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => coverRef.current?.click()}
                disabled={coverBusy}
                className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-[12px] font-medium text-bg transition active:scale-95 disabled:opacity-60"
              >
                <ImagePlus size={14} /> {coverBusy ? '处理中…' : '更换封面'}
              </button>
              {cover && (
                <button
                  type="button"
                  onClick={resetCover}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-2 text-[12px] text-sub transition active:scale-95"
                >
                  <RefreshCcw size={13} /> 恢复默认
                </button>
              )}
            </div>
          </div>
          <input
            ref={coverRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              void pickCover(e.target.files)
              e.target.value = ''
            }}
          />
          <p className="mt-1.5 text-[11px] text-mute">竖图横图都可以，会自动裁成封面比例；也会同步到另一台设备。</p>
        </div>

        <div>
          <label className="mb-1.5 block text-[12px] font-medium text-sub">项目名称</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="field" maxLength={60} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-sub">截止日期</label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="field appearance-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-sub">预计工时</label>
            <input
              type="number"
              min={0}
              value={estimate}
              onChange={(e) => setEstimate(e.target.value)}
              placeholder="小时"
              className="field"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-[12px] font-medium text-sub">
            <SlidersHorizontal size={12} /> 进度计算
          </label>
          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-line bg-card p-1.5">
            {(
              [
                ['auto', '跟随阶段'],
                ['manual', '手动拖'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setMode(k)}
                className={`rounded-xl py-2.5 text-[13px] font-medium transition ${
                  mode === k ? 'bg-ink text-bg' : 'text-sub'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {mode === 'manual' && (
            <div className="mt-3 rounded-2xl border border-line bg-card px-4 py-3">
              <div className="flex items-center justify-between text-[12px] text-sub">
                <span>当前进度</span>
                <span className="tabular text-[15px] font-semibold text-ink">{manual}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={manual}
                onChange={(e) => setManual(Number(e.target.value))}
                className="mt-2 w-full"
              />
            </div>
          )}
        </div>

        <p className="rounded-2xl bg-card px-3.5 py-3 text-[11.5px] leading-relaxed text-mute">
          自动模式按五个阶段完成数计算；手动模式适合阶段不完全线性的项目。
        </p>
      </div>
    </Sheet>
  )
}
