import type { ReactNode } from 'react'

export function Empty({
  icon,
  title,
  hint,
  action,
}: {
  icon: ReactNode
  title: string
  hint?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center px-8 py-16 text-center">
      <div className="mb-4 grid h-16 w-16 place-items-center rounded-3xl border border-line bg-panel text-mute">
        {icon}
      </div>
      <h3 className="text-[15px] font-semibold">{title}</h3>
      {hint && <p className="mt-1.5 max-w-[220px] text-[12.5px] leading-relaxed text-mute">{hint}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
