/** Twelve abbreviated month names, January first. */
export type MonthNames = readonly [
  string, string, string, string, string, string,
  string, string, string, string, string, string,
]

export type DateParts = {
  day: number
  month: string
  year: number
  /** 24-hour `HH:MM`. */
  time: string
}

/**
 * Every user-visible string. A language file must satisfy this type, so a
 * missing or misspelled key is a type error.
 */
export type Messages = {
  /** The language's own name. */
  languageName: string
  months: MonthNames
  dateTime: (parts: DateParts) => string

  noteCommandDescription: string
  noteCommandHint: string
  notesCommandDescription: string
  notesCommandHint: (codes: string) => string

  noteUsage: string
  noteAdded: string
  noteTooLong: (limit: number) => string
  saveFailed: string
  notesUsage: string
  paneOpened: string
  paneUnavailable: string
  languageCurrent: (name: string, codes: string) => string
  languageChanged: (name: string) => string
  languageUnknown: (code: string, codes: string) => string

  paneTitle: string
  showAll: (count: number) => string
  titlePlaceholder: string
  bodyPlaceholder: string
  save: string
  delete: string
  thisSession: (count: number) => string
  otherSessions: (count: number) => string
  emptyTitle: string
  emptyHint: string
  next: string
  titleHint: string
  showMore: string
  showLess: string
  noteDeleted: string
  undo: string
  newer: string
  older: string
  deleteBackups: (count: number) => string
  confirmDeleteBackups: string
}
