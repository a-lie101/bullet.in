export type ColumnId = 'todo' | 'in_progress' | 'blocked' | 'done'

export const COLUMNS: ReadonlyArray<{ id: ColumnId; title: string }> = [
  { id: 'todo', title: 'To do' },
  { id: 'in_progress', title: 'In progress' },
  { id: 'blocked', title: 'Blocked' },
  { id: 'done', title: 'Done' },
]

export function isColumnId(value: unknown): value is ColumnId {
  return COLUMNS.some((column) => column.id === value)
}

export interface Card {
  id: string
  title: string
  description: string
  column: ColumnId
  position: number
  source: 'manual' | 'github' | 'ai'
  externalUrl: string | null
  // For GitHub cards: the issue, and its state at the last sync.
  github: { repo: string; number: number; state: 'open' | 'closed' } | null
  // The user's notes on an imported card (manual cards use the description).
  notes: string
  labels: string[]
  dueDate: string | null // YYYY-MM-DD
  completedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface CardChanges {
  title?: string
  description?: string
  dueDate?: string | null
  labels?: string[]
  notes?: string
}

export interface GithubStatus {
  connected: boolean
  login: string | null
  connectedAt: string | null
  lastSyncAt: string | null
  lastSyncError: string | null
  // GitHub rejected the saved token: scheduled syncs wait for a new one.
  needsToken: boolean
  syncIntervalMinutes: number
}

export interface SyncSummary {
  added: number
  updated: number
  closed: number
  reopened: number
  removed: number
  complete: boolean
}

export interface User {
  id: string
  email: string
  name: string | null
  settings: { aiModel: string }
}
