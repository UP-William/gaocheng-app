import { useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Cloud,
  Download,
  HardDrive,
  Loader2,
  LogOut,
  Moon,
  Palette as PaletteIcon,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  UserRound,
  Wifi,
} from 'lucide-react'
import type { User } from '../lib/types'
import { db, fmtBytes, storageUsage } from '../lib/db'
import { useLive } from '../lib/useLive'
import { useAppearance, useAuth, useTheme } from '../lib/appctx'
import { PALETTES, TEXTURES } from '../lib/appearance'
import { setSession, upgradeGuest } from '../lib/auth'
import {
  autoDetect,
  exportToFile,
  getServerUrl,
  getSyncCode,
  importFromFile,
  lastSyncAt,
  saveServerUrl,
  saveSyncCode,
  serverHint,
  syncNow,
} from '../lib/sync'
import { clearAllData } from '../lib/demo'
import { cn, fmtDate } from '../lib/utils'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'
import { useConfirm } from '../components/Dialog'

export default function MePage() {
  const { user, setUser, logout } = useAuth()
  const { theme, toggle } = useTheme()
  const { look, setPalette, setCustomColor, setTexture, setLevel, reset } = useAppearance()
  const toast = useToast()
  const confirm = useConfirm()

  const counts = useLive(async () => {
    const [p, i, f] = await Promise.all([
      db.projects.filter((x) => !x.deleted).count(),
      db.images.filter((x) => !x.deleted).count(),
      db.files.filter((x) => !x.deleted).count(),
    ])
    return { p, i, f }
  }, [])
  const usage = useLive(() => storageUsage(), [])

  const [code, setCode] = useState(getSyncCode())
  const [server, setServer] = useState(getServerUrl())
  const [syncing, setSyncing] = useState(false)
  const [msg, setMsg] = useState('')
  const [last, setLast] = useState(lastSyncAt())
  const [upgrade, setUpgrade] = useState(false)
  const importRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    saveSyncCode(code)
  }, [code])

  if (!user) return null

  async function doSync() {
    if (syncing) return
    setSyncing(true)
    setMsg('正在连接服务器…')
    try {
      saveSyncCode(code)
      saveServerUrl(server)
      const r = await syncNow()
      setMsg(
        `同步完成 · ${r.projects} 项目 / ${r.images} 图 / ${r.files} 文件` +
          (r.uploaded ? ` · 上传 ${r.uploaded}` : '') +
          (r.downloaded ? ` · 下载 ${r.downloaded}` : ''),
      )
      setLast(Date.now())
      toast('已同步')
    } catch (e) {
      const m = e instanceof Error ? e.message : '同步失败'
      setMsg(m)
      toast(m, 'err')
    } finally {
      setSyncing(false)
    }
  }

  async function detect() {
    setMsg('正在探测服务器…')
    const url = await autoDetect()
    if (url) {
      setServer(url)
      saveServerUrl(url)
      setMsg(`连接正常 · ${url}`)
    } else {
      setMsg('没找到服务器：确认服务已启动，地址和网络正确')
    }
  }

  async function copyWeb() {
    try {
      await navigator.clipboard.writeText(server)
      toast('网页地址已复制')
    } catch {
      toast(server)
    }
  }

  async function clearAll() {
    const ok = await confirm({
      title: '清空本机所有数据？',
      desc: '项目、图片、文件和备忘录都会从这台设备删除。已同步到服务器的副本不会被删除。建议先导出备份。',
      ok: '全部清空',
      danger: true,
    })
    if (!ok) return
    await clearAllData()
    setSession(null)
    logout()
    toast('已清空')
  }

  const rows = 'flex w-full items-center gap-3 px-4 py-3.5 text-left'

  return (
    <div className="px-5 pt-[max(20px,env(safe-area-inset-top))] pb-28 lg:px-10 lg:pt-10">
      <input
        ref={importRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          try {
            await importFromFile(f)
            toast('备份已导入')
          } catch (err) {
            toast(err instanceof Error ? err.message : '导入失败', 'err')
          }
        }}
      />

      <header>
        <p className="text-[12px] text-mute">账户与设备</p>
        <h1 className="mt-1.5 text-[30px] font-bold leading-none tracking-tight">
          我的<span className="text-brand">.</span>
        </h1>
      </header>

      <div className="mt-5 flex items-center gap-4 rounded-3xl border border-line bg-card p-4">
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-brand/12 text-[20px] font-bold text-brand">
          {(user.username || '访').slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-[17px] font-semibold">{user.username}</h2>
            <span className="chip bg-panel text-mute">{user.guest ? '游客' : '本地账户'}</span>
          </div>
          <p className="mt-1 text-[11.5px] text-mute">数据保存在本机 · 不需要联网</p>
        </div>
        {user.guest ? (
          <button
            onClick={() => setUpgrade(true)}
            className="shrink-0 rounded-full bg-brand px-3.5 py-2 text-[11.5px] font-semibold text-white"
          >
            设为正式账号
          </button>
        ) : (
          <ShieldCheck size={20} className="shrink-0 text-emerald-400" />
        )}
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2">
        {[
          { k: '项目', v: counts?.p ?? 0 },
          { k: '过程图', v: counts?.i ?? 0 },
          { k: '文件', v: counts?.f ?? 0 },
          { k: '占用', v: fmtBytes(usage ?? 0) },
        ].map((s) => (
          <div key={s.k} className="min-w-0 rounded-2xl border border-line bg-panel px-1.5 py-3 text-center">
            <div className="tabular truncate text-[13.5px] font-semibold leading-none tracking-tight">{s.v}</div>
            <div className="mt-1.5 text-[10px] text-mute">{s.k}</div>
          </div>
        ))}
      </div>

      {/* sync */}
      <section className="mt-6 rounded-3xl border border-line bg-card p-4">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand/12 text-brand">
            <Cloud size={17} />
          </span>
          <div className="flex-1">
            <h2 className="text-[14.5px] font-semibold">手机 ⇄ 电脑</h2>
            <p className="mt-0.5 text-[10.5px] text-mute">同一个同步码，就是同一个工作区</p>
          </div>
          <span className="flex items-center gap-1.5 rounded-full bg-panel px-2.5 py-1 text-[10px] text-mute">
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                syncing ? 'animate-pulse bg-amber-400' : msg.includes('完成') || msg.includes('正常') ? 'bg-emerald-400' : msg ? 'bg-brand' : 'bg-mute',
              )}
            />
            {syncing ? '同步中' : last ? `上次 ${fmtDate(last, 'M/d HH:mm')}` : '未同步'}
          </span>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-medium text-sub">
              <Smartphone size={11} /> 同步码
            </label>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12))}
              className="field font-mono tracking-[0.18em]"
              placeholder="GAOCHENG"
            />
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-mute">
              两台设备填同一个码即可互通。改成只有你知道的码，相当于一个私有空间。
            </p>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-medium text-sub">
              <Wifi size={11} /> 服务器地址
            </label>
            <input
              value={server}
              onChange={(e) => setServer(e.target.value)}
              onBlur={() => saveServerUrl(server)}
              className="field text-[13px]"
              placeholder="http://127.0.0.1:8787"
              inputMode="url"
            />
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-mute">{serverHint()}</p>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              onClick={detect}
              disabled={syncing}
              className="flex items-center justify-center gap-1.5 rounded-full border border-line bg-panel px-4 py-2.5 text-[12px] font-medium text-sub"
            >
              <RefreshCw size={13} /> 检测
            </button>
            <button
              onClick={doSync}
              disabled={syncing}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-brand py-2.5 text-[12.5px] font-semibold text-white shadow-brand disabled:opacity-70"
            >
              {syncing ? <Loader2 size={14} className="animate-spin" /> : <Cloud size={14} />}
              {syncing ? '同步中…' : '立即同步'}
            </button>
          </div>

          {msg && <p className="rounded-xl bg-panel px-3 py-2 text-[10.5px] leading-relaxed text-sub">{msg}</p>}

          <button
            onClick={copyWeb}
            className="flex w-full items-center gap-2 rounded-xl border border-dashed border-line px-3 py-2.5 text-left text-[10.5px] text-mute"
          >
            <ArrowUpRight size={13} className="shrink-0" />
            <span className="min-w-0 flex-1 truncate">网页端：{server}</span>
            <span className="shrink-0 text-sub">复制</span>
          </button>
        </div>
      </section>

      {/* data */}
      <section className="mt-4 overflow-hidden rounded-3xl border border-line bg-card">
        <button onClick={() => void exportToFile()} className={rows}>
          <Download size={17} className="text-sub" />
          <span className="flex-1 text-[13px]">导出备份（JSON）</span>
          <ChevronRight size={15} className="text-mute" />
        </button>
        <button onClick={() => importRef.current?.click()} className={cn(rows, 'border-t border-line')}>
          <Upload size={17} className="text-sub" />
          <span className="flex-1 text-[13px]">导入备份</span>
          <ChevronRight size={15} className="text-mute" />
        </button>
        <button onClick={() => void clearAll()} className={cn(rows, 'border-t border-line text-brand')}>
          <Trash2 size={17} />
          <span className="flex-1 text-[13px]">清空本机数据</span>
          <ChevronRight size={15} className="opacity-40" />
        </button>
      </section>

      {/* appearance */}
      <section className="mt-4 flex items-center gap-3 rounded-3xl border border-line bg-card px-4 py-3.5">
        {theme === 'dark' ? <Moon size={18} className="text-sub" /> : <Sun size={18} className="text-sub" />}
        <div className="flex-1">
          <p className="text-[13px]">深色模式</p>
          <p className="mt-0.5 text-[10.5px] text-mute">作品优先的深色界面</p>
        </div>
        <button
          onClick={toggle}
          aria-label="切换主题"
          className={cn('relative h-6 w-11 rounded-full transition', theme === 'dark' ? 'bg-brand' : 'bg-line')}
        >
          <span
            className={cn(
              'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all',
              theme === 'dark' ? 'left-[22px]' : 'left-0.5',
            )}
          />
        </button>
      </section>

      {/* palette + texture */}
      <section className="mt-4 rounded-3xl border border-line bg-card p-4">
        <div className="flex items-center gap-3">
          <PaletteIcon size={18} className="text-sub" />
          <div className="flex-1">
            <p className="text-[13px]">配色与纹理</p>
            <p className="mt-0.5 text-[10.5px] text-mute">四色一组，改完立刻全站生效</p>
          </div>
          <button
            onClick={() => {
              reset()
              toast('已恢复默认外观')
            }}
            className="text-[10.5px] text-mute underline underline-offset-2"
          >
            恢复默认
          </button>
        </div>

        <p className="mt-4 text-[11px] text-sub">莫奈色板</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {PALETTES.map((p) => {
            const active = look.paletteId === p.id
            return (
              <button
                key={p.id}
                onClick={() => setPalette(p.id)}
                className={cn(
                  'rounded-2xl border p-2 text-left transition',
                  active ? 'border-ink bg-panel' : 'border-line bg-card active:scale-[0.98]',
                )}
              >
                <span className="flex gap-1">
                  {p.colors.map((c, i) => (
                    <span key={i} className="h-5 flex-1 rounded-md" style={{ backgroundColor: c }} />
                  ))}
                </span>
                <span className="mt-1.5 flex items-baseline justify-between">
                  <span className="text-[11px]">{p.name}</span>
                  {active && <Check size={11} />}
                </span>
              </button>
            )
          })}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <p className="text-[11px] text-sub">自定义四色</p>
          <span className="text-[10px] text-mute">{look.paletteId === 'custom' ? '正在使用' : '点色块即刻启用'}</span>
        </div>
        <div className="mt-2 flex gap-2">
          {look.custom.map((c, i) => (
            <label
              key={i}
              className="relative h-9 flex-1 overflow-hidden rounded-xl border border-line"
              style={{ backgroundColor: c }}
            >
              <input
                type="color"
                value={c}
                onChange={(e) => setCustomColor(i, e.target.value)}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                aria-label={`自定义颜色 ${i + 1}`}
              />
            </label>
          ))}
        </div>

        <p className="mt-4 text-[11px] text-sub">底面纹理</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {TEXTURES.map((t) => (
            <button
              key={t.id}
              onClick={() => setTexture(t.id)}
              className={cn(
                'rounded-xl px-2 py-2 text-[11px] transition',
                look.texture === t.id ? 'bg-ink text-bg' : 'bg-panel text-sub',
              )}
            >
              {t.name}
            </button>
          ))}
        </div>
        {look.texture !== 'solid' && (
          <div className="mt-3 flex items-center gap-3">
            <span className="text-[10.5px] text-mute">强度</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(look.level * 100)}
              onChange={(e) => setLevel(Number(e.target.value) / 100)}
              className="h-1.5 flex-1"
              aria-label="纹理强度"
            />
            <span className="tabular w-8 text-right text-[10.5px] text-mute">{Math.round(look.level * 100)}%</span>
          </div>
        )}
      </section>

      <div className="mt-4 flex items-center gap-3 rounded-3xl border border-line bg-card px-4 py-3.5">
        <HardDrive size={18} className="text-sub" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px]">存储</p>
          <p className="mt-0.5 truncate text-[10.5px] text-mute">本机 IndexedDB · 已用 {fmtBytes(usage ?? 0)}</p>
        </div>
        <span className="text-[10.5px] text-mute">离线可用</span>
      </div>

      <button
        onClick={() => {
          setSession(null)
          logout()
        }}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-3xl border border-line bg-card py-3.5 text-[13px] text-sub"
      >
        <LogOut size={15} /> 退出登录
      </button>

      <div className="mt-8 text-center">
        <div className="mx-auto mb-2 grid h-8 w-8 place-items-center rounded-xl bg-brand text-[12px] font-bold text-white">稿</div>
        <p className="text-[11px] text-sub">稿程 · 设计师的项目工作台</p>
        <p className="mt-1 text-[10px] text-mute">v1.0 · 本地优先 · App 与网页同源同步</p>
      </div>

      <UpgradeSheet
        open={upgrade}
        onClose={() => setUpgrade(false)}
        user={user}
        onDone={(u) => {
          setUser(u)
          setUpgrade(false)
        }}
      />
    </div>
  )
}

