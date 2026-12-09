import { host } from '../lib/host'

interface TitleBarProps {
  subtitle: string
  onOpenSettings: () => void
}

export function TitleBar({ subtitle, onOpenSettings }: TitleBarProps) {
  return (
    <header className="titlebar">
      <div className="titlebar-brand">
        <span className="logo-mark" aria-hidden="true" />
        <span className="logo-text">
          GAME<span className="logo-slash">://</span>TODO
        </span>
        <span className="logo-sub">{subtitle}</span>
      </div>

      <div className="titlebar-actions">
        <button type="button" className="tb-btn" title="设置 (Ctrl+,)" onClick={onOpenSettings}>
          ⚙
        </button>
        {host.isDesktop && (
          <>
            <button type="button" className="tb-btn" title="最小化" onClick={() => host.minimize()}>
              —
            </button>
            <button
              type="button"
              className="tb-btn"
              title="最大化 / 还原"
              onClick={() => host.toggleMaximize()}
            >
              ▢
            </button>
            <button type="button" className="tb-btn danger" title="关闭" onClick={() => host.close()}>
              ✕
            </button>
          </>
        )}
      </div>
    </header>
  )
}
