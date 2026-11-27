import { Check } from 'lucide-react'
import type { Project } from '../lib/types'
import { STAGES } from '../lib/types'
import { currentStage } from '../lib/db'
import { cn, fmtDate } from '../lib/utils'

export function Timeline({ project, onPick }: { project: Project; onPick: (i: number) => void }) {
  const cur = currentStage(project)

  return (
    <div className="no-scrollbar overflow-x-auto">
      <div className="flex min-w-[440px] px-3 py-3">
        {STAGES.map((s, i) => {
          const st = project.stages[i]
          const done = !!st?.done
          const isCur = !done && i === cur
          return (
            <button
              key={s.key}
              onClick={() => onPick(i)}
              className="relative flex flex-1 flex-col items-center gap-1.5 pt-1"
            >
              {i > 0 && (
                <span
                  className="absolute left-[-50%] right-[50%] top-[17px] h-[1.5px]"
                  style={{ background: done ? s.color : 'var(--line)' }}
                />
              )}

              <span
                className={cn(
                  'relative z-10 grid h-[30px] w-[30px] place-items-center rounded-full border text-[11px] font-semibold transition',
                  done
                    ? 'border-transparent text-white'
                    : isCur
                      ? 'border-2 bg-bg'
                      : 'border-line bg-panel text-mute',
                )}
                style={
                  done
                    ? { background: s.color }
                    : isCur
                      ? { borderColor: s.color, color: s.color }
                      : undefined
                }
              >
                {done ? <Check size={14} strokeWidth={3} /> : i + 1}
                {isCur && (
                  <span
                    className="absolute inset-0 -z-10 animate-breathe rounded-full"
                    style={{ background: s.color }}
                  />
                )}
              </span>

              <span
                className={cn(
                  'text-[11px] leading-none',
                  isCur ? 'font-semibold' : done ? 'text-sub' : 'text-mute',
                )}
                style={isCur ? { color: s.color } : undefined}
              >
                {s.name}
              </span>
              <span className="h-3 text-[9.5px] leading-none text-mute">
                {done && st?.date ? fmtDate(st.date, 'M/d') : ''}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
