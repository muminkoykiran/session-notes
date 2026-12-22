import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

import { formatDateTime, LANGUAGES } from '../src/i18n'

const PANE = {
  plugin: 'session-notes',
  component: 'Pane',
  requestId: 'session-notes',
  props: {
    title: 'Notes',
    isFocused: false,
    bodyColumns: 40,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

const engine = (on: On, entries: Record<string, unknown> = {}) => {
  const registered: Record<string, string> = {}
  mock.store(on, entries)
  mock.clock(on)
  on('session.id', () => ({ value: 's1' }))
  on('session.cwd', () => ({ value: '/work/project' }))
  on('command.register', (_$, e) => {
    registered[e.name] = e.description

    return { value: { command: e.name } }
  })

  return registered
}

const run = (
  $: Engine,
  command: 'note' | 'notes',
  args: string,
) =>
  $.command.run({
    command,
    args,
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 80 },
  })

test('every language has the same keys and no blank string', () => {
  const keys = Object.keys(LANGUAGES.en).sort()

  for (const messages of Object.values(LANGUAGES)) {
    expect(Object.keys(messages).sort()).toEqual(keys)

    for (const value of Object.values(messages)) {
      if (typeof value === 'string') {
        expect(value.trim()).not.toBe('')
      }
    }
  }
})

test('dates follow the language and unknown times stay blank', () => {
  const noon = new Date(2026, 11, 22, 12, 5).getTime()

  expect(formatDateTime(LANGUAGES.en, noon)).toBe('Dec 22, 2026, 12:05')
  expect(formatDateTime(LANGUAGES.tr, noon)).toBe('22 Ara 2026 12:05')
  expect(formatDateTime(LANGUAGES.en, 0)).toBe('')
})

test('English is the default and an unknown stored code falls back to it', async ($, on) => {
  engine(on, { 'settings:language': 'xx' })

  expect((await run($, 'note', '')).text).toMatch(/^Usage/)
})

test('/notes lang switches replies, pane and command descriptions', async ($, on) => {
  const registered = engine(on)

  expect((await run($, 'notes', 'lang')).text).toMatch(/English/)
  expect((await run($, 'notes', 'lang de')).text).toMatch(/Unknown language "de"/)
  expect((await run($, 'notes', 'LANG TR')).text).toMatch(/Türkçe/)
  expect(registered.note).toBe('Bu oturuma not ekle')
  expect((await run($, 'note', 'deneme')).text).toBe('Not eklendi.')

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /Bu oturum \(1\)/ })).toBeDefined()
  expect(await ui.find({ type: 'Button', text: /Sil/ })).toBeDefined()
  await ui.unmount()

  expect((await run($, 'notes', 'lang en')).text).toBe('Notes language set to English.')
  expect(registered.note).toBe('Add a note to this session')
})

test('an unrecognised argument shows the usage', async ($, on) => {
  engine(on)

  expect((await run($, 'notes', 'nonsense')).text).toMatch(/^Usage: \/notes/)
})
