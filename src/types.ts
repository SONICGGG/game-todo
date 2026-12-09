export type QuestKind = 'main' | 'side'
export type QuestStatus = 'todo' | 'doing' | 'done'
export type LinkType = 'url' | 'file' | 'contact'

export type ThemeId = 'cyberpunk' | 'witcher' | 'gow' | 'rdr2' | 'masseffect'

export interface QuestLink {
  id: string
  type: LinkType
  label: string
  target: string
}

export interface Quest {
  id: string
  title: string
  detail: string
  kind: QuestKind
  status: QuestStatus
  links: QuestLink[]
  groupId: string | null
  createdAt: number
  updatedAt: number
}

export interface QuestGroup {
  id: string
  name: string
  collapsed: boolean
}

export interface Settings {
  theme: ThemeId
  /** null 表示跟随屏幕分辨率自动缩放 */
  fontScale: number | null
  sound: boolean
  alwaysOnTop: boolean
  showCompleted: boolean
}

export interface QuestData {
  version: 1
  quests: Quest[]
  groups: QuestGroup[]
  settings: Settings
}

export type Container =
  | { type: 'kind'; kind: QuestKind }
  | { type: 'group'; groupId: string }

export interface DesktopApi {
  loadState(): Promise<unknown>
  saveState(data: unknown): Promise<{ ok: boolean; error?: string }>
  openLink(target: string): Promise<{ ok: boolean; error?: string }>
  dataPath(): Promise<string>
  setAlwaysOnTop(flag: boolean): void
  minimize(): void
  close(): void
  toggleMaximize(): Promise<boolean>
  windowState(): Promise<{ maximized: boolean }>
  platform: string
}