function UpgradeSheet({
  open,
  onClose,
  user,
  onDone,
}: {
  open: boolean
  onClose: () => void
  user: User
  onDone: (u: User) => void
}) {
  const toast = useToast()
  const [name, setName] = useState(user.username === '游客' ? '' : user.username)
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit() {
    if (busy) return
    if (pw !== pw2) {
      toast('两次密码不一致', 'err')
      return
    }
    setBusy(true)
    try {
      const u = await upgradeGuest(name, pw)
      toast('账号已设置')
      onDone(u)
    } catch (e) {
      toast(e instanceof Error ? e.message : '设置失败', 'err')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="设为正式账号"
      desc="项目数据不变，只是给这台设备加一道登录"
      footer={
        <button
          onClick={submit}
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-3.5 text-[15px] font-semibold text-white shadow-brand disabled:opacity-60"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} 保存账号
        </button>
      }
    >
      <div className="space-y-3.5 pb-2">
        <div>
          <label className="mb-1.5 block text-[12px] text-sub">用户名</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="field" placeholder="3 个字符以上" />
        </div>
        <div>
          <label className="mb-1.5 block text-[12px] text-sub">密码</label>
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} className="field" placeholder="6 位以上" />
        </div>
        <div>
          <label className="mb-1.5 block text-[12px] text-sub">确认密码</label>
          <input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} className="field" placeholder="再输一次" />
        </div>
        <p className="flex items-start gap-1.5 pt-1 text-[10.5px] leading-relaxed text-mute">
          <UserRound size={12} className="mt-0.5 shrink-0" /> 账号仅保存在本机，用于下次打开时识别，不会上传。
        </p>
      </div>
    </Sheet>
  )
}
