import { useState, type FormEvent } from 'react'
import type { Container, LinkType, Quest } from '../types'
import type { QuestActions } from '../lib/actions'

interface QuestCardProps {
  quest: Quest
  container: Container
  actions: QuestActions
  draggedId: string | null
  overId: string | null
  onDragStart: (id: string) => void
  onDragEnd: () => void
  onHover: (id: string | null) => void
  onDropAt: (targetId: string | null, container: Container) => void
}

const STATUS_LABEL: Record<Quest['status'], string> = {
  todo: '待接取',
  doing: '进行中',
  done: '已完成'
}

const LINK_GLYPH: Record<LinkType, string> = {
  url: '🔗',
  file: '📁',
  contact: '👤'
}

export function QuestCard({
  quest,
  container,
  actions,
  draggedId,
  overId,
  onDragStart,
  onDragEnd,
  onHover,
  onDropAt
}: QuestCardProps) {
  const [expanded, setExpanded] = useState(false)
  const [editing, setEditing] = useState(false)
  const [titleDraft, setTitleDraft] = useState(quest.title)
  const [detailDraft, setDetailDraft] = useState(quest.detail)
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkLabel, setLinkLabel] = useState('')
  const [linkTarget, setLinkTarget] = useState('')
  const [linkType, setLinkType] = useState<LinkType>('url')
  const [confirming, setConfirming] = useState(false)

  const selected = actions.selection.includes(quest.id)
  const isOver = overId === quest.id && draggedId !== quest.id
  const isDragging = draggedId === quest.id

  const commitTitle = () => {
    const value = titleDraft.trim()
    if (value && value !== quest.title) actions.update(quest.id, { title: value })
    else setTitleDraft(quest.title)
    setEditing(false)
  }

  const commitDetail = () => {
    if (detailDraft !== quest.detail) actions.update(quest.id, { detail: detailDraft })
  }

  const submitLink = (event: FormEvent) => {
    event.preventDefault()
    const target = linkTarget.trim()
    if (!target) return
    actions.addLink(quest.id, {
      type: linkType,
      label: linkLabel.trim() || target,
      target
    })
    setLinkLabel('')
    setLinkTarget('')
    setLinkOpen(false)
  }

  const classes = [
    'quest-card',
    quest.kind,
    quest.status === 'done' ? 'is-done' : '',
    quest.status === 'doing' ? 'is-doing' : '',
    selected ? 'is-selected' : '',
    isOver ? 'is-over' : '',
    isDragging ? 'is-dragging' : ''
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <article
      className={classes}
      onDragOver={(event) => {
        if (!draggedId) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
        onHover(quest.id)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onHover(null)
      }}
      onDrop={(event) => {
        event.preventDefault()
        onDropAt(quest.id, container)
      }}
    >
      <span
        className="qc-handle"
        draggable
        title="拖动以排序 / 移动到其它任务组"
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = 'move'
          event.dataTransfer.setData('text/plain', quest.id)
          onDragStart(quest.id)
        }}
        onDragEnd={onDragEnd}
      >
        ⠿
      </span>

      <button
        type="button"
        className={`qc-check ${quest.status === 'done' ? 'on' : ''}`}
        title={quest.status === 'done' ? '标记为未完成' : '标记完成'}
        onClick={() => actions.setStatus(quest.id, quest.status === 'done' ? 'todo' : 'done')}
      >
        {quest.status === 'done' ? '✔' : ''}
      </button>

      {actions.selectionMode && (
        <input
          type="checkbox"
          className="qc-select"
          checked={selected}
          onChange={() => actions.toggleSelect(quest.id)}
          title="选中以绑定"
        />
      )}

      <div className="qc-main">
        {editing ? (
          <input
            className="qc-title-input"
            autoFocus
            value={titleDraft}
            onChange={(event) => setTitleDraft(event.target.value)}
            onBlur={commitTitle}
            onKeyDown={(event) => {
              if (event.key === 'Enter') commitTitle()
              if (event.key === 'Escape') {
                setTitleDraft(quest.title)
                setEditing(false)
              }
            }}
          />
        ) : (
          <h3
            className="qc-title"
            title="双击重命名"
            onDoubleClick={() => {
              setTitleDraft(quest.title)
              setEditing(true)
            }}
          >
            {quest.title}
          </h3>
        )}

        <div className="qc-meta">
          <span className={`badge ${quest.kind}`}>{quest.kind === 'main' ? '主线' : '支线'}</span>
          <span className={`badge status ${quest.status}`}>{STATUS_LABEL[quest.status]}</span>
          {quest.groupId && <span className="badge bound">已绑定</span>}
          {quest.links.length > 0 && <span className="badge links">{quest.links.length} 链接</span>}
        </div>
      </div>

      <div className="qc-tools">
        <button type="button" onClick={() => setExpanded((value) => !value)}>
          {expanded ? '收起' : '展开'}
        </button>
        {confirming ? (
          <>
            <button
              type="button"
              className="danger solid"
              onClick={() => actions.remove(quest.id)}
            >
              确认删除
            </button>
            <button type="button" onClick={() => setConfirming(false)}>
              取消
            </button>
          </>
        ) : (
          <button type="button" className="danger" onClick={() => setConfirming(true)}>
            删除
          </button>
        )}
      </div>

      {expanded && (
        <div className="qc-detail">
          <textarea
            className="qc-note"
            value={detailDraft}
            placeholder="任务备注 / 验收标准 / 子步骤…"
            onChange={(event) => setDetailDraft(event.target.value)}
            onBlur={commitDetail}
          />

          <div className="qc-links">
            {quest.links.map((link) => (
              <span className="link-chip" key={link.id}>
                <button
                  type="button"
                  title={link.target}
                  onClick={() => actions.openLink(link.target)}
                >
                  <span aria-hidden="true">{LINK_GLYPH[link.type]}</span> {link.label}
                </button>
                <button
                  type="button"
                  className="x"
                  title="移除链接"
                  onClick={() => actions.removeLink(quest.id, link.id)}
                >
                  ✕
                </button>
              </span>
            ))}
            <button type="button" className="link-add" onClick={() => setLinkOpen((v) => !v)}>
              + 链接
            </button>
          </div>

          {linkOpen && (
            <form className="link-form" onSubmit={submitLink}>
              <select
                value={linkType}
                onChange={(event) => setLinkType(event.target.value as LinkType)}
              >
                <option value="url">网页</option>
                <option value="file">文件 / 目录</option>
                <option value="contact">联系人</option>
              </select>
              <input
                value={linkLabel}
                placeholder="显示名（可选）"
                onChange={(event) => setLinkLabel(event.target.value)}
              />
              <input
                value={linkTarget}
                placeholder={'https://… 或 D:\\路径\\文件'}
                onChange={(event) => setLinkTarget(event.target.value)}
              />
              <button type="submit">添加</button>
            </form>
          )}

          <div className="qc-actions">
            <span className="label">类型</span>
            <button
              type="button"
              className={quest.kind === 'main' ? 'active' : ''}
              onClick={() => actions.update(quest.id, { kind: 'main' })}
            >
              主线
            </button>
            <button
              type="button"
              className={quest.kind === 'side' ? 'active' : ''}
              onClick={() => actions.update(quest.id, { kind: 'side' })}
            >
              支线
            </button>

            <span className="label">状态</span>
            {(['todo', 'doing', 'done'] as const).map((status) => (
              <button
                type="button"
                key={status}
                className={quest.status === status ? 'active' : ''}
                onClick={() => actions.setStatus(quest.id, status)}
              >
                {STATUS_LABEL[status]}
              </button>
            ))}
          </div>
        </div>
      )}
    </article>
  )
}
