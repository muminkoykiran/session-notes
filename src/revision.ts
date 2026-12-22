import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

// Store reads do not subscribe a drawing; this counter does.
const revision = atom({ plugin: 'session-notes', key: 'revision' } as const, 0)

/** Call while drawing to be drawn again after the next `redraw`. */
export async function subscribe($: EngineInterface) {
  await read($, revision)
}

export async function redraw($: EngineInterface) {
  await update($, revision, n => n + 1)
}
