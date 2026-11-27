import { useState } from 'react'
import type { FormEvent } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Eye, EyeOff, Loader2, Sparkles } from 'lucide-react'
import type { User } from '../lib/types'
import { enterGuest, login, register, setSession } from '../lib/auth'
import { STAGES } from '../lib/types'

export default function Login({ onDone }: { onDone: (u: User) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e?: FormEvent) {
    e?.preventDefault()
    if (busy) return
    setErr('')
    setBusy(true)
    try {
      const u = mode === 'login' ? await login(username, password) : await register(username, password)
      setSession(u.id)
      onDone(u)
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : '出错了，再试一次')
    } finally {
      setBusy(false)
    }
  }

  async function guest() {
    if (busy) return
    setBusy(true)
    try {
      const u = await enterGuest()
      setSession(u.id)
      onDone(u)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden text-ink">
      <div className="pointer-events-none absolute -left-24 -top-28 h-80 w-80 rounded-full blur-[90px]" style={{ backgroundColor: 'rgb(var(--brand-3-rgb) / 0.6)' }} />
      <div className="pointer-events-none absolute -right-32 top-1/4 h-80 w-80 rounded-full blur-[110px]" style={{ backgroundColor: 'rgb(var(--brand-4-rgb) / 0.6)' }} />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-64 w-64 rounded-full blur-[100px]" style={{ backgroundColor: 'rgb(var(--brand-2-rgb) / 0.35)' }} />

      <div className="safe-t relative mx-auto flex min-h-screen w-full max-w-md flex-col px-6 pb-8 pt-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center gap-2.5"
        >
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-[15px] font-bold text-white shadow-brand">稿</div>
          <div>
            <p className="text-[15px] font-semibold leading-none tracking-wide">稿程</p>
            <p className="mt-1 text-[9.5px] uppercase tracking-[0.22em] text-mute">design flow</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.06 }}
          className="mt-12"
        >
          <h1 className="text-[40px] font-bold leading-[1.08] tracking-[-0.035em]">
            把作品做完
            <span className="text-brand">.</span>
          </h1>
          <p className="mt-3 max-w-[290px] text-[13.5px] leading-relaxed text-sub">
            草图、材料、建模、落地、反馈。五个阶段，一份属于设计师自己的项目记录。
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-7 flex flex-wrap items-center justify-center gap-1.5"
        >
          {STAGES.map((s, i) => (
            <div key={s.key} className="flex shrink-0 items-center gap-1.5">
              <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-card/80 px-2.5 py-1 shadow-soft">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: s.color }} />
                <span className="text-[10.5px] text-sub">{s.name}</span>
              </div>
              {i < STAGES.length - 1 && <span className="hidden h-px w-2 bg-line sm:block" />}
            </div>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.16 }}
          className="mt-8 rounded-[28px] border border-line bg-card/85 p-5 shadow-lift backdrop-blur-xl"
        >
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-panel p-1">
            {(
              [
                ['login', '登录'],
                ['register', '注册'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => {
                  setMode(k)
                  setErr('')
                }}
                className={`rounded-xl py-2.5 text-[13px] font-medium transition ${
                  mode === k ? 'bg-ink text-bg' : 'text-sub'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-5 space-y-3">
            <div>
              <label className="mb-1.5 block text-[11.5px] text-sub">账户名</label>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                placeholder="3 个字符以上"
                className="w-full rounded-2xl border border-line bg-bg px-4 py-3 text-[15px] text-ink outline-none transition placeholder:text-mute focus:border-brand/70"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[11.5px] text-sub">密码</label>
              <div className="relative">
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type={show ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder="6 位以上"
                  className="w-full rounded-2xl border border-line bg-bg px-4 py-3 pr-11 text-[15px] text-ink outline-none transition placeholder:text-mute focus:border-brand/70"
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-mute"
                  aria-label="显示密码"
                >
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {err && <p className="text-[12px] text-brand">{err}</p>}

            <button
              type="submit"
              disabled={busy}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-3.5 text-[15px] font-semibold text-white shadow-brand transition active:scale-[.985] disabled:opacity-60"
            >
              {busy ? <Loader2 size={17} className="animate-spin" /> : null}
              {mode === 'login' ? '进入稿程' : '创建账户'}
              {!busy && <ArrowRight size={16} />}
            </button>
          </form>

          <div className="my-4 flex items-center gap-3">
            <span className="h-px flex-1 bg-line" />
            <span className="text-[10.5px] text-mute">或者</span>
            <span className="h-px flex-1 bg-line" />
          </div>

          <button
            onClick={guest}
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-card py-3 text-[13px] font-medium text-sub transition active:scale-[.985]"
          >
            <Sparkles size={14} className="text-brand" />
            先以游客身份逛逛
          </button>
        </motion.div>

        <p className="mt-auto pt-8 text-center text-[10.5px] leading-relaxed text-mute">
          账号与数据保存在本机 · 不需要网络也能用
          <br />
          登录后可随时同步到自己的电脑
        </p>
      </div>
    </div>
  )
}
