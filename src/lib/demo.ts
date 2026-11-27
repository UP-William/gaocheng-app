import { db, newProject, now } from './db'
import type { ImageRec, Project } from './types'

function art(c1: string, c2: string, variant: number) {
  const shapes =
    variant === 0
      ? `<circle cx="470" cy="180" r="220" fill="#fff" opacity=".16"/>
         <circle cx="120" cy="640" r="160" fill="#fff" opacity=".10"/>
         <path d="M0 560 Q150 480 300 560 T600 540" stroke="#fff" stroke-opacity=".35" fill="none" stroke-width="1.5"/>`
      : variant === 1
        ? `<circle cx="300" cy="420" r="190" stroke="#fff" stroke-opacity=".35" fill="none" stroke-width="1.5"/>
           <circle cx="300" cy="420" r="140" stroke="#fff" stroke-opacity=".22" fill="none" stroke-width="1.5"/>
           <circle cx="300" cy="420" r="90" fill="#fff" opacity=".12"/>`
        : variant === 2
          ? `<g stroke="#fff" stroke-opacity=".18">${Array.from({ length: 9 })
              .map((_, i) => `<line x1="${i * 75}" y1="0" x2="${i * 75}" y2="800"/>`)
              .join('')}${Array.from({ length: 11 })
              .map((_, i) => `<line x1="0" y1="${i * 80}" x2="600" y2="${i * 80}"/>`)
              .join('')}</g>
             <rect x="150" y="260" width="300" height="300" fill="#fff" opacity=".14" transform="rotate(12 300 410)"/>`
          : `<path d="M0 700 C180 520 340 760 600 500 L600 800 L0 800 Z" fill="#fff" opacity=".14"/>
             <circle cx="430" cy="210" r="110" fill="#fff" opacity=".2"/>`

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>
    </linearGradient></defs>
    <rect width="600" height="800" fill="url(#g)"/>${shapes}
  </svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

const ARTS = [
  art('#FF5F6D', '#FFC371', 0),
  art('#6A11CB', '#2575FC', 1),
  art('#11998E', '#38EF7D', 2),
  art('#FC5C7D', '#6A82FB', 3),
  art('#F7971E', '#FFD200', 1),
  art('#232526', '#5A3F37', 2),
]

let seeding: Promise<void> | null = null

export function seedDemo(): Promise<void> {
  if (!seeding) {
    seeding = doSeed().catch((e) => {
      seeding = null
      throw e
    })
  }
  return seeding
}

async function doSeed() {
  const seeded = await db.kv.get('seeded')
  if (seeded) return
  const count = await db.projects.count()
  if (count > 0) {
    await db.kv.put({ key: 'seeded', value: true })
    return
  }
  const day = (n: number) => {
    const d = new Date()
    d.setDate(d.getDate() + n)
    return d.toISOString().slice(0, 10)
  }
  const t = now()

  const p1: Project = {
    ...newProject({ title: '竹编灯具 · 毕业设计', deadline: day(6), tone: 1, estimate: 40 }),
    createdAt: t - 86400000 * 12,
  }
  p1.stages = [
    { done: true, date: day(-9), note: '确定竹篾编织方向' },
    { done: true, date: day(-4), note: '试了三种竹篾宽度' },
    { done: false },
    { done: false },
    { done: false },
  ]
  p1.note = '导师意见：灯罩的疏密节奏可以再明显一点，底部收口别太急。\n下次带 3 个比例的模型去。'

  const p2: Project = {
    ...newProject({ title: '城市公共座椅 · 竞赛', deadline: day(18), tone: 2, estimate: 24 }),
    createdAt: t - 86400000 * 5,
  }
  p2.stages = [{ done: true, date: day(-2) }, { done: false }, { done: false }, { done: false }, { done: false }]
  p2.note = '竞赛要求：可回收材料，模块化，能坐 3 人。'

  const p3: Project = {
    ...newProject({ title: '品牌视觉升级 · 客户', deadline: day(2), tone: 0, estimate: 16 }),
    createdAt: t - 86400000 * 20,
  }
  p3.stages = [
    { done: true, date: day(-15) },
    { done: true, date: day(-10) },
    { done: true, date: day(-3) },
    { done: false },
    { done: false },
  ]
  p3.note = '客户原话：「要高级，但不要高冷。」\n周五前给第二版字体组合。'

  const p4: Project = {
    ...newProject({ title: '展陈设计 · 城市记忆', deadline: day(-8), tone: 3 }),
    status: 'archived',
  }
  p4.stages = [0, 1, 2, 3, 4].map(() => ({ done: true }))
  p4.note = '已结项，复盘：动线比预想的长，下次把入口前移 3 米。'

  // 固定 id：手机和网页各自播种后同步不会出现重复的演示数据
  p1.id = 'demo-p1'
  p2.id = 'demo-p2'
  p3.id = 'demo-p3'
  p4.id = 'demo-p4'

  const projects = [p1, p2, p3, p4]
  projects[0].cover = ARTS[1]
  projects[1].cover = ARTS[2]
  projects[2].cover = ARTS[0]
  projects[3].cover = ARTS[3]

  const imgs: ImageRec[] = []
  const addImg = (id: string, pid: string, artUrl: string, stage: number, caption: string, offset: number) => {
    imgs.push({
      id,
      projectId: pid,
      data: artUrl,
      stage,
      caption,
      createdAt: t - 86400000 * offset,
      updatedAt: t - 86400000 * offset,
    })
  }
  addImg('demo-i1', p1.id, ARTS[1], 0, '初期草图', 8)
  addImg('demo-i2', p1.id, ARTS[4], 1, '竹篾试样', 4)
  addImg('demo-i3', p1.id, ARTS[5], 1, '结构节点', 3)
  addImg('demo-i4', p2.id, ARTS[2], 0, '场地分析', 3)
  addImg('demo-i5', p2.id, ARTS[3], 0, '形态推演', 2)
  addImg('demo-i6', p3.id, ARTS[0], 2, '字体组合 A', 5)
  addImg('demo-i7', p3.id, ARTS[4], 2, '字体组合 B', 4)
  addImg('demo-i8', p3.id, ARTS[1], 1, '色彩情绪板', 7)

  await db.transaction('rw', db.projects, db.images, db.kv, async () => {
    await db.projects.bulkAdd(projects)
    await db.images.bulkAdd(imgs)
    await db.kv.put({ key: 'seeded', value: true })
  })
}

export async function clearAllData() {
  await db.transaction('rw', db.projects, db.images, db.files, db.kv, async () => {
    await db.projects.clear()
    await db.images.clear()
    await db.files.clear()
    await db.kv.clear()
  })
}
