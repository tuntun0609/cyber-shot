import type { PromptConfig } from './build'

export const PROMPT_DRAFT_KEY = 'cyber-shot:prompt-builder'
// 每个版本单独存储，多个标签页存档时不会互相覆盖。
const VERSION_PREFIX = `${PROMPT_DRAFT_KEY}:version:`

export interface PromptVersion {
  config: unknown
  createdAt: string
  id: string
  name: string
}

export function savePromptVersion(
  storage: Storage,
  name: string,
  config: PromptConfig
): PromptVersion {
  const id = crypto.randomUUID()
  const version = {
    config,
    createdAt: new Date().toISOString(),
    name: name.trim() || '未命名版本',
  }
  storage.setItem(`${VERSION_PREFIX}${id}`, JSON.stringify(version))
  return { ...version, id }
}

function parseVersion(id: string, value: string): PromptVersion | undefined {
  try {
    const saved = JSON.parse(value)
    if (
      typeof saved?.name === 'string' &&
      typeof saved.createdAt === 'string' &&
      Number.isFinite(Date.parse(saved.createdAt)) &&
      saved.config?.state !== null &&
      typeof saved.config?.state === 'object' &&
      !Array.isArray(saved.config.state)
    ) {
      return {
        config: saved.config,
        createdAt: saved.createdAt,
        id,
        name: saved.name,
      }
    }
  } catch {
    // 单条存档损坏时仍可使用其余版本。
  }
}

export function listPromptVersions(storage: Storage): PromptVersion[] {
  const versions: PromptVersion[] = []
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i)
    if (!key?.startsWith(VERSION_PREFIX)) {
      continue
    }
    const value = storage.getItem(key)
    const version =
      value && parseVersion(key.slice(VERSION_PREFIX.length), value)
    if (version) {
      versions.push(version)
    }
  }
  return versions.sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  )
}

export function deletePromptVersion(storage: Storage, id: string) {
  storage.removeItem(`${VERSION_PREFIX}${id}`)
}
