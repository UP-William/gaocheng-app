import { createContext, useCallback, useContext, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

export interface ConfirmOptions {
  title: string
  desc?: string
  ok?: string
  cancel?: string
  danger?: boolean
}

type ConfirmFn = (opts: ConfirmOptions) => Promise<boolean>

const Ctx = createContext<ConfirmFn>(async () => false)
export const useConfirm = () => useContext(Ctx)

export function DialogProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null)
  const resolver = useRef<((v: boolean) => void) | null>(null)

  const confirm = useCallback<ConfirmFn>((o) => {
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve
      setOpts(o)
    })
  }, [])

  const close = (value: boolean) => {
    resolver.current?.(value)
    resolver.current = null
    setOpts(null)
  }

  return (
    <Ctx.Provider value={confirm}>
      {children}
      <AnimatePresence>
        {opts && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => close(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl border border-line bg-panel p-6 shadow-glow"
            >
              <h3 className="text-[17px] font-semibold tracking-tight">{opts.title}</h3>
              {opts.desc && <p className="mt-2 text-[13px] leading-relaxed text-sub">{opts.desc}</p>}
              <div className="mt-6 flex gap-2.5">
                <button
                  onClick={() => close(false)}
                  className="flex-1 rounded-full border border-line bg-card py-3 text-[14px] font-medium text-sub transition active:scale-[.98]"
                >
                  {opts.cancel || '取消'}
                </button>
                <button
                  onClick={() => close(true)}
                  className={`flex-1 rounded-full py-3 text-[14px] font-semibold text-white transition active:scale-[.98] ${
                    opts.danger ? 'bg-brand' : 'bg-ink text-bg'
                  }`}
                >
                  {opts.ok || '确定'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Ctx.Provider>
  )
}
