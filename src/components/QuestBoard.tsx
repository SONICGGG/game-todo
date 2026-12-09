import { useState } from 'react'
import type { Container, Quest, QuestData } from '../types'
import type { FilterId, QuestActions } from '../lib/actions'
import { questsInContainer } from '../lib/state'
import { QuestCard } from './QuestCard'
import { GroupBlock } from './GroupBlock'

interface QuestBoardProps {
  data: QuestData
  actions: QuestActions
  filter: FilterId
}

const MAIN: Container = { type: 'kind', kind: 'main' }
const SIDE: Container = { type: 'kind', kind: 'side' }

export function QuestBoard({ data, actions, filter }: QuestBoardProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)

  const handleDropAt = (targetId: string | null, container: Container) => {
    if (!draggedId) return
    if (draggedId !== targetId) actions.move(draggedId, targetId, container)
    setDraggedId(null)
    setOverId(null)
  }

  const dragProps = {
    draggedId,
    overId,
    onDragStart: (id: string) => setDraggedId(id),
    onDragEnd: () => {
      setDraggedId(null)
      setOverId(null)
    },
    onHover: (id: string | null) => setOverId(id),
    onDropAt: handleDropAt
  }

  const mainQuests = questsInContainer(data.quests, MAIN)
  const sideQuests = questsInContainer(data.quests, SIDE)
  const groups = data.groups.map((group) => ({
    group,
    quests: questsInContainer(data.quests, { type: 'group', groupId: group.id })
  }))
  const doneQuests = data.quests.filter((quest) => quest.status === 'done')

  const showMain = filter === 'all' || filter === 'main' || filter === 'active'
  const showSide = filter === 'all' || filter === 'side' || filter === 'active'
  const showGroups = filter !== 'done'
  const showDone = (filter === 'all' || filter === 'active' || filter === 'done') && data.settings.showCompleted

  const renderSection = (
    container: Container,
    title: string,
    quests: Quest[],
    tone: 'main' | 'side',
    emptyHint: string
  ) => (
    <section className={`board-section tone-${tone}`} key={title}>
      <header className="section-head">
        <h2>{title}</h2>
        <span className="section-count">{quests.filter((q) => q.status !== 'done').length}</span>
        <span className="section-line" aria-hidden="true" />
      </header>

      <div className="section-body">
        {quests.map((quest) => (
          <QuestCard key={quest.id} quest={quest} container={container} actions={actions} {...dragProps} />
        ))}

        <div
          className="drop-tail"
          onDragOver={(event) => {
            if (!draggedId) return
            event.preventDefault()
            setOverId(null)
          }}
          onDrop={(event) => {
            event.preventDefault()
            handleDropAt(null, container)
          }}
        >
          {quests.length === 0 ? emptyHint : '拖到此处排到末尾'}
        </div>
      </div>
    </section>
  )

  return (
    <div className="board">
      {showMain && renderSection(MAIN, '主线任务', mainQuests, 'main', '还没有主线任务，在上方输入框接取一条。')}

      {showGroups && groups.length > 0 && (
        <section className="board-section tone-group">
          <header className="section-head">
            <h2>任务绑定</h2>
            <span className="section-count">{groups.length}</span>
            <span className="section-line" aria-hidden="true" />
          </header>
          <div className="section-body">
            {groups.map(({ group, quests }) => (
              <GroupBlock key={group.id} group={group} quests={quests} actions={actions} {...dragProps} />
            ))}
          </div>
        </section>
      )}

      {showSide && renderSection(SIDE, '支线任务', sideQuests, 'side', '还没有支线任务，琐事都丢这里。')}

      {showDone && doneQuests.length > 0 && (
        <section className="board-section tone-done">
          <header className="section-head">
            <h2>已完成</h2>
            <span className="section-count">{doneQuests.length}</span>
            <span className="section-line" aria-hidden="true" />
          </header>
          <div className="section-body">
            {doneQuests.map((quest) => (
              <QuestCard
                key={quest.id}
                quest={quest}
                container={quest.groupId ? { type: 'group', groupId: quest.groupId } : { type: 'kind', kind: quest.kind }}
                actions={actions}
                {...dragProps}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
