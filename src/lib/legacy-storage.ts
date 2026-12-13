// 仅用于读取同一域名下旧版本保存的数据。
export const LEGACY_LOCALE_COOKIE = 'cyber_locale'
export const LEGACY_PROMPT_KEY = 'cyber-shot:prompt-builder'
export const LEGACY_LIKE_KEY = 'cyber-shot:like-intent'
export const LEGACY_ANALYTICS_KEY = 'cyber-shot:analytics-consent'

export function readMigratedItem(
  storage: Storage,
  key: string,
  legacyKey: string
) {
  const current = storage.getItem(key)
  if (current !== null) {
    return current
  }
  const previous = storage.getItem(legacyKey)
  if (previous !== null) {
    try {
      storage.setItem(key, previous)
      // 仍在运行的旧标签页会监听删除事件，并把缺失的统计偏好视为允许。
      if (legacyKey !== LEGACY_ANALYTICS_KEY || previous !== 'deny') {
        storage.removeItem(legacyKey)
      }
    } catch {
      // 配额不足或只读时仍可使用原值，下次读取再尝试迁移。
    }
  }
  return previous
}
