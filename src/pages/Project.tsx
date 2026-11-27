import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FilePlus2,
  ImagePlus,
  MoreHorizontal,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import type { FileRec, ImageRec, Project } from '../lib/types'
import { STAGES } from '../lib/types'
import { currentStage, db, fmtBytes, now, progressOf, touchProject, uid } from '../lib/db'
import { useLive } from '../lib/useLive'
import { cn, deadlineText, deadlineTone, downloadBlob, fileIcon, fmtDate } from '../lib/utils'
import { compressImage, makeCover } from '../lib/image'
import { Timeline } from '../components/Timeline'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'
import { useConfirm } from '../components/Dialog'
import { ProjectSettingsSheet } from '../components/ProjectSheets'

export default function ProjectPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()

  const project = useLive(() => (id ? db.projects.get(id) : Promise.resolve(undefined)), [id])
  const images =
    useLive(async () => {
      if (!id) return []
      const arr = await db.images.where('projectId').equals(id).toArray()
      return arr.filter((i) => !i.deleted).sort((a, b) => b.createdAt - a.createdAt)
    }, [id]) ?? []
  const files =
    useLive(async () => {
      if (!id) return []
      const arr = await db.files.where('projectId').equals(id).toArray()
      return arr.filter((f) => !f.deleted).sort((a, b) => b.createdAt - a.createdAt)
    }, [id]) ?? []

  const [settings, setSettings] = useState(false)
  const [stageIdx, setStageIdx] = useState<number | null>(null)
  const [viewer, setViewer] = useState<number | null>(null)
  const [uploadStage, setUploadStage] = useState(0)
  const [note, setNote] = useState('')
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const imgRef = useRef<HTMLInputElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const coverRef = useRef<HTMLInputElement>(null)
  const noteTimer = useRef<number>()

  useEffect(() => {
    if (project?.deleted) navigate('/', { replace: true })
  }, [project?.deleted, navigate])

  useEffect(() => {
    if (project) {
      setNote(project.note || '')
      setUploadStage(currentStage(project))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id])

  if (!project) {
    return (
      <div className="min-h-screen">
        <div className="h-[300px] animate-pulse bg-panel" />
        <div className="space-y-3 px-5 pt-6">
          <div className="h-4 w-2/3 animate-pulse rounded bg-panel" />
          <div className="h-3 w-1/3 animate-pulse rounded bg-panel" />
        </div>
      </div>
    )
  }

  const progress = progressOf(project)
  const stage = STAGES[currentStage(project)]

  function changeNote(v: string) {
    setNote(v)
    if (!id) return
    window.clearTimeout(noteTimer.current)
    noteTimer.current = window.setTimeout(async () => {
      await touchProject(id, { note: v })
      setSavedAt(Date.now())
    }, 700)
  }

  async function addImages(list: FileList | null) {
    if (!id || !list?.length) return
    const fs = Array.from(list).filter((f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|heic|bmp)$/i.test(f.name))
    if (!fs.length) {
      toast('请选择图片文件', 'err')
      return
    }
    toast(`正在处理 ${fs.length} 张图片…`)
    let needCover = !project?.cover
    for (const f of fs) {
      try {
        const data = await compressImage(f)
        await db.images.add({
          id: uid(),
          projectId: id,
          data,
          stage: uploadStage,
          createdAt: now(),
          updatedAt: now(),
        })
        if (needCover) {
          needCover = false
          const cover = await makeCover(data)
          await touchProject(id, { cover })
        }
      } catch {
        toast(`${f.name} 处理失败`, 'err')
      }
    }
    toast(`已加入 ${fs.length} 张过程图`)
  }

  async function changeCover(list: FileList | null) {
    if (!id || !list?.length) return
    const f = list[0]
    if (!f.type.startsWith('image/')) {
      toast('请选择一张图片', 'err')
      return
    }
    try {
      const data = await compressImage(f)
      const cover = await makeCover(data)
      await touchProject(id, { cover })
      toast('封面已更新')
    } catch {
      toast('封面处理失败，换一张试试', 'err')
    }
  }

  async function addFiles(list: FileList | null) {
    if (!id || !list?.length) return
    const fs = Array.from(list)
    let ok = 0
    for (const f of fs) {
      if (f.size > 80 * 1024 * 1024) {
        toast(`${f.name} 超过 80MB，先压缩一下`, 'err')
        continue
      }
      await db.files.add({
        id: uid(),
        projectId: id,
        name: f.name,
        size: f.size,
        mime: f.type || 'application/octet-stream',
        blob: f,
        createdAt: now(),
        updatedAt: now(),
      })
      ok++
    }
    if (ok) toast(`已添加 ${ok} 个文件`)
  }

  async function removeImage(img: ImageRec) {
    const ok = await confirm({ title: '删除这张图？', desc: img.caption || '删除后其他设备也会同步移除。', ok: '删除', danger: true })
    if (!ok) return
    await db.images.update(img.id, { deleted: true, updatedAt: now() })
    setViewer(null)
    toast('图片已删除')
  }

  async function removeFile(f: FileRec) {
    const ok = await confirm({ title: '删除这个文件？', desc: f.name, ok: '删除', danger: true })
    if (!ok) return
    await db.files.update(f.id, { deleted: true, updatedAt: now() })
    toast('文件已删除')
  }

  function openFile(f: FileRec) {
    if (!f.blob) {
      toast('文件还没同步到这台设备', 'err')
      return
    }
    const isOpenable = f.mime.startsWith('image/') || f.mime === 'application/pdf'
    const url = URL.createObjectURL(f.blob)
    if (isOpenable) {
      const w = window.open(url, '_blank')
      if (!w) downloadBlob(f.blob, f.name)
      window.setTimeout(() => URL.revokeObjectURL(url), 15000)
    } else {
      downloadBlob(f.blob, f.name)
      window.setTimeout(() => URL.revokeObjectURL(url), 5000)
    }
  }

  return (
    <div className="min-h-screen">
      <input ref={imgRef} type="file" accept="image/*" multiple hidden onChange={(e) => { void addImages(e.target.files); e.target.value = '' }} />
      <input ref={fileRef} type="file" multiple hidden onChange={(e) => { void addFiles(e.target.files); e.target.value = '' }} />
      <input ref={coverRef} type="file" accept="image/*" hidden onChange={(e) => { void changeCover(e.target.files); e.target.value = '' }} />

      {/* hero */}
      <header className="relative">
        <div className="relative h-[320px] overflow-hidden lg:h-[420px] lg:rounded-b-[36px]">
          {project.cover ? (
            <img src={project.cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <div className="absolute inset-0" style={{ background: `linear-gradient(145deg,${stage.color},#0b0b0c)` }} />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/30" />

          <div className="safe-t absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-3">
            <button
              onClick={() => navigate(-1)}
              className="grid h-9 w-9 place-items-center rounded-full bg-white/85 text-ink shadow-soft backdrop-blur-md transition active:scale-95"
              aria-label="返回"
            >
              <ArrowLeft size={18} />
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => coverRef.current?.click()}
                aria-label="更换封面"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/85 px-3 text-[11.5px] font-medium text-ink shadow-soft backdrop-blur-md transition active:scale-95"
              >
                <ImagePlus size={15} />
                <span>换封面</span>
              </button>
              <button
                onClick={() => setSettings(true)}
                className="grid h-9 w-9 place-items-center rounded-full bg-white/85 text-ink shadow-soft backdrop-blur-md transition active:scale-95"
                aria-label="项目设置"
              >
                <MoreHorizontal size={18} />
              </button>
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 px-5 pb-6 text-white lg:px-10 lg:pb-8">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10.5px] font-medium backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: stage.color }} />
                {stage.name}
              </span>
              {project.status === 'archived' && (
                <span className="rounded-full bg-black/40 px-2.5 py-1 text-[10.5px] text-white/70">已归档</span>
              )}
            </div>
            <h1 className="mt-2.5 text-[26px] font-bold leading-[1.2] tracking-tight lg:text-[34px]">
              {project.title}
            </h1>

            <div className="mt-3 flex items-center gap-2 text-[11.5px] text-white/65">
              <CalendarDays size={13} />
              <span>{fmtDate(project.deadline, 'yyyy年M月d日')}</span>
              <span className={cn('font-medium', deadlineTone(project.deadline))}>{deadlineText(project.deadline)}</span>
              {project.estimate ? (
                <>
                  <span className="text-white/25">·</span>
                  <span>{project.estimate} 小时</span>
                </>
              ) : null}
            </div>

            <div className="mt-4 flex items-center gap-3">
              <div className="h-[5px] flex-1 overflow-hidden rounded-full bg-white/20">
                <motion.div
                  className="h-full rounded-full bg-brand"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
              <span className="tabular text-[12px] font-semibold">{progress}%</span>
            </div>
          </div>
        </div>
      </header>

      {/* timeline */}
      <div className="sticky top-0 z-30 border-b border-line bg-bg backdrop-blur-xl">
        <Timeline project={project} onPick={setStageIdx} />
      </div>

      <div className="mx-auto max-w-[760px] space-y-9 px-5 pb-32 pt-6 lg:max-w-[900px] lg:px-10">
        {/* images */}
        <section>
          <div className="mb-3 flex items-end justify-between">
            <div>
              <h2 className="text-[16px] font-semibold tracking-tight">
                过程图 <span className="ml-1 text-[11px] font-normal text-mute">{images.length}</span>
              </h2>
              <p className="mt-0.5 text-[11px] text-mute">按阶段归档你的草图、试样和渲染图</p>
            </div>
            <button
              onClick={() => imgRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-full border border-line bg-panel px-3 py-1.5 text-[11.5px] font-medium text-sub transition active:scale-95"
            >
              <ImagePlus size={13} /> 添加
            </button>
          </div>

          <div className="no-scrollbar -mx-5 mb-3 flex gap-1.5 overflow-x-auto px-5">
            {STAGES.map((s, i) => (
              <button
                key={s.key}
                onClick={() => setUploadStage(i)}
                className={cn(
                  'shrink-0 rounded-full border px-2.5 py-1 text-[10.5px] transition',
                  uploadStage === i ? 'font-semibold' : 'text-mute',
                )}
                style={
                  uploadStage === i
                    ? { borderColor: s.color, color: s.color, background: `${s.color}14` }
                    : { borderColor: 'var(--line)' }
                }
              >
                {uploadStage === i ? `归入 · ${s.name}` : s.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-1.5 lg:grid-cols-4 lg:gap-2">
            {images.map((img, i) => (
              <button
                key={img.id}
                onClick={() => setViewer(i)}
                className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-panel"
              >
                <img src={img.data} alt={img.caption || ''} loading="lazy" className="h-full w-full object-cover transition duration-500 group-active:scale-105" />
                <span className="absolute bottom-1.5 left-1.5 h-1.5 w-1.5 rounded-full ring-2 ring-black/30" style={{ background: STAGES[img.stage]?.color || '#fff' }} />
              </button>
            ))}
            <button
              onClick={() => imgRef.current?.click()}
              className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line bg-panel text-mute transition active:scale-95"
            >
              <Plus size={18} strokeWidth={1.8} />
              <span className="text-[10px]">加图</span>
            </button>
          </div>
        </section>

        {/* files */}
        <section>
          <div className="mb-3 flex items-end justify-between">
            <div>
              <h2 className="text-[16px] font-semibold tracking-tight">
                文件 <span className="ml-1 text-[11px] font-normal text-mute">{files.length}</span>
              </h2>
              <p className="mt-0.5 text-[11px] text-mute">PNG / JPG / Word / PDF / PSD 都可以</p>
            </div>
            <button
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-full border border-line bg-panel px-3 py-1.5 text-[11.5px] font-medium text-sub transition active:scale-95"
            >
              <FilePlus2 size={13} /> 添加
            </button>
          </div>

          {files.length === 0 ? (
            <button
              onClick={() => fileRef.current?.click()}
              className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-line bg-panel px-4 py-5 text-left"
            >
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-card text-mute">
                <FilePlus2 size={18} />
              </div>
              <div>
                <p className="text-[12.5px] font-medium text-sub">还没有文件</p>
                <p className="mt-0.5 text-[11px] text-mute">把交付文件、参考素材放进来，手机上也能打开</p>
              </div>
            </button>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-line bg-card">
              {files.map((f, i) => {
                const ic = fileIcon(f.name)
                return (
                  <div
                    key={f.id}
                    className={cn('flex items-center gap-3 px-3.5 py-3', i > 0 && 'border-t border-line')}
                  >
                    <button onClick={() => openFile(f)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <span
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[9.5px] font-bold"
                        style={{ background: `${ic.color}1f`, color: ic.color }}
                      >
                        {ic.label}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[12.5px] font-medium">{f.name}</span>
                        <span className="mt-0.5 block text-[10.5px] text-mute">
                          {fmtBytes(f.size)} · {fmtDate(f.createdAt, 'M/d')}
                          {!f.blob && ' · 待同步'}
                        </span>
                      </span>
                    </button>
                    <button
                      onClick={() => removeFile(f)}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-mute transition active:scale-90"
                      aria-label="删除文件"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* note */}
        <section>
          <div className="mb-3 flex items-end justify-between">
            <div>
              <h2 className="text-[16px] font-semibold tracking-tight">备忘录</h2>
              <p className="mt-0.5 text-[11px] text-mute">灵感、导师意见、客户原话，随手记</p>
            </div>
            <span className="text-[10.5px] text-mute">
              {savedAt ? `已保存 ${fmtDate(savedAt, 'HH:mm')}` : note ? '自动保存' : ''}
            </span>
          </div>
          <div className="rounded-2xl border border-line bg-card p-4">
            <textarea
              value={note}
              onChange={(e) => changeNote(e.target.value)}
              placeholder={'例如：\n· 导师说灯罩的疏密节奏再明显一点\n· 周五带 3 个比例的模型\n· 客户不要高冷，要高级'}
              rows={6}
              className="w-full bg-transparent text-[13.5px] leading-relaxed text-ink outline-none placeholder:text-mute"
            />
            <div className="mt-2 flex items-center justify-between border-t border-line pt-2.5 text-[10.5px] text-mute">
              <span>{note.length} 字</span>
              <span className="flex items-center gap-1">
                <Clock3 size={11} /> 输入后自动保存
              </span>
            </div>
          </div>
        </section>

        {/* meta */}
        <section className="grid grid-cols-3 gap-2 pb-2">
          {[
            { k: '阶段', v: `${project.stages.filter((s) => s.done).length}/5` },
            { k: '过程图', v: String(images.length) },
            { k: '文件', v: String(files.length) },
          ].map((x) => (
            <div key={x.k} className="rounded-2xl border border-line bg-panel px-3.5 py-3">
              <div className="tabular text-[18px] font-semibold leading-none">{x.v}</div>
              <div className="mt-1.5 text-[10.5px] text-mute">{x.k}</div>
            </div>
          ))}
        </section>
      </div>

      <ProjectSettingsSheet project={project} open={settings} onClose={() => setSettings(false)} />

      {stageIdx !== null && (
        <StageEditor
          key={`${project.id}-${stageIdx}`}
          project={project}
          index={stageIdx}
          onClose={() => setStageIdx(null)}
          onAddImage={() => {
            setUploadStage(stageIdx)
            setStageIdx(null)
            imgRef.current?.click()
          }}
        />
      )}

      <AnimatePresence>
        {viewer !== null && images[viewer] && (
          <motion.div
            className="fixed inset-0 z-[120] flex flex-col bg-black"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="safe-t flex items-center justify-between px-4 pt-3 text-white">
              <button onClick={() => setViewer(null)} className="grid h-9 w-9 place-items-center rounded-full bg-white/10">
                <X size={18} />
              </button>
              <span className="tabular text-[12px] text-white/60">
                {viewer + 1} / {images.length}
              </span>
              <button onClick={() => removeImage(images[viewer])} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-brand">
                <Trash2 size={16} />
              </button>
            </div>
            <div className="relative flex flex-1 items-center justify-center overflow-hidden">
              <motion.img
                key={images[viewer].id}
                src={images[viewer].data}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="max-h-full max-w-full object-contain"
              />
              {viewer > 0 && (
                <button
                  onClick={() => setViewer(viewer - 1)}
                  className="absolute left-3 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white backdrop-blur"
                >
                  <ChevronLeft size={20} />
                </button>
              )}
              {viewer < images.length - 1 && (
                <button
                  onClick={() => setViewer(viewer + 1)}
                  className="absolute right-3 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white backdrop-blur"
                >
                  <ChevronRight size={20} />
                </button>
              )}
            </div>
            <div className="safe-b px-6 pb-5 pt-3 text-center text-white/70">
              <p className="text-[12px]">{images[viewer].caption || '过程图'}</p>
              <p className="mt-1 text-[10.5px] text-white/35">
                {STAGES[images[viewer].stage]?.name} · {fmtDate(images[viewer].createdAt, 'yyyy年M月d日 HH:mm')}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function StageEditor({
  project,
  index,
  onClose,
  onAddImage,
}: {
  project: Project
  index: number
  onClose: () => void
  onAddImage: () => void
}) {
  const toast = useToast()
  const s = STAGES[index]
  const cur = project.stages[index]
  const [done, setDone] = useState(!!cur?.done)
  const [date, setDate] = useState(cur?.date || '')
  const [note, setNote] = useState(cur?.note || '')

  async function save() {
    const stages = project.stages.map((st, i) =>
      i === index
        ? { ...st, done, date: done ? date || new Date().toISOString().slice(0, 10) : undefined, note }
        : st,
    )
    await touchProject(project.id, { stages })
    toast(`「${s.name}」已更新`)
    onClose()
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={`${s.name}阶段`}
      desc="记录这一步的状态和想法"
      footer={
        <button
          onClick={save}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-3.5 text-[15px] font-semibold text-white shadow-brand transition active:scale-[.98]"
        >
          <Check size={16} /> 保存阶段
        </button>
      }
    >
      <div className="space-y-4 pb-2">
        <button
          onClick={() => {
            setDone((v) => {
              if (!v && !date) setDate(new Date().toISOString().slice(0, 10))
              return !v
            })
          }}
          className={cn(
            'flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition',
            done ? 'border-transparent' : 'border-line bg-card',
          )}
          style={done ? { background: `${s.color}1c`, borderColor: `${s.color}66` } : undefined}
        >
          <span
            className={cn('grid h-6 w-6 place-items-center rounded-full border', done ? 'border-transparent text-white' : 'border-line text-transparent')}
            style={done ? { background: s.color } : undefined}
          >
            <Check size={13} strokeWidth={3} />
          </span>
          <span className="flex-1">
            <span className="block text-[13.5px] font-medium" style={done ? { color: s.color } : undefined}>
              {done ? '这个阶段已完成' : '标记为已完成'}
            </span>
            <span className="mt-0.5 block text-[11px] text-mute">完成数决定自动进度</span>
          </span>
        </button>

        {done && (
          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-sub">完成日期</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field appearance-none" />
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-[12px] font-medium text-sub">阶段备注</label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="这一阶段做了什么、遇到什么问题"
            className="field resize-none"
          />
        </div>

        <button
          onClick={onAddImage}
          className="flex w-full items-center gap-3 rounded-2xl border border-line bg-card px-4 py-3.5 text-left transition active:scale-[.99]"
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl" style={{ background: `${s.color}1c`, color: s.color }}>
            <ImagePlus size={17} />
          </span>
          <span>
            <span className="block text-[12.5px] font-medium">添加这一阶段的图</span>
            <span className="mt-0.5 block text-[11px] text-mute">上传后会自动归到「{s.name}」</span>
          </span>
          <Plus size={15} className="ml-auto text-mute" />
        </button>
      </div>
    </Sheet>
  )
}
