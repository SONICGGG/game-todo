import type { DesktopApi } from './types'

declare global {
  interface Window {
    desktop?: DesktopApi
  }
}

const STORAGE_KEY = 'game-todo:data'

/**
 * 宿主适配层：Electron 里走 IPC 存到 userData/quest-data.json，
 * 纯浏览器里退化为 localStorage，方便直接用 `vite` 调界面。
 */
export const host = {
  get isDesktop(): boolean {
    return typeof window !== 'undefined' && Boolean(window.desktop)
  },

  get platform(): string {
    return window.desktop?.platform ?? 'browser'
  },

  async load(): Promise<unknown> {
    if (window.desktop) return window.desktop.loadState()
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  },

  async save(data: unknown): Promise<{ ok: boolean; error?: string }> {
    if (window.desktop) return window.desktop.saveState(data)
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
      return { ok: true }
    } catch (err) {
      return { ok: false, error: String(err) }
    }
  },

  async openLink(target: string): Promise<{ ok: boolean; error?: string }> {
    if (window.desktop) return window.desktop.openLink(target)
    try {
      window.open(target, '_blank', 'noopener')
      return { ok: true }
    } catch (err) {
      return { ok: false, error: String(err) }
    }
  },

  async dataPath(): Promise<string> {
    if (window.desktop) return window.desktop.dataPath()
    return 'localStorage（浏览器预览模式）'
  },

  setAlwaysOnTop(flag: boolean): void {
    window.desktop?.setAlwaysOnTop(flag)
  },

  minimize(): void {
    window.desktop?.minimize()
  },

  close(): void {
    window.desktop?.close()
  },

  toggleMaximize(): void {
    void window.desktop?.toggleMaximize()
  }
}
