import type { Messages } from './types'

export const en: Messages = {
  languageName: 'English',
  months: [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ],
  dateTime: ({ day, month, year, time }) => `${month} ${day}, ${year}, ${time}`,

  noteCommandDescription: 'Add a note to this session',
  noteCommandHint: '<title>, more lines for details',
  notesCommandDescription: 'Show session notes, or change the notes language',
  notesCommandHint: codes => `[lang ${codes}]`,

  noteUsage: 'Usage: /note <title>, with details on the following lines',
  noteAdded: 'Note added.',
  noteTooLong: limit => `Note not saved: the text is over ${limit} characters.`,
  saveFailed: 'The note store could not be written. Please try again.',
  notesUsage: 'Usage: /notes, or /notes lang <code>',
  paneOpened: 'Notes pane opened.',
  paneUnavailable: 'The notes pane cannot be shown here.',
  languageCurrent: (name, codes) =>
    `Notes language: ${name}. Change it with /notes lang <${codes}>.`,
  languageChanged: name => `Notes language set to ${name}.`,
  languageUnknown: (code, codes) =>
    `Unknown language "${code}". Available: ${codes}.`,

  paneTitle: 'Notes',
  showAll: count => `Show all (${count})`,
  titlePlaceholder: 'Title',
  bodyPlaceholder: 'Note text',
  save: 'Save',
  delete: 'Delete',
  thisSession: count => (count === 0 ? 'This session' : `This session (${count})`),
  otherSessions: count => `Other sessions (${count})`,
  emptyTitle: 'No notes yet.',
  emptyHint: 'Add one above or type /note.',
  next: 'Next',
  titleHint: 'Add the text below, or press Save there to keep the title only.',
  showMore: 'Show more',
  showLess: 'Show less',
  noteDeleted: 'Note deleted.',
  undo: 'Undo',
  newer: 'Newer',
  older: 'Older',
  deleteBackups: count => `Delete backups (${count})`,
  confirmDeleteBackups: 'Press again to delete for good',
}
