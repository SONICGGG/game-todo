import { app, BrowserWindow, ipcMain, Menu, screen, shell } from 'electron'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import path from 'node:path'

type WindowState = {
  width: number
  height: number
  x?: number
  y?: number
  maximized: boolean
}

const DEFAULT_WINDOW: WindowState = { width: 1320, height: 860, maximized: false }
const MIN_WIDTH = 980
const MIN_HEIGHT = 620

const userDataDir = path.join(app.getPath('appData'), 'game-todo')
// productName 里带 “://” 不能直接当 Windows 目录名，这里固定数据目录
app.setPath('userData', userDataDir)

const questFile = path.join(userDataDir, 'quest-data.json')
const windowFile = path.join(userDataDir, 'window-state.json')

function ensureUserData(): void {
  if (!existsSync(userDataDir)) mkdirSync(userDataDir, { recursive: true })
}

function readJson<T>(file: string): T | null {
  try {
    if (!existsSync(file)) return null
    const raw = readFileSync(file, 'utf-8').trim()
    if (!raw) return null
    return JSON.parse(raw) as T
  } catch (err) {
    console.error(`[store] 读取失败 ${path.basename(file)}:`, err)
    return null
  }
}

function writeJsonAtomic(file: string, data: unknown): void {
  ensureUserData()
  const tmp = `${file}.tmp`
  writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8')
  renameSync(tmp, file)
}

function loadWindowState(): WindowState {
  const saved = readJson<Partial<WindowState>>(windowFile)
  if (!saved) return { ...DEFAULT_WINDOW }

  const state: WindowState = {
    width: Math.max(MIN_WIDTH, Number(saved.width) || DEFAULT_WINDOW.width),
    height: Math.max(MIN_HEIGHT, Number(saved.height) || DEFAULT_WINDOW.height),
    x: typeof saved.x === 'number' ? saved.x : undefined,
    y: typeof saved.y === 'number' ? saved.y : undefined,
    maximized: Boolean(saved.maximized)
  }

  // 校验窗口是否还落在某块屏幕内（拔掉副屏后不能把窗口丢到屏幕外）
  if (state.x !== undefined && state.y !== undefined) {
    const visible = screen.getAllDisplays().some((display) => {
      const { x, y, width, height } = display.workArea
      return (
        state.x! + state.width > x &&
        state.x! < x + width &&
        state.y! + state.height > y &&
        state.y! < y + height
      )
    })
    if (!visible) {
      state.x = undefined
      state.y = undefined
    }
  }

  return state
}

let mainWindow: BrowserWindow | null = null
let saveTimer: NodeJS.Timeout | null = null

function persistWindowState(): void {
  if (!mainWindow || mainWindow.isDestroyed()) return
  const maximized = mainWindow.isMaximized()
  const bounds = maximized ? mainWindow.getNormalBounds() : mainWindow.getBounds()
  writeJsonAtomic(windowFile, {
    width: bounds.width,
    height: bounds.height,
    x: bounds.x,
    y: bounds.y,
    maximized
  })
}

function scheduleWindowStateSave(): void {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(persistWindowState, 350)
}

function createWindow(): void {
  const state = loadWindowState()

  mainWindow = new BrowserWindow({
    width: state.width,
    height: state.height,
    x: state.x,
    y: state.y,
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT,
    frame: false,
    show: false,
    backgroundColor: '#07080c',
    title: 'GAME://TODO',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  })

  if (state.maximized) mainWindow.maximize()

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('resize', scheduleWindowStateSave)
  mainWindow.on('move', scheduleWindowStateSave)
  mainWindow.on('maximize', scheduleWindowStateSave)
  mainWindow.on('unmaximize', scheduleWindowStateSave)
  mainWindow.on('close', persistWindowState)
  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // 外部链接一律交给系统浏览器，不在应用内打开
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url)
    return { action: 'deny' }
  })

  mainWindow.webContents.on('will-navigate', (event, url) => {
    const devUrl = process.env.VITE_DEV_SERVER_URL
    if (devUrl && url.startsWith(devUrl)) return
    if (url.startsWith('file://')) return
    event.preventDefault()
    void shell.openExternal(url)
  })

  const devUrl = process.env.VITE_DEV_SERVER_URL
  if (devUrl) {
    void mainWindow.loadURL(devUrl)
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    void mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  }
}

function registerIpc(): void {
  ipcMain.handle('state:load', () => readJson<unknown>(questFile))

  ipcMain.handle('state:save', (_event, data: unknown) => {
    try {
      writeJsonAtomic(questFile, data)
      return { ok: true }
    } catch (err) {
      console.error('[store] 保存失败:', err)
      return { ok: false, error: String(err) }
    }
  })

  ipcMain.handle('app:open-link', async (_event, target: string) => {
    const value = String(target || '').trim()
    if (!value) return { ok: false, error: '空链接' }

    const looksLikeUrl = /^(https?|mailto|tel):/i.test(value)
    try {
      if (looksLikeUrl) {
        await shell.openExternal(value)
        return { ok: true }
      }
      const resolved = path.isAbsolute(value) ? value : path.resolve(value)
      if (existsSync(resolved)) {
        const error = await shell.openPath(resolved)
        return error ? { ok: false, error } : { ok: true }
      }
      return { ok: false, error: `路径不存在: ${resolved}` }
    } catch (err) {
      return { ok: false, error: String(err) }
    }
  })

  ipcMain.handle('app:data-path', () => questFile)

  ipcMain.on('window:always-on-top', (_event, flag: boolean) => {
    if (!mainWindow) return
    mainWindow.setAlwaysOnTop(Boolean(flag))
  })

  ipcMain.handle('window:toggle-maximize', () => {
    if (!mainWindow) return false
    if (mainWindow.isMaximized()) mainWindow.unmaximize()
    else mainWindow.maximize()
    return mainWindow.isMaximized()
  })

  ipcMain.handle('window:state', () => ({
    maximized: mainWindow?.isMaximized() ?? false
  }))

  ipcMain.on('window:minimize', () => mainWindow?.minimize())
  ipcMain.on('window:close', () => mainWindow?.close())
}

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  })

  void app.whenReady().then(() => {
    Menu.setApplicationMenu(null)
    ensureUserData()
    registerIpc()
    createWindow()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
