import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

export function Sheet({
  open,
  onClose,
  title,
  desc,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title?: string
  desc?: string
  children: ReactNode
  footer?: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[80] bg-black/65 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed inset-x-0 bottom-0 z-[81] mx-auto flex max-h-[90vh] w-full max-w-xl flex-col rounded-t-[28px] border-t border-line bg-panel pb-[max(18px,env(safe-area-inset-bottom))] shadow-glow"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 34 }}
          >
            <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-line" />
            <div className="flex shrink-0 items-start justify-between px-5 pb-1 pt-3">
              <div>
                {title && <h2 className="text-[19px] font-semibold tracking-tight">{title}</h2>}
                {desc && <p className="mt-1 text-[12.5px] text-sub">{desc}</p>}
              </div>
              <button onClick={onClose} className="icon-btn h-8 w-8" aria-label="关闭">
                <X size={15} />
              </button>
            </div>
            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-5 pb-2 pt-3">{children}</div>
            {footer && <div className="shrink-0 px-5 pt-3">{footer}</div>}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
