import type { GetStorage } from './notesStorage'

/** An in-memory storage for tests. `fail` makes one method throw, as a full storage does. */
export function createFakeStorage(items: Record<string, string> = {}) {
  const map = new Map(Object.entries(items))
  const failing = new Set<string>()
  const guard = (method: string) => {
    if (failing.has(method)) throw new Error(`${method} failed`)
  }
  const storage: ReturnType<GetStorage> = {
    getItem: (key) => {
      guard('getItem')
      return map.get(key) ?? null
    },
    setItem: (key, value) => {
      guard('setItem')
      map.set(key, value)
    },
    removeItem: (key) => {
      guard('removeItem')
      map.delete(key)
    },
  }
  return {
    getStorage: () => storage,
    fail: (method: keyof typeof storage) => failing.add(method),
    recover: (method: keyof typeof storage) => failing.delete(method),
    items: () => Object.fromEntries(map),
  }
}
