import type { Container, Quest, QuestData, QuestGroup, QuestKind, Settings, ThemeId } from '../types'

export const THEMES: Array<{ id: ThemeId; name: string; hint: string }> = [
  { id: 'cyberpunk', name: '赛博朋克 2077', hint: '霓虹 / 扫描线 / 切角' },
  { id: 'witcher', name: '巫师三', hint: '羊皮纸 / 暗金 / 衬线' },
  { id: 'gow', name: '战神', hint: '石雕 / 霜蓝 / 厚重' },
  { id: 'rdr2', name: '荒野大镖客', hint: '做旧牛皮 / 暖棕' },
  { id: 'masseffect', name: '质量效应', hint: '深空蓝 / 全息橙' }
]

export const DEFAULT_SETTINGS: Settings = {
  theme: 'cyberpunk',
  fontScale: null,
  sound: true,
  alwaysOnTop: false,
  showCompleted: true
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function createDefaultData(): QuestData {
  return { version: 1, quests: [], groups: [], settings: { ...DEFAULT_SETTINGS } }
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function normalizeQuest(raw: unknown): Quest | null {
  if (!raw || typeof raw !== 'object') return null
  const item = raw as Record<string, unknown>
  const title = asString(item.title).trim()
  if (!title) return null

  const kind: QuestKind = item.kind === 'side' ? 'side' : 'main'
  const status =
    item.status === 'doing' || item.status === 'done' ? (item.status as Quest['status']) : 'todo'

  const links = Array.isArray(item.links)
    ? item.links
        .filter((link): link is Record<string, unknown> => Boolean(link) && typeof link === 'object')
        .map((link) => ({
          id: asString(link.id, uid()),
          type: link.type === 'file' || link.type === 'contact' ? (link.type as 'file' | 'contact') : 'url',
          label: asString(link.label, '链接'),
          target: asString(link.target)
        }))
        .filter((link) => link.target.length > 0)
    : []

  return {
    id: asString(item.id, uid()),
    title,
    detail: asString(item.detail),
    kind,
    status,
    links,
    groupId: typeof item.groupId === 'string' && item.groupId ? item.groupId : null,
    createdAt: asNumber(item.createdAt, Date.now()),
    updatedAt: asNumber(item.updatedAt, Date.now())
  }
}

/** 读取旧数据时做一次兜底，避免字段缺失把界面打崩 */
export function normalizeData(raw: unknown): QuestData {
  if (!raw || typeof raw !== 'object') return createDefaultData()
  const data = raw as Record<string, unknown>

  const quests = Array.isArray(data.quests)
    ? data.quests.map(normalizeQuest).filter((q): q is Quest => q !== null)
    : []

  const groups: QuestGroup[] = Array.isArray(data.groups)
    ? data.groups
        .filter((g): g is Record<string, unknown> => Boolean(g) && typeof g === 'object')
        .map((g) => ({
          id: asString(g.id, uid()),
          name: asString(g.name, '未命名任务组'),
          collapsed: Boolean(g.collapsed)
        }))
    : []

  const knownGroups = new Set(groups.map((g) => g.id))
  for (const quest of quests) {
    if (quest.groupId && !knownGroups.has(quest.groupId)) quest.groupId = null
  }

  const rawSettings = (data.settings ?? {}) as Record<string, unknown>
  const theme = THEMES.some((t) => t.id === rawSettings.theme)
    ? (rawSettings.theme as ThemeId)
    : DEFAULT_SETTINGS.theme

  const settings: Settings = {
    theme,
    fontScale:
      typeof rawSettings.fontScale === 'number' && rawSettings.fontScale > 0
        ? rawSettings.fontScale
        : null,
    sound: rawSettings.sound === undefined ? true : Boolean(rawSettings.sound),
    alwaysOnTop: Boolean(rawSettings.alwaysOnTop),
    showCompleted: rawSettings.showCompleted === undefined ? true : Boolean(rawSettings.showCompleted)
  }

  return { version: 1, quests, groups, settings }
}

/** 以 Windows 100%（1920 物理像素）为基准，按屏幕分辨率自动缩放 */
export function detectFontScale(): number {
  try {
    const physicalWidth = window.screen.width * (window.devicePixelRatio || 1)
    const scale = physicalWidth / 1920
    return Math.min(1.5, Math.max(0.85, Math.round(scale * 20) / 20))
  } catch {
    return 1
  }
}

export function questsInContainer(quests: Quest[], container: Container): Quest[] {
  return quests.filter((quest) =>
    container.type === 'kind'
      ? quest.groupId === null && quest.kind === container.kind
      : quest.groupId === container.groupId
  )
}

/**
 * 拖拽落点：把 draggedId 移动到 targetId 之前；targetId 为 null 时追加到容器末尾。
 */
export function moveQuest(
  data: QuestData,
  draggedId: string,
  targetId: string | null,
  container: Container
): QuestData {
  const dragged = data.quests.find((q) => q.id === draggedId)
  if (!dragged) return data

  const rest = data.quests.filter((q) => q.id !== draggedId)
  const moved: Quest = {
    ...dragged,
    kind: container.type === 'kind' ? container.kind : dragged.kind,
    groupId: container.type === 'group' ? container.groupId : null,
    updatedAt: Date.now()
  }

  let index = rest.length
  if (targetId) {
    const found = rest.findIndex((q) => q.id === targetId)
    if (found >= 0) index = found
  } else {
    let lastOfContainer = -1
    rest.forEach((quest, i) => {
      const inContainer =
        container.type === 'kind'
          ? quest.groupId === null && quest.kind === container.kind
          : quest.groupId === container.groupId
      if (inContainer) lastOfContainer = i
    })
    index = lastOfContainer >= 0 ? lastOfContainer + 1 : rest.length
  }

  return {
    ...data,
    quests: [...rest.slice(0, index), moved, ...rest.slice(index)]
  }
}
