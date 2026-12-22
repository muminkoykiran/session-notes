import type { EngineInterface, Register } from 'claude-code'

import {
  isLanguageCode,
  LANGUAGE_CODES,
  LANGUAGES,
  loadMessages,
  saveLanguage,
} from '../src/i18n'
import type { Messages } from '../src/i18n'
import { MAX_BODY_LENGTH, splitCommandInput, toContent } from '../src/model'
import {
  addNote,
  clearBackups,
  countBackups,
  deleteNote,
  readOtherSessions,
  readSession,
  restoreNote,
} from '../src/repository'
import { redraw, subscribe } from '../src/revision'
import { drawBand } from '../src/ui/band'
import { createForm } from '../src/ui/form'
import { drawPane } from '../src/ui/pane'

const PANE_ID = 'session-notes'

// Both reset on reload: the stored record keeps the last known session title.
let sessionTitle = ''
const form = createForm()

// Registering a name again replaces it, which is how a language change lands.
const registerCommands = async ($: EngineInterface, messages: Messages) => {
  await $.command.register({
    name: 'note',
    description: messages.noteCommandDescription,
    argumentHint: messages.noteCommandHint,
  })
  await $.command.register({
    name: 'notes',
    description: messages.notesCommandDescription,
    argumentHint: messages.notesCommandHint(LANGUAGE_CODES),
  })
}

const openPane = async ($: EngineInterface) =>
  $.ui.open({ id: PANE_ID, title: (await loadMessages($)).paneTitle })

const changeLanguage = async ($: EngineInterface, code: string) => {
  const current = await loadMessages($)

  if (code === '') {
    return current.languageCurrent(current.languageName, LANGUAGE_CODES)
  }

  if (!isLanguageCode(code)) {
    return current.languageUnknown(code, LANGUAGE_CODES)
  }

  const messages = LANGUAGES[code]
  await saveLanguage($, code)
  await registerCommands($, messages)
  await redraw($)

  return messages.languageChanged(messages.languageName)
}

export const register: Register = on => {
  on('classic.SessionStart', ($, e, next) => {
    sessionTitle = e.session_title ?? ''

    return next(e)
  })

  on('classic.UserPromptSubmit', ($, e, next) => {
    sessionTitle = e.session_title ?? sessionTitle

    return next(e)
  })

  on('session.start', async ($, e, next) => {
    await registerCommands($, await loadMessages($))

    return next(e)
  })

  on('command.run', { command: 'note' }, async ($, e) => {
    const messages = await loadMessages($)
    const result = toContent(...splitCommandInput(e.args))

    if (result.status === 'empty') {
      return { text: messages.noteUsage }
    }

    if (result.status === 'tooLong') {
      return { text: messages.noteTooLong(MAX_BODY_LENGTH) }
    }

    const isSaved = await addNote($, sessionTitle, result.content)

    return { text: isSaved ? messages.noteAdded : messages.saveFailed }
  })

  on('command.run', { command: 'notes' }, async ($, e) => {
    const [action = '', code = '', ...rest] = e.args.trim().toLowerCase().split(/\s+/)

    if (action === 'lang' && rest.length === 0) {
      return { text: await changeLanguage($, code) }
    }

    const messages = await loadMessages($)

    if (action !== '') {
      return { text: messages.notesUsage }
    }

    const opened = await openPane($)

    return {
      text: opened?.isPlaced === false ? messages.paneUnavailable : messages.paneOpened,
    }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    await subscribe($)
    const session = await readSession($)

    if (session === undefined || e.props.hasSurvey) {
      return next(e)
    }

    return drawBand($, e, await loadMessages($), session.notes.length, async () => {
      await openPane($)
    })
  })

  on('ui.render', { component: 'Pane', requestId: PANE_ID }, async ($, e) => {
    await subscribe($)

    return drawPane($, e, {
      requestId: PANE_ID,
      messages: await loadMessages($),
      form,
      sessionId: await $.session.id(),
      sessionTitle,
      notes: (await readSession($))?.notes ?? [],
      others: await readOtherSessions($),
      backupCount: await countBackups($),
      onDelete: async (sessionId, id) => {
        const isOwn = sessionId === (await $.session.id())
        const result = await deleteNote($, sessionId, isOwn ? sessionTitle : '', id)
        form.error = result.isDeleted ? undefined : 'saveFailed'
        form.deleted = result.removed ?? form.deleted
        await redraw($)
      },
      onUndo: async () => {
        const removed = form.deleted

        if (removed === undefined) {
          return
        }

        const isRestored = await restoreNote($, removed)
        form.error = isRestored ? undefined : 'saveFailed'
        form.deleted = isRestored ? undefined : removed
        await redraw($)
      },
      onClearBackups: async () => {
        if (!form.isConfirmingClear) {
          form.isConfirmingClear = true
          await redraw($)

          return
        }

        form.isConfirmingClear = false
        await clearBackups($)
      },
    })
  })
}
