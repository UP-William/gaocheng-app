import bcrypt from 'bcryptjs'
import { db, uid } from './db'
import type { User } from './types'

const SESSION_KEY = 'gc_session'

export function currentUserId(): string | null {
  return localStorage.getItem(SESSION_KEY)
}

export function setSession(id: string | null) {
  if (id) localStorage.setItem(SESSION_KEY, id)
  else localStorage.removeItem(SESSION_KEY)
}

export async function getCurrentUser(): Promise<User | undefined> {
  const id = currentUserId()
  if (!id) return undefined
  return db.users.get(id)
}

export async function register(username: string, password: string): Promise<User> {
  const name = username.trim()
  if (name.length < 3) throw new Error('用户名至少 3 个字符')
  if (password.length < 6) throw new Error('密码至少 6 位')
  const exists = await db.users.where('username').equals(name).first()
  if (exists) throw new Error('这个用户名已被占用')
  const hash = bcrypt.hashSync(password, 8)
  const user: User = { id: uid(), username: name, hash, createdAt: Date.now() }
  await db.users.add(user)
  return user
}

export async function login(username: string, password: string): Promise<User> {
  const name = username.trim()
  const user = await db.users.where('username').equals(name).first()
  if (!user || !user.hash) throw new Error('用户名或密码不对')
  if (!bcrypt.compareSync(password, user.hash)) throw new Error('用户名或密码不对')
  return user
}

export async function enterGuest(): Promise<User> {
  const existing = await db.users.where('guest').equals(1).first()
  if (existing) return existing
  const user: User = { id: uid(), username: '游客', guest: true, createdAt: Date.now() }
  await db.users.add(user)
  return user
}

export async function upgradeGuest(username: string, password: string): Promise<User> {
  const id = currentUserId()
  if (!id) throw new Error('没有登录')
  const name = username.trim()
  if (name.length < 3) throw new Error('用户名至少 3 个字符')
  if (password.length < 6) throw new Error('密码至少 6 位')
  const exists = await db.users.where('username').equals(name).first()
  if (exists && exists.id !== id) throw new Error('这个用户名已被占用')
  const hash = bcrypt.hashSync(password, 8)
  await db.users.update(id, { username: name, hash, guest: false })
  return (await db.users.get(id))!
}
