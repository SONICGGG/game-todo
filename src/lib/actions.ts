import type { Container, Quest, QuestKind, QuestLink, Settings } from '../types'

export type FilterId = 'all' | 'main' | 'side' | 'active' | 'done'

export interface QuestActions {
  add(title: string, kind: QuestKind): void
  update(id: string, patch: Partial<Quest>): void
  remove(id: string): void
  setStatus(id: string, status: Quest['status']): void
  addLink(id: string, link: Omit<QuestLink, 'id'>): void
  removeLink(id: string, linkId: string): void
  openLink(target: string): void
  move(draggedId: string, targetId: string | null, container: Container): void
  createGroup(ids: string[]): void
  renameGroup(id: string, name: string): void
  ungroup(id: string): void
  toggleGroup(id: string): void
  setSettings(patch: Partial<Settings>): void
  selection: string[]
  selectionMode: boolean
  toggleSelect(id: string): void
  toggleSelectionMode(): void
  clearSelection(): void
}
