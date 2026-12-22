import type { EngineInterface, RenderInput } from 'claude-code'

import type { Note, StoredSession } from '../../types'
import { formatDateTime } from '../i18n'
import type { Messages } from '../i18n'
import { MAX_BODY_LENGTH } from '../model'
import { redraw } from '../revision'
import { errorText, submitForm, submitTitle } from './form'
import type { Form } from './form'

// The engine draws 100,000 characters per tree at most: a page of previews and
// one expanded note stay well under it.
const PAGE_SIZE = 20
const PREVIEW_LINES = 6
const PREVIEW_LENGTH = 500

export type PaneModel = {
  requestId: string
  messages: Messages
  form: Form
  sessionId: string
  sessionTitle: string
  notes: Note[]
  others: StoredSession[]
  backupCount: number
  onDelete: (sessionId: string, id: string) => Promise<void>
  onUndo: () => Promise<void>
  onClearBackups: () => Promise<void>
}

const shorten = (value: string, length: number) =>
  value.length > length ? `${value.slice(0, length)}…` : value

const preview = (body: string) => {
  const lines = body.split('\n')
  const head = lines.slice(0, PREVIEW_LINES).join('\n')

  return lines.length > PREVIEW_LINES || head.length > PREVIEW_LENGTH
    ? `${head.slice(0, PREVIEW_LENGTH)}…`
    : body
}

const newestFirst = (notes: Note[]) =>
  [...notes].reverse().sort((a, b) => b.createdAt - a.createdAt)

/** The requested page, pulled back into range when the list has shrunk. */
const pageOf = <T,>(items: T[], page: number) => {
  const last = Math.max(0, Math.ceil(items.length / PAGE_SIZE) - 1)
  const current = Math.min(page, last)
  const start = current * PAGE_SIZE

  return { items: items.slice(start, start + PAGE_SIZE), current, last }
}

