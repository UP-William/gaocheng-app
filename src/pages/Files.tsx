import { useRef, useState } from 'react'
import { FileText, FolderOpen, Image as ImageIcon, PenTool, Trash2 } from 'lucide-react'
import type { FileRec } from '../lib/types'
import { db, fmtBytes, now } from '../lib/db'
import { useLive } from '../lib/useLive'
import { cn, downloadBlob, fileIcon, fmtDate } from '../lib/utils'
import { Empty } from '../components/Empty'
import { useToast } from '../components/Toast'
import { useConfirm } from '../components/Dialog'

type Cat = 'all' | 'image' | 'doc' | 'design' | 'other'

function catOf(f: FileRec): Cat {
  const ext = (f.name.split('.').pop() || '').toLowerCase()
  if (f.mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'heic'].includes(ext)) return 'image'
  if (['pdf', 'doc', 'docx', 'txt', 'md', 'ppt', 'pptx', 'xls', 'xlsx', 'csv', 'key', 'pages'].includes(ext)) return 'doc'
  if (['psd', 'ai', 'sketch', 'fig', 'xd', 'blend', 'fbx', 'obj'].includes(ext)) return 'design'
  return 'other'
}

export default function FilesPage() {
  const files = useLive(async () => {
    const arr = await db.files.toArray()
    return arr.filter((f) => !f.deleted).sort((a, b) => b.createdAt - a.createdAt)
  }, [])
  const projects = useLive(() => db.projects.toArray(), [])
  const [cat, setCat] = useState<Cat>('all')
  const toast = useToast()
  const confirm = useConfirm()
  const pickRef = useRef<HTMLInputElement>(null)

  const all = files ?? []
  const pmap = new Map((projects ?? []).map((p) => [p.id, p]))
  const total = all.reduce((s, f) => s + (f.size || 0), 0)
  const list = cat === 'all' ? all : all.filter((f) => catOf(f) === cat)

  const cats: { key: Cat; label: string; icon: typeof FolderOpen }[] = [
    { key: 'all', label: '全部', icon: FolderOpen },
    { key: 'image', label: '图片', icon: ImageIcon },
    { key: 'doc', label: '文档', icon: FileText },
    { key: 'design', label: '设计源文件', icon: PenTool },
  ]

  function open(f: FileRec) {
    if (!f.blob) {
      toast('文件还没同步到这台设备', 'err')
      return
    }
    const url = URL.createObjectURL(f.blob)
    const inline = f.mime.startsWith('image/') || f.mime === 'application/pdf'
    if (inline) {
      const w = window.open(url, '_blank')
      if (!w) downloadBlob(f.blob, f.name)
    } else {
      downloadBlob(f.blob, f.name)
    }
    window.setTimeout(() => URL.revokeObjectURL(url), 15000)
  }

  async function remove(f: FileRec) {
    const ok = await confirm({ title: '删除文件？', desc: f.name, ok: '删除', danger: true })
    if (!ok) return
    await db.files.update(f.id, { deleted: true, updatedAt: now() })
    toast('已删除')
  }

  return (
    <div className="px-5 pt-[max(20px,env(safe-area-inset-top))] lg:px-10 lg:pt-10">
      <input ref={pickRef} type="file" multiple hidden />

      <header>
        <p className="text-[12px] text-mute">本机资料库</p>
        <h1 className="mt-1.5 text-[30px] font-bold leading-none tracking-tight">
          文件<span className="text-brand">.</span>
        </h1>
        <p className="mt-2 text-[12.5px] text-sub">
          {all.length} 个文件 · 共 {fmtBytes(total)}
        </p>
      </header>

      <div className="no-scrollbar -mx-5 mt-5 flex gap-2 overflow-x-auto px-5">
        {cats.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setCat(key)}
            className={cn(
              'flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-[11.5px] transition',
              cat === key ? 'border-transparent bg-ink font-medium text-bg' : 'border-line bg-panel text-sub',
            )}
          >
            <Icon size={13} />
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {list.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line">
            <Empty
              icon={<FolderOpen size={26} strokeWidth={1.6} />}
              title="还没有文件"
              hint="在项目详情页添加文件，PNG、JPG、Word、PDF 和设计源文件都会汇总到这里。"
            />
          </div>
        ) : (
          <div className="space-y-2">
            {list.map((f) => {
              const ic = fileIcon(f.name)
              const p = pmap.get(f.projectId)
              return (
                <div key={f.id} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3">
                  <button onClick={() => open(f)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <span
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[9.5px] font-bold"
                      style={{ background: `${ic.color}1f`, color: ic.color }}
                    >
                      {ic.label}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[12.5px] font-medium">{f.name}</span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-mute">
                        <span>{fmtBytes(f.size)}</span>
                        <span>·</span>
                        <span>{fmtDate(f.createdAt, 'M月d日')}</span>
                        {p && (
                          <>
                            <span>·</span>
                            <span className="max-w-[120px] truncate text-sub">{p.title}</span>
                          </>
                        )}
                      </span>
                    </span>
                  </button>
                  <button onClick={() => remove(f)} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-mute" aria-label="删除">
                    <Trash2 size={14} />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
