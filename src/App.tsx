import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Container, Quest, QuestData, QuestKind, Settings } from './types'
import { host } from './lib/host'
import type { FilterId, QuestActions } from './lib/actions'
import { createDefaultData, detectFontScale, moveQuest, normalizeData, uid } from './lib/state'
import { playCue } from './lib/sound'
import { TitleBar } from './components/TitleBar'
import { Rail } from './components/Rail'
import { QuickAdd } from './components/QuickAdd'
import { QuestBoard } from './components/QuestBoard'
import { SettingsDrawer } from './components/SettingsDrawer'

const FILTER_TITLE: Record<FilterId, string> = {
  all: '任务总览',
  main: '主线任务',
  side: '支线任务',
  active: '进行中',
  done: '已完成'
}

export function App() {
  const [data, setData] = useState<QuestData>(() => createDefaultData())
  const [loaded, setLoaded] = useState(false)
  const [filter, setFilter] = useState<FilterId>('all')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [selection, setSelection] = useState<string[]>([])
  const [selectionMode, setSelectionMode] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const toastTimer = useRef<number | null>(null)
  const soundRef = useRef(true)

  soundRef.current = data.settings.sound

  const cue = useCallback((name: Parameters<typeof playCue>[0]) => {
    if (soundRef.current) playCue(name)
  }, [])

  const showToast = useCallback((message: string) => {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2600)
  }, [])

  // 首次加载
  useEffect(() => {
    let alive = true
    void host.load().then((raw) => {
      if (!alive) return
      setData(normalizeData(raw))
      setLoaded(true)
    })
    return () => {
      alive = false
    }
  }, [])

  // 防抖保存
  useEffect(() => {
    if (!loaded) return
    const timer = window.setTimeout(() => {
      void host.save(data).then((result) => {
        if (!result.ok) showToast(`保存失败：${result.error ?? '未知错误'}`)
      })
    }, 350)
    return () => window.clearTimeout(timer)
  }, [data, loaded, showToast])

  const scale = data.settings.fontScale ?? detectFontScale()

  useEffect(() => {
    document.documentElement.dataset.theme = data.settings.theme
  }, [data.settings.theme])

  useEffect(() => {
    document.documentElement.style.fontSize = `${(16 * scale).toFixed(2)}px`
  }, [scale])

  useEffect(() => {
    if (!loaded) return
    host.setAlwaysOnTop(data.settings.alwaysOnTop)
  }, [data.settings.alwaysOnTop, loaded])

  const update = useCallback((id: string, patch: Partial<Quest>) => {
    setData((prev) => ({
      ...prev,
      quests: prev.quests.map((quest) =>
        quest.id === id ? { ...quest, ...patch, updatedAt: Date.now() } : quest
      )
    }))
  }, [])

  const add = useCallback(
    (title: string, kind: QuestKind) => {
      const now = Date.now()
      const quest: Quest = {
        id: uid(),
        title,
        detail: '',
        kind,
        status: 'todo',
        links: [],
        groupId: null,
        createdAt: now,
        updatedAt: now
      }
      setData((prev) => ({ ...prev, quests: [...prev.quests, quest] }))
      cue('add')
    },
    [cue]
  )

  const remove = useCallback(
    (id: string) => {
      setData((prev) => {
        const quests = prev.quests.filter((quest) => quest.id !== id)
        const groups = prev.groups.filter((group) =>
          quests.some((quest) => quest.groupId === group.id)
        )
        return { ...prev, quests, groups }
      })
      setSelection((prev) => prev.filter((item) => item !== id))
      cue('delete')
    },
    [cue]
  )

  const setStatus = useCallback(
    (id: string, status: Quest['status']) => {
      update(id, { status })
      cue(status === 'done' ? 'done' : 'undo')
    },
    [cue, update]
  )

  const addLink = useCallback(
    (id: string, link: Omit<Quest['links'][number], 'id'>) => {
      setData((prev) => ({
        ...prev,
        quests: prev.quests.map((quest) =>
          quest.id === id
            ? {
                ...quest,
                links: [...quest.links, { ...link, id: uid() }],
                updatedAt: Date.now()
              }
            : quest
        )
      }))
      cue('add')
    },
    [cue]
  )

  const removeLink = useCallback((id: string, linkId: string) => {
    setData((prev) => ({
      ...prev,
      quests: prev.quests.map((quest) =>
        quest.id === id
          ? { ...quest, links: quest.links.filter((link) => link.id !== linkId), updatedAt: Date.now() }
          : quest
      )
    }))
  }, [])

  const openLink = useCallback(
    async (target: string) => {
      const result = await host.openLink(target)
      if (!result.ok) showToast(`打开失败：${result.error ?? '未知错误'}`)
      else cue('open')
    },
    [cue, showToast]
  )

  const move = useCallback((draggedId: string, targetId: string | null, container: Container) => {
    setData((prev) => moveQuest(prev, draggedId, targetId, container))
  }, [])

  const createGroup = useCallback(
    (ids: string[]) => {
      if (ids.length < 2) {
        showToast('至少要选中 2 个任务才能绑定')
        return
      }
      const groupId = uid()
      setData((prev) => ({
        ...prev,
        groups: [
          ...prev.groups,
          { id: groupId, name: `任务组 ${prev.groups.length + 1}`, collapsed: false }
        ],
        quests: prev.quests.map((quest) =>
          ids.includes(quest.id) ? { ...quest, groupId, updatedAt: Date.now() } : quest
        )
      }))
      setSelection([])
      setSelectionMode(false)
      cue('bind')
    },
    [cue, showToast]
  )

  const renameGroup = useCallback((id: string, name: string) => {
    setData((prev) => ({
      ...prev,
      groups: prev.groups.map((group) => (group.id === id ? { ...group, name } : group))
    }))
  }, [])

  const ungroup = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      groups: prev.groups.filter((group) => group.id !== id),
      quests: prev.quests.map((quest) =>
        quest.groupId === id ? { ...quest, groupId: null, updatedAt: Date.now() } : quest
      )
    }))
  }, [])

  const toggleGroup = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      groups: prev.groups.map((group) =>
        group.id === id ? { ...group, collapsed: !group.collapsed } : group
      )
    }))
  }, [])

  const setSettings = useCallback((patch: Partial<Settings>) => {
    setData((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }))
  }, [])

  const toggleSelect = useCallback((id: string) => {
    setSelection((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }, [])

  const toggleSelectionMode = useCallback(() => {
    setSelectionMode((prev) => {
      if (prev) setSelection([])
      return !prev
    })
  }, [])

  const clearSelection = useCallback(() => setSelection([]), [])

  // 快捷键
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === ',') {
        event.preventDefault()
        setSettingsOpen((prev) => !prev)
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') {
        event.preventDefault()
        toggleSelectionMode()
      }
      if (event.key === 'Escape') {
        setSettingsOpen(false)
        setSelection([])
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleSelectionMode])

  const counts = useMemo<Record<FilterId, number>>(() => {
    const active = data.quests.filter((quest) => quest.status !== 'done').length
    return {
      all: data.quests.length,
      main: data.quests.filter((quest) => quest.kind === 'main' && quest.status !== 'done').length,
      side: data.quests.filter((quest) => quest.kind === 'side' && quest.status !== 'done').length,
      active,
      done: data.quests.filter((quest) => quest.status === 'done').length
    }
  }, [data.quests])

  const stats = useMemo(() => {
    const main = data.quests.filter((quest) => quest.kind === 'main')
    const side = data.quests.filter((quest) => quest.kind === 'side')
    const mainDone = main.filter((quest) => quest.status === 'done').length
    const sideDone = side.filter((quest) => quest.status === 'done').length
    const total = data.quests.length
    const done = data.quests.filter((quest) => quest.status === 'done').length
    return {
      main,
      side,
      mainDone,
      sideDone,
      total,
      done,
      progress: total === 0 ? 0 : Math.round((done / total) * 100)
    }
  }, [data.quests])

  const actions: QuestActions = {
    add,
    update,
    remove,
    setStatus,
    addLink,
    removeLink,
    openLink,
    move,
    createGroup,
    renameGroup,
    ungroup,
    toggleGroup,
    setSettings,
    selection,
    selectionMode,
    toggleSelect,
    toggleSelectionMode,
    clearSelection
  }

  const subtitle = `主线 ${stats.mainDone}/${stats.main.length} · 支线 ${stats.sideDone}/${stats.side.length}`

  return (
    <div className="app">
      <TitleBar subtitle={subtitle} onOpenSettings={() => setSettingsOpen(true)} />

      <div className="app-body">
        <Rail
          filter={filter}
          counts={counts}
          theme={data.settings.theme}
          onFilter={setFilter}
          onTheme={(theme) => setSettings({ theme })}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <main className="workspace">
          <div className="workspace-head">
            <div className="workspace-title">
              <h1>{FILTER_TITLE[filter]}</h1>
              <p className="workspace-sub">
                完成 {stats.done}/{stats.total} · 进度 {stats.progress}%
              </p>
            </div>

            <div className="workspace-tools">
              <button
                type="button"
                className={`tool-btn ${selectionMode ? 'active' : ''}`}
                onClick={toggleSelectionMode}
                title="多选绑定 (Ctrl+B)"
              >
                ☑ 多选绑定
              </button>
            </div>
          </div>

          <div className="progress-track" title={`总进度 ${stats.progress}%`}>
            <div className="progress-fill" style={{ width: `${stats.progress}%` }} />
          </div>

          <QuickAdd onAdd={add} />

          <QuestBoard data={data} actions={actions} filter={filter} />
        </main>
      </div>

      {selection.length > 0 && (
        <div className="selection-bar">
          <span className="selection-count">已选 {selection.length} 项</span>
          <button type="button" className="primary" onClick={() => createGroup(selection)}>
            ⛓ 绑定为任务组
          </button>
          <button type="button" onClick={clearSelection}>
            取消
          </button>
        </div>
      )}

      {settingsOpen && (
        <SettingsDrawer
          settings={data.settings}
          autoScale={detectFontScale()}
          onChange={setSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
