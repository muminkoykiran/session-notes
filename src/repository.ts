import type { EngineInterface } from 'claude-code'

import type { SessionNotes, StoredSession } from '../types'
import {
  asRecord,
  latestCreatedAt,
  nextId,
  parseNote,
  parseSessionNotes,
  SCHEMA_VERSION,
} from './model'
import type { NoteContent } from './model'
import { redraw } from './revision'

const NOTES_PREFIX = 'notes:'
const BACKUP_PREFIX = 'backup:'
const MAX_ATTEMPTS = 5

type Mutation = (entries: unknown[], now: number) => unknown[]

const keyFor = (sessionId: string) => `${NOTES_PREFIX}${sessionId}`

export async function readSession(
  $: EngineInterface,
): Promise<SessionNotes | undefined> {
  return parseSessionNotes(await $.store.get(keyFor(await $.session.id())))
}

/** Notes of every other session, the most recently written first. */
export async function readOtherSessions(
  $: EngineInterface,
): Promise<StoredSession[]> {
  const current = keyFor(await $.session.id())
  const keys = (await $.store.keys()).filter(
    key => key.startsWith(NOTES_PREFIX) && key !== current,
  )
  const sessions: StoredSession[] = []

  for (const key of keys) {
    const session = parseSessionNotes(await $.store.get(key))

    if (session !== undefined) {
      sessions.push({ ...session, sessionId: key.slice(NOTES_PREFIX.length) })
    }
  }

  return sessions.sort((a, b) => latestCreatedAt(b) - latestCreatedAt(a))
}

async function backupKeys($: EngineInterface) {
  return (await $.store.keys()).filter(key => key.startsWith(BACKUP_PREFIX))
}

export async function countBackups($: EngineInterface) {
  return (await backupKeys($)).length
}

export async function clearBackups($: EngineInterface) {
  for (const key of await backupKeys($)) {
    await $.store.delete(key)
  }

  await redraw($)
}

/**
 * Applies a change to one session's record with compare-and-set, so a write made
 * in between (another window on the same session) is never lost. `title` wins
 * over the stored label, `fallback` is used when there is neither. Resolves
 * `false` when the store refused or the retries ran out.
 */
async function mutate(
  $: EngineInterface,
  sessionId: string,
  title: string,
  fallback: string,
  change: Mutation,
): Promise<boolean> {
  const key = keyFor(sessionId)

  try {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      const { value, version } = await $.store.get(key, { isVersioned: true })
      const record = asRecord(value)
      const now = await $.clock.now()
      const notes = change(record?.notes ?? [], now)

      // Nothing stored and nothing to store: already as asked.
      if (value === undefined && notes.length === 0) {
        await redraw($)

        return true
      }

      // An unreadable value is set aside before anything replaces it.
      if (value !== undefined && record === undefined) {
        await $.store.set(`${BACKUP_PREFIX}${key}:${now}`, value)
      }

      const label =
        title || (typeof record?.label === 'string' && record.label) || fallback
      const isWritten =
        notes.length === 0
          ? (await $.store.delete(key, { ifVersion: version })).isDeleted
          : (
              await $.store.set(
                key,
                { ...record, schema: SCHEMA_VERSION, label, notes },
                { ifVersion: version },
              )
            ).isSet

      if (isWritten) {
        await redraw($)

        return true
      }
    }
  } catch (error) {
    // The store rejects when its lock or its size limit cannot be met.
    await $.ui.log(`session-notes: write failed: ${String(error)}`)
  }

  return false
}

export async function addNote(
  $: EngineInterface,
  sessionTitle: string,
  content: NoteContent,
) {
  const folder = (await $.session.cwd()).split(/[\\/]/).pop() ?? ''

  return mutate($, await $.session.id(), sessionTitle, folder, (entries, now) => [
    ...entries,
    { id: nextId(now, entries), ...content, createdAt: now },
  ])
}

/** What a deletion took out, enough to put it back. */
export type Removed = { sessionId: string; label: string; entry: unknown }

export async function deleteNote(
  $: EngineInterface,
  sessionId: string,
  sessionTitle: string,
  id: string,
): Promise<{ isDeleted: boolean; removed?: Removed }> {
  const stored = parseSessionNotes(await $.store.get(keyFor(sessionId)))
  let entry: unknown
  const isDeleted = await mutate(
    $,
    sessionId,
    sessionTitle,
    '',
    entries => {
      entry = entries.find(one => parseNote(one)?.id === id)

      return entries.filter(one => parseNote(one)?.id !== id)
    },
  )

  return isDeleted && entry !== undefined
    ? {
        isDeleted,
        removed: { sessionId, label: sessionTitle || (stored?.label ?? ''), entry },
      }
    : { isDeleted }
}

export function restoreNote($: EngineInterface, removed: Removed) {
  const id = parseNote(removed.entry)?.id

  return mutate($, removed.sessionId, '', removed.label, entries =>
    entries.some(one => parseNote(one)?.id === id)
      ? entries
      : [...entries, removed.entry],
  )
}
