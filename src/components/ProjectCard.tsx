import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MoreHorizontal } from 'lucide-react'
import type { Project } from '../lib/types'
import { STAGES } from '../lib/types'
import { currentStage, progressOf } from '../lib/db'
import { cn, deadlineText, deadlineTone, GRADIENTS } from '../lib/utils'

export function ProjectCard({
  project,
  index,
  onMenu,
}: {
  project: Project
  index: number
  onMenu: (p: Project) => void
}) {
  const stage = STAGES[currentStage(project)]
  const progress = progressOf(project)
  const ratio = index % 3 === 1 ? '4 / 5' : '3 / 4'

  return (
    <Link to={`/project/${project.id}`} className="group block">
      <motion.article
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, delay: Math.min(index * 0.035, 0.24), ease: [0.22, 1, 0.36, 1] }}
        className="overflow-hidden rounded-[22px] border border-line bg-card shadow-soft transition duration-300 group-hover:-translate-y-0.5 group-hover:shadow-lift"
      >
        <div className="relative overflow-hidden" style={{ aspectRatio: ratio }}>
          {project.cover ? (
            <img
              src={project.cover}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="absolute inset-0" style={{ background: GRADIENTS[project.tone % GRADIENTS.length] }} />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/5" />

          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-medium text-ink shadow-soft backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: stage.color }} />
            {stage.name}
          </span>

          <button
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              onMenu(project)
            }}
            aria-label="项目选项"
            className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-white/85 text-ink shadow-soft backdrop-blur transition active:scale-90"
          >
            <MoreHorizontal size={15} />
          </button>

          <div className="absolute inset-x-2.5 bottom-2 flex items-center gap-2">
            <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/35">
              <div
                className="h-full rounded-full bg-white transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="tabular text-[10px] font-semibold text-white">{progress}%</span>
          </div>
        </div>

        <div className="px-3.5 pb-3.5 pt-3">
          <h3 className="line-clamp-2 text-[14px] font-semibold leading-[1.35] tracking-tight">{project.title}</h3>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className={cn('text-[11px]', deadlineTone(project.deadline))}>{deadlineText(project.deadline)}</span>
            {project.status === 'archived' && <span className="text-[10px] text-mute">已归档</span>}
          </div>
        </div>
      </motion.article>
    </Link>
  )
}