export function drawPane(
  $: EngineInterface,
  e: RenderInput<'Pane'>,
  model: PaneModel,
) {
  const { messages, form, sessionId, sessionTitle, others } = model
  const { Box, Button, Input, Text } = $.ui.resolve(e)
  const error = errorText(messages, form)

  const pager = (
    name: string,
    current: number,
    last: number,
    go: (page: number) => void,
  ) => {
    const move = (page: number) => async () => {
      go(page)
      await redraw($)
    }

    return last === 0 ? null : (
      <Box gap={1}>
        {current > 0 && (
          <Button key={`${name}-newer`} plain label={messages.newer} onPress={move(current - 1)} />
        )}
        {current < last && (
          <Button key={`${name}-older`} plain label={messages.older} onPress={move(current + 1)} />
        )}
      </Box>
    )
  }

  const card = (owner: string, note: Note, deleteKey: string) => {
    const uid = `${owner}/${note.id}`
    const isExpanded = form.expanded === uid
    const content = note.body
    const shown = isExpanded ? shorten(content, MAX_BODY_LENGTH) : preview(content)
    const when = formatDateTime(messages, note.createdAt)

    return (
      <Box
        flexDirection="column"
        borderStyle="round"
        borderColor="subtle"
        paddingX={1}
      >
        <Box justifyContent="space-between" alignItems="flex-start" gap={1}>
          <Box flexGrow={1} flexShrink={1}>
            <Text weight="semibold">{shorten(note.title || preview(content), 200)}</Text>
          </Box>
          <Box flexShrink={0}>
            <Button
              key={deleteKey}
              plain
              dimColor
              label={messages.delete}
              onPress={() => model.onDelete(owner, note.id)}
            />
          </Box>
        </Box>
        {note.title !== '' && content !== '' && <Text size="footnote">{shown}</Text>}
        {preview(content) !== content && (
          <Box>
            <Button
              key={`more-${uid}`}
              plain
              dimColor
              label={isExpanded ? messages.showLess : messages.showMore}
              onPress={async () => {
                form.expanded = isExpanded ? undefined : uid
                await redraw($)
              }}
            />
          </Box>
        )}
        {when !== '' && (
          <Text size="caption" dimColor>
            {when}
          </Text>
        )}
      </Box>
    )
  }

  const mine = pageOf(newestFirst(model.notes), form.notesPage)
  const sessions = pageOf(others, form.sessionsPage)

  // An Input's own submit button cannot be removed, so there is no separate
  // Save button: the one beside the body field does that job.
  return (
    <Box flexDirection="column" gap={2}>
      <Box flexDirection="column" alignItems="stretch" gap={1}>
        <Input
          key={`title-${form.generation}`}
          placeholder={messages.titlePlaceholder}
          rows={2}
          submitLabel={messages.next}
          value={form.title}
          onInput={value => {
            form.title = value
          }}
          onSubmit={async value => {
            if (!form.isSaving) {
              form.title = value
              await submitTitle($, form, sessionTitle, model.requestId)
            }
          }}
        />
        <Input
          key={`body-${form.generation}`}
          placeholder={messages.bodyPlaceholder}
          rows={5}
          submitLabel={messages.save}
          value={form.body}
          onInput={value => {
            form.body = value
          }}
          onSubmit={async value => {
            if (!form.isSaving) {
              form.body = value
              await submitForm($, form, sessionTitle)
            }
          }}
        />
        {form.isHintShown && (
          <Text size="footnote" dimColor>
            {messages.titleHint}
          </Text>
        )}
        {error !== undefined && <Text color="error">{error}</Text>}
      </Box>

      {form.deleted !== undefined && (
        <Box justifyContent="space-between" gap={1}>
          <Text dimColor>{messages.noteDeleted}</Text>
          <Button key="undo" label={messages.undo} onPress={model.onUndo} />
        </Box>
      )}

      <Box flexDirection="column" gap={1}>
        <Text weight="semibold">{messages.thisSession(model.notes.length)}</Text>
        {model.notes.length === 0 && (
          <Box
            flexDirection="column"
            borderStyle="round"
            borderColor="subtle"
            paddingX={1}
          >
            <Text>{messages.emptyTitle}</Text>
            <Text size="footnote" dimColor>
              {messages.emptyHint}
            </Text>
          </Box>
        )}
        {mine.items.map(note => card(sessionId, note, `delete-${note.id}`))}
        {pager('notes', mine.current, mine.last, page => {
          form.notesPage = page
        })}
      </Box>

      {others.length > 0 && (
        <Box flexDirection="column" gap={1}>
          <Text weight="semibold">{messages.otherSessions(others.length)}</Text>
          {sessions.items.map(session => {
            const isOpen = form.openSession === session.sessionId
            const open = pageOf(newestFirst(session.notes), form.openPage)

            return (
              <Box flexDirection="column" gap={1}>
                <Button
                  key={`session-${session.sessionId}`}
                  plain
                  dimColor
                  label={`${isOpen ? '▾' : '▸'} ${shorten(session.label, 60)} (${session.notes.length})`}
                  onPress={async () => {
                    form.openSession = isOpen ? undefined : session.sessionId
                    form.openPage = 0
                    await redraw($)
                  }}
                />
                {isOpen &&
                  open.items.map(note =>
                    card(
                      session.sessionId,
                      note,
                      `delete-${session.sessionId}-${note.id}`,
                    ),
                  )}
                {isOpen &&
                  pager('open', open.current, open.last, page => {
                    form.openPage = page
                  })}
              </Box>
            )
          })}
          {pager('sessions', sessions.current, sessions.last, page => {
            form.sessionsPage = page
          })}
        </Box>
      )}

      {model.backupCount > 0 && (
        <Box>
          <Button
            key="backups"
            plain
            dimColor
            label={
              form.isConfirmingClear
                ? messages.confirmDeleteBackups
                : messages.deleteBackups(model.backupCount)
            }
            onPress={model.onClearBackups}
          />
        </Box>
      )}
    </Box>
  )
}
