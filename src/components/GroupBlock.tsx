import { useState } from 'react'
import type { Container, Quest, QuestGroup } from '../types'
import type { QuestActions } from '../lib/actions'
import { QuestCard } from './QuestCard'

interface GroupBlockProps {
  group: QuestGroup
  quests: Quest[]
  actions: QuestActions
  draggedId: string | null
  overId: string | null
  onDragStart: (id: string) => void
  onDragEnd: () => void
  onHover: (id: string | null) => void
  onDropAt: (targetId: string | null, container: Container) => void
}

export function GroupBlock({
  group,
  quests,
  actions,
  draggedId,
  overId,
  onDragStart,
  onDragEnd,
  onHover,
  onDropAt
}: GroupBlockProps) {
  const [nameDraft, setNameDraft] = useState(group.name)
  const container: Container = { type: 'group', groupId: group.id }

  const commitName = () => {
    const value = nameDraft.trim()
    if (value && value !== group.name) actions.renameGroup(group.id, value)
    else setNameDraft(group.name)
  }

  return (
    <section className={`group-block ${group.collapsed ? 'collapsed' : ''}`}>
      <header
        className="group-head"
        onDragOver={(event) => {
          if (!draggedId) return
          event.preventDefault()
          onHover(null)
        }}
        onDrop={(event) => {
          event.preventDefault()
          onDropAt(null, container)
        }}
      >
        <button
          type="button"
          className="group-collapse"
          onClick={() => actions.toggleGroup(group.id)}
          title={group.collapsed ? '展开' : '收起'}
        >
          {group.collapsed ? '▸' : '▾'}
        </button>

        <span className="group-mark" aria-hidden="true">
          ⛓
        </span>

        <input
          className="group-name"
          value={nameDraft}
          onChange={(event) => setNameDraft(event.target.value)}
          onBlur={commitName}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.currentTarget.blur()
            }
            if (event.key === 'Escape') {
              setNameDraft(group.name)
              event.currentTarget.blur()
            }
          }}
        />

        <span className="group-count">{quests.length} 项</span>

        <button
          type="button"
          className="group-ungroup"
          title="解散任务组（任务本身保留）"
          onClick={() => actions.ungroup(group.id)}
        >
          解绑
        </button>
      </header>

      {!group.collapsed && (
        <div className="group-body">
          {quests.map((quest) => (
            <QuestCard
              key={quest.id}
              quest={quest}
              container={container}
              actions={actions}
              draggedId={draggedId}
              overId={overId}
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
              onHover={onHover}
              onDropAt={onDropAt}
            />
          ))}

          <div
            className="drop-tail"
            onDragOver={(event) => {
              if (!draggedId) return
              event.preventDefault()
              onHover(null)
            }}
            onDrop={(event) => {
              event.preventDefault()
              onDropAt(null, container)
            }}
          >
            {quests.length === 0 ? '把任务拖到这里即可绑定' : '拖到此处追加到组末'}
          </div>
        </div>
      )}
    </section>
  )
}
