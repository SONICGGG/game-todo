import { contextBridge, ipcRenderer } from 'electron'

const api = {
  loadState: (): Promise<unknown> => ipcRenderer.invoke('state:load'),
  saveState: (data: unknown): Promise<{ ok: boolean; error?: string }> =>
    ipcRenderer.invoke('state:save', data),
  openLink: (target: string): Promise<{ ok: boolean; error?: string }> =>
    ipcRenderer.invoke('app:open-link', target),
  dataPath: (): Promise<string> => ipcRenderer.invoke('app:data-path'),
  setAlwaysOnTop: (flag: boolean): void => ipcRenderer.send('window:always-on-top', Boolean(flag)),
  minimize: (): void => ipcRenderer.send('window:minimize'),
  close: (): void => ipcRenderer.send('window:close'),
  toggleMaximize: (): Promise<boolean> => ipcRenderer.invoke('window:toggle-maximize'),
  windowState: (): Promise<{ maximized: boolean }> => ipcRenderer.invoke('window:state'),
  platform: process.platform as string
}

contextBridge.exposeInMainWorld('desktop', api)
