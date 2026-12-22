import type { EngineInterface } from 'claude-code'

import { MAX_BODY_LENGTH, toContent } from '../model'
import type { Messages } from '../i18n'
import { addNote } from '../repository'
import type { Removed } from '../repository'
import { redraw } from '../revision'

/** The note being typed in the pane. Lives only as long as the module. */
export type Form = {
  title: string
  body: string
  /** Part of the field keys: a new generation draws the fields afresh. */
  generation: number
  /** Why the last action failed, as a message key so it follows the language. */
  error: 'noteTooLong' | 'saveFailed' | undefined
  /** A write is under way: further submits are ignored. */
  isSaving: boolean
  /** Enter was pressed on the title: say where the note is saved from. */
  isHintShown: boolean
  /** The last deletion, offered for undo. */
  deleted: Removed | undefined
  /** The one note drawn in full, as `sessionId/noteId`. */
  expanded: string | undefined
  /** The other session whose notes are open; all are closed at first. */
  openSession: string | undefined
  notesPage: number
  sessionsPage: number
  openPage: number
  isConfirmingClear: boolean
}

export const createForm = (): Form => ({
  title: '',
  body: '',
  generation: 0,
  error: undefined,
  isSaving: false,
  isHintShown: false,
  deleted: undefined,
  expanded: undefined,
  openSession: undefined,
  notesPage: 0,
  sessionsPage: 0,
  openPage: 0,
  isConfirmingClear: false,
})

export const errorText = (messages: Messages, form: Form): string | undefined => {
  if (form.error === 'noteTooLong') {
    return messages.noteTooLong(MAX_BODY_LENGTH)
  }

  return form.error === 'saveFailed' ? messages.saveFailed : undefined
}

export async function submitForm(
  $: EngineInterface,
  form: Form,
  sessionTitle: string,
) {
  if (form.isSaving) {
    return
  }

  const { title, body } = form
  const result = toContent(title, body)

  form.isSaving = true
  form.title = ''
  form.body = ''
  form.generation += 1
  form.error = undefined
  form.isHintShown = false

  try {
    // Empty the fields now, not when the write is done.
    await redraw($)

    if (result.status === 'ok') {
      if (await addNote($, sessionTitle, result.content)) {
        form.notesPage = 0

        return
      }

      form.error = 'saveFailed'
    } else if (result.status === 'tooLong') {
      form.error = 'noteTooLong'
    }

    // Give the text back after a failure, unless something new was typed.
    if (form.error !== undefined && form.title === '' && form.body === '') {
      form.title = title
      form.body = body
      form.generation += 1
    }

    await redraw($)
  } finally {
    form.isSaving = false
  }
}

/** Enter on the title: saves only once there is text, else moves on to it. */
export async function submitTitle(
  $: EngineInterface,
  form: Form,
  sessionTitle: string,
  requestId: string,
) {
  if (form.body.trim() !== '') {
    await submitForm($, form, sessionTitle)

    return
  }

  form.isHintShown = form.title.trim() !== ''
  await redraw($)

  try {
    await $.ui.focus({ requestId, key: `body-${form.generation}` })
  } catch {
    // Not every surface can move the focus; the hint says what to do.
  }
}
