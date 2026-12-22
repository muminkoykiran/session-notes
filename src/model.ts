import type { Note, SessionNotes } from '../types'

/** Version of the stored record layout. */
export const SCHEMA_VERSION = 1
export const MAX_TITLE_LENGTH = 120
export const MAX_BODY_LENGTH = 10_000

/** The user's text after normalization, ready to be stored. */
export type NoteContent = Pick<Note, 'title' | 'body'>

export type ContentResult =
  | { status: 'ok'; content: NoteContent }
  | { status: 'empty' }
  | { status: 'tooLong' }

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

// Terminal escape sequences, then any other control character but tab and
// newline: the engine refuses to draw a text that holds one.
const ESCAPES = /\u001b(?:\[[0-?]*[ -\/]*[@-~]|\][^\u0007\u001b]*(?:\u0007|\u001b\\))/g
const CONTROLS = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g

export const clean = (value: string): string =>
  value.replace(/\r\n?/g, '\n').replace(ESCAPES, '').replace(CONTROLS, '')

const text = (value: unknown): string =>
  typeof value === 'string' ? clean(value) : ''

/**
 * Normalizes raw input. The title is collapsed to one line; a note without a
 * title borrows the first line of its body. An overlong title is shortened and
 * its full text is kept at the top of the body, so nothing typed is lost.
 */
export const toContent = (rawTitle: string, rawBody: string): ContentResult => {
  let title = clean(rawTitle).replace(/\s+/g, ' ').trim()
  let body = clean(rawBody)
    .replace(/^\s*\n/, '')
    .trimEnd()

  if (title === '') {
    const [first = '', ...rest] = body.trimStart().split('\n')
    title = first.trim()
    body = rest.join('\n').replace(/^\s*\n/, '')
  }

  if (title === '') {
    return { status: 'empty' }
  }

  // Array.from keeps surrogate pairs (emoji and the like) in one piece.
  const characters = Array.from(title)

  if (characters.length > MAX_TITLE_LENGTH) {
    body = body === '' ? title : `${title}\n\n${body}`
    title = `${characters.slice(0, MAX_TITLE_LENGTH - 1).join('')}…`
  }

  return body.length > MAX_BODY_LENGTH
    ? { status: 'tooLong' }
    : { status: 'ok', content: { title, body } }
}

/** Splits the argument of `/note`: first line is the title, the rest the body. */
export const splitCommandInput = (input: string): [string, string] => {
  const [title = '', ...body] = input.trim().split('\n')

  return [title, body.join('\n')]
}

/** Reads one stored entry; `undefined` when it is not a usable note. */
export const parseNote = (entry: unknown): Note | undefined => {
  if (!isObject(entry) || typeof entry.id !== 'string') {
    return undefined
  }

  const title = text(entry.title)
  const body = text(entry.body)

  if (title === '' && body === '') {
    return undefined
  }

  const createdAt = entry.createdAt

  return {
    id: entry.id,
    title,
    body,
    createdAt:
      typeof createdAt === 'number' && Number.isFinite(createdAt) && createdAt > 0
        ? createdAt
        : 0,
  }
}

/**
 * The stored record with its entries left untouched, or `undefined` when the
 * value is not a layout this version may safely rewrite.
 */
export const asRecord = (
  value: unknown,
): (Record<string, unknown> & { notes: unknown[] }) | undefined => {
  if (!isObject(value) || !Array.isArray(value.notes)) {
    return undefined
  }

  if (typeof value.schema === 'number' && value.schema > SCHEMA_VERSION) {
    return undefined
  }

  return { ...value, notes: value.notes }
}

/** Reads a stored value for display, skipping anything unusable. */
export const parseSessionNotes = (value: unknown): SessionNotes | undefined => {
  const record = asRecord(value)

  if (record === undefined) {
    return undefined
  }

  const notes = new Map<string, Note>()

  for (const entry of record.notes) {
    const note = parseNote(entry)

    if (note !== undefined && !notes.has(note.id)) {
      notes.set(note.id, note)
    }
  }

  return notes.size === 0
    ? undefined
    : { label: text(record.label), notes: [...notes.values()] }
}

export const latestCreatedAt = ({ notes }: SessionNotes): number =>
  notes.reduce((latest, note) => Math.max(latest, note.createdAt), 0)

/** An id based on the creation time that no existing entry already uses. */
export const nextId = (createdAt: number, entries: readonly unknown[]): string => {
  const taken = new Set(entries.map(entry => parseNote(entry)?.id))
  let suffix = 0

  while (taken.has(`${createdAt}-${suffix}`)) {
    suffix += 1
  }

  return `${createdAt}-${suffix}`
}
