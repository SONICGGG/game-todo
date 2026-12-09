import type { FilterId } from '../lib/actions'
import { THEMES } from '../lib/state'
import type { ThemeId } from '../types'

interface RailProps {
  filter: FilterId
  counts: Record<FilterId, number>
  theme: ThemeId
  onFilter: (filter: FilterId) => void
  onTheme: (theme: ThemeId) => void
  onOpenSettings: () => void
}

const FILTERS: Array<{ id: FilterId; label: string; glyph: string }> = [
  { id: 'all', label: '全部任务', glyph: '▤' },
  { id: 'main', label: '主线', glyph: '◆' },
  { id: 'side', label: '支线', glyph: '◇' },
  { id: 'active', label: '进行中', glyph: '▶' },
  { id: 'done', label: '已完成', glyph: '✔' }
]

export function Rail({ filter, counts, theme, onFilter, onTheme, onOpenSettings }: RailProps) {
  return (
    <nav className="rail">
      <div className="rail-group">
        <p className="rail-caption">任务筛选</p>
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`rail-item ${filter === item.id ? 'active' : ''}`}
            onClick={() => onFilter(item.id)}
          >
            <span className="rail-glyph" aria-hidden="true">
              {item.glyph}
            </span>
            <span className="rail-label">{item.label}</span>
            <span className="rail-count">{counts[item.id] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="rail-group">
        <p className="rail-caption">界面主题</p>
        <div className="rail-themes">
          {THEMES.map((item) => (
            <button
              key={item.id}
              type="button"
              data-theme-swatch={item.id}
              className={`theme-dot ${theme === item.id ? 'active' : ''}`}
              title={item.name}
              onClick={() => onTheme(item.id)}
            />
          ))}
        </div>
      </div>

      <button type="button" className="rail-settings" onClick={onOpenSettings}>
        <span aria-hidden="true">⚙</span> 设置
      </button>
    </nav>
  )
}
