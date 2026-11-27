import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Sparkles } from 'lucide-react'
import { db, newProject } from '../lib/db'
import { GRADIENTS } from '../lib/utils'
import { Sheet } from './Sheet'
import { useToast } from './Toast'

const Ctx = createContext<{ openNew: () => void }>({ openNew: () => {} })
export const useNewProject = () => useContext(Ctx)

export function NewProjectProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <Ctx.Provider value={{ openNew: () => setOpen(true) }}>
      {children}
      <NewProjectSheet open={open} onClose={() => setOpen(false)} />
    </Ctx.Provider>
  )
}

function defaultDeadline() {
  const d = new Date()
  d.setDate(d.getDate() + 14)
  return d.toISOString().slice(0, 10)
}

export function NewProjectSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [title, setTitle] = useState('')
  const [deadline, setDeadline] = useState(defaultDeadline())
  const [estimate, setEstimate] = useState('')
  const [tone, setTone] = useState(0)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const navigate = useNavigate()

  useEffect(() => {
    if (open) {
      setTitle('')
      setDeadline(defaultDeadline())
      setEstimate('')
      setTone(Math.floor(Math.random() * 6))
      setBusy(false)
    }
  }, [open])

  async function create() {
    const name = title.trim()
    if (!name) {
      toast('先给项目起个名字', 'err')
      return
    }
    setBusy(true)
    try {
      const p = newProject({
        title: name,
        deadline,
        tone,
        estimate: estimate ? Number(estimate) : undefined,
      })
      await db.projects.add(p)
      toast('项目已创建')
      onClose()
      navigate(`/project/${p.id}`)
    } catch (e) {
      toast(e instanceof Error ? e.message : '创建失败', 'err')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="新建项目"
      desc="一个项目，从草图走到反馈。"
      footer={
        <button
          onClick={create}
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-3.5 text-[15px] font-semibold text-white shadow-brand transition active:scale-[.98] disabled:opacity-60"
        >
          {busy ? '创建中…' : '创建项目'}
          {!busy && <ArrowRight size={16} />}
        </button>
      }
    >
      <div className="space-y-4 pb-2">
        <div>
          <label className="mb-1.5 block text-[12px] font-medium text-sub">项目名称</label>
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="例：竹编灯具 · 毕业设计"
            className="field"
            maxLength={60}
          />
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
            <label className="mb-1.5 block text-[12px] font-medium text-sub">预计工时（可选）</label>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              value={estimate}
              onChange={(e) => setEstimate(e.target.value)}
              placeholder="小时"
              className="field"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-[12px] font-medium text-sub">封面色调</label>
          <div className="flex gap-2.5">
            {GRADIENTS.map((g, i) => (
              <button
                key={i}
                onClick={() => setTone(i)}
                aria-label={`色调 ${i + 1}`}
                className={`h-9 w-9 rounded-full transition ${
                  tone === i ? 'ring-2 ring-brand ring-offset-2 ring-offset-panel' : 'opacity-80'
                }`}
                style={{ background: g }}
              />
            ))}
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-mute">
            <Sparkles size={12} /> 创建后可以上传图片作为封面
          </p>
        </div>
      </div>
    </Sheet>
  )
}
