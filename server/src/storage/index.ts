import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

/** Private file storage (D10). Files are never served directly; only via authorised endpoints. */
export interface Storage {
  put(userId: string, data: Buffer, ext: string): Promise<string>
  get(key: string): Promise<Buffer>
  delete(key: string): Promise<void>
}

export class LocalStorage implements Storage {
  constructor(private root: string) {}

  private resolve(key: string) {
    const full = path.resolve(this.root, key)
    if (!full.startsWith(path.resolve(this.root) + path.sep)) throw new Error('Invalid storage key')
    return full
  }

  async put(userId: string, data: Buffer, ext: string) {
    const key = `${userId}/${randomUUID()}${ext}`
    const full = this.resolve(key)
    await mkdir(path.dirname(full), { recursive: true })
    await writeFile(full, data, { mode: 0o600 })
    return key
  }

  get(key: string) { return readFile(this.resolve(key)) }

  async delete(key: string) { await rm(this.resolve(key), { force: true }) }
}

/** In-memory driver for tests. */
export class MemoryStorage implements Storage {
  files = new Map<string, Buffer>()
  async put(userId: string, data: Buffer, ext: string) {
    const key = `${userId}/${randomUUID()}${ext}`
    this.files.set(key, data)
    return key
  }
  async get(key: string) {
    const f = this.files.get(key)
    if (!f) throw new Error('not found')
    return f
  }
  async delete(key: string) { this.files.delete(key) }
}
