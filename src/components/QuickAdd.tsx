import { useState } from 'react'
import type { QuestKind } from '../types'

interface QuickAddProps {
  onAdd: (title: string, kind: QuestKind) => void
}

export function QuickAdd({ onAdd }: QuickAddProps) {
  const [title, setTitle] = useState('')
  const [kind, setKind] = useState<QuestKind>('main')

  const submit = () => {
    const value = title.trim()
    if (!value) return
    onAdd(value, kind)
    setTitle('')
  }

  return (
    <div className="quick-add">
      <div className="qa-kind">
        <button
          type="button"
          className={kind === 'main' ? 'active' : ''}
          onClick={() => setKind('main')}
        >
          主线
        </button>
        <button
          type="button"
          className={kind === 'side' ? 'active' : ''}
          onClick={() => setKind('side')}
        >
          支线
        </button>
      </div>

      <input
        className="qa-input"
        value={title}
        placeholder="输入任务标题，回车创建…"
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') submit()
          if (event.key === 'Escape') setTitle('')
        }}
      />

      <button type="button" className="qa-submit" onClick={submit} disabled={!title.trim()}>
        + 接取
      </button>
    </div>
  )
}
