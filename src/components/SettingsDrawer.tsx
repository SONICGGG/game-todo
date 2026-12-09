import { useEffect, useState } from 'react'
import { host } from '../lib/host'
import { THEMES } from '../lib/state'
import type { Settings, ThemeId } from '../types'

interface SettingsDrawerProps {
  settings: Settings
  autoScale: number
  onChange: (patch: Partial<Settings>) => void
  onClose: () => void
}

export function SettingsDrawer({ settings, autoScale, onChange, onClose }: SettingsDrawerProps) {
  const [dataPath, setDataPath] = useState('')

  useEffect(() => {
    void host.dataPath().then((value) => setDataPath(value))
  }, [])

  const effectiveScale = settings.fontScale ?? autoScale

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer" onClick={(event) => event.stopPropagation()}>
        <header className="drawer-head">
          <h2>设置</h2>
          <button type="button" className="drawer-close" onClick={onClose} title="关闭">
            ✕
          </button>
        </header>

        <div className="drawer-body">
          <section className="drawer-section">
            <h3>界面主题</h3>
            <div className="theme-grid">
              {THEMES.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  className={`theme-card ${settings.theme === theme.id ? 'active' : ''}`}
                  onClick={() => onChange({ theme: theme.id as ThemeId })}
                >
                  <span className="theme-card-dot" data-theme-swatch={theme.id} />
                  <span className="theme-card-name">{theme.name}</span>
                  <span className="theme-card-hint">{theme.hint}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="drawer-section">
            <h3>
              字体缩放
              <span className="drawer-value">{Math.round(effectiveScale * 100)}%</span>
            </h3>
            <label className="switch-row">
              <input
                type="checkbox"
                checked={settings.fontScale === null}
                onChange={(event) => onChange({ fontScale: event.target.checked ? null : autoScale })}
              />
              <span>根据屏幕分辨率自动缩放（以 Windows 100% / 1920 宽为基准）</span>
            </label>
            <input
              type="range"
              min={0.85}
              max={1.5}
              step={0.05}
              value={effectiveScale}
              disabled={settings.fontScale === null}
              onChange={(event) => onChange({ fontScale: Number(event.target.value) })}
            />
            <div className="range-ticks">
              <span>85%</span>
              <span>100%</span>
              <span>150%</span>
            </div>
          </section>

          <section className="drawer-section">
            <h3>交互</h3>
            <label className="switch-row">
              <input
                type="checkbox"
                checked={settings.sound}
                onChange={(event) => onChange({ sound: event.target.checked })}
              />
              <span>操作音效（接取 / 完成 / 绑定）</span>
            </label>
            <label className="switch-row">
              <input
                type="checkbox"
                checked={settings.alwaysOnTop}
                onChange={(event) => onChange({ alwaysOnTop: event.target.checked })}
              />
              <span>窗口置顶显示</span>
            </label>
            <label className="switch-row">
              <input
                type="checkbox"
                checked={settings.showCompleted}
                onChange={(event) => onChange({ showCompleted: event.target.checked })}
              />
              <span>在任务板底部显示「已完成」区块</span>
            </label>
          </section>

          <section className="drawer-section">
            <h3>数据</h3>
            <p className="drawer-note">
              任务保存在本机，退出自动保存，位置：
              <code>{dataPath || '读取中…'}</code>
            </p>
            <p className="drawer-note dim">
              窗口大小与位置也会记住。想迁移到别的机器，拷贝这个 JSON 文件即可。
            </p>
          </section>
        </div>
      </aside>
    </div>
  )
}
