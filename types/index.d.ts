/** A single note attached to a Claude Code session. */
export type Note = {
  /** Unique within its session. */
  id: string
  /** Single line. */
  title: string
  /** Free text, may span several lines; empty when the note is a title only. */
  body: string
  /** Milliseconds since the epoch; 0 when unknown. */
  createdAt: number
}

/** The notes of one session, as read from the store. */
export type SessionNotes = {
  /** Human readable session name shown in the list of other sessions. */
  label: string
  notes: Note[]
}

/** A session record together with the session it belongs to. */
export type StoredSession = SessionNotes & { sessionId: string }

declare module 'claude-code' {
  interface PluginState {
    'session-notes': {
      /** Bumped after every store write so that drawings refresh. */
      revision: number
    }
  }
}
