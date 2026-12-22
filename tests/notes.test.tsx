import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

const BAND = {
  plugin: 'session-notes',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 4,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 4 },
    view: {},
  },
} as const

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

const NOW = Date.UTC(2026, 11, 22, 12, 0)

// Hooks standing in for the engine beneath the plugin.
const host = (on: On) => {
  mock.clock(on, { now: NOW })
  on('session.id', () => ({ value: 's1' }))
  on('session.cwd', () => ({ value: '/work/project' }))
  on('command.register', (_$, e) => ({ value: { command: e.name } }))
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })
}

const engine = (on: On, entries: Record<string, unknown> = {}) => {
  mock.store(on, entries)
  host(on)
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

test('blank input saves nothing and draws no band', async ($, on) => {
  engine(on)

  expect((await run($, 'note', '  \n  ')).text).toMatch(/^Usage: \/note/)

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Button' })).toBe(undefined)
  await ui.unmount()
})

test('the band shows only the button, never note text', async ($, on) => {
  engine(on)
  await run($, 'note', 'secret title\nsecret body')

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect(await ui.find({ type: 'Button', text: /Show all \(1\)/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /secret/ })).toBe(undefined)
    await ui.unmount()
  }
})

test('/note takes the first line as title and the rest as body', async ($, on) => {
  engine(on)
  expect((await run($, 'note', 'Heading\nfirst line\nsecond line')).text).toBe('Note added.')

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /^Heading$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /first line\nsecond line/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Dec 2[23], 2026, \d\d:\d\d/ })).toBeDefined()
  await ui.unmount()
})

test('an overlong title is shortened and kept whole in the body', async ($, on) => {
  engine(on)
  const long = `${'x'.repeat(200)} end`
  await run($, 'note', long)

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /^x{119}…$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /x{200} end/ })).toBeDefined()
  await ui.unmount()
})

test('an oversized note is refused', async ($, on) => {
  engine(on)

  expect((await run($, 'note', `t\n${'y'.repeat(10_001)}`)).text).toMatch(/over 10000/)
})

test('the pane adds and deletes notes and lists other sessions', async ($, on) => {
  engine(on, {
    'notes:s2': {
      schema: 1,
      label: 'Other work',
      notes: [{ id: 'a', title: 'from elsewhere', body: '', createdAt: 1 }],
    },
  })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect(await ui.find({ type: 'Text', text: /No notes yet/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /from elsewhere/ })).toBe(undefined)
    expect(await ui.find({ type: 'Button', text: /Other work \(1\)/ })).toBeDefined()
    await ui.unmount()
  }

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.input({ key: 'title-0', text: 'My title\nwrapped', kind: 'change' })
  await ui.input({ key: 'body-0', text: 'My body', kind: 'submit' })

  expect(await ui.find({ type: 'Text', text: /My title wrapped/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /This session \(1\)/ })).toBeDefined()

  await ui.press({ key: `delete-${NOW}-0` })

  expect(await ui.find({ type: 'Text', text: /My title/ })).toBe(undefined)
  await ui.press({ key: 'undo' })
  expect(await ui.find({ type: 'Text', text: /My title/ })).toBeDefined()
  await ui.press({ key: `delete-${NOW}-0` })
  await ui.press({ key: 'session-s2' })
  expect(await ui.find({ type: 'Text', text: /from elsewhere/ })).toBeDefined()
  await ui.unmount()
})

test('damaged records are skipped without breaking the pane', async ($, on) => {
  engine(on, {
    'notes:s1': {
      label: 7,
      notes: [null, 'junk', { id: 'n1', title: 'survivor' }, { title: 'no id' }],
    },
    'notes:s2': 'not a record',
    'notes:s3': { notes: {} },
  })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /This session \(1\)/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /survivor/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Other sessions/ })).toBe(undefined)
  await ui.unmount()
})

type Cell = { value: unknown; version: number }

// A versioned store the test controls, to stage writes made by someone else.
const contestedStore = (
  on: On,
  cells: Map<string, Cell>,
  interfere: (key: string) => void,
) => {
  const versionOf = (key: string) => cells.get(key)?.version ?? 0

  on('store.get', (_$, e) => {
    const value = cells.get(e.key)?.value

    // A versioned read answers the version beside the value.
    return e.isVersioned ? { value, version: versionOf(e.key) } : { value }
  })
  on('store.set', (_$, e) => {
    interfere(e.key)

    if (e.ifVersion !== undefined && e.ifVersion !== versionOf(e.key)) {
      return { value: { isSet: false, version: versionOf(e.key) } }
    }

    const version = versionOf(e.key) + 1
    cells.set(e.key, { value: e.value, version })

    return { value: { isSet: true, version } }
  })
  on('store.keys', () => ({ value: [...cells.keys()] }))
}

test('a write made in between is kept, not overwritten', async ($, on) => {
  const cells = new Map<string, Cell>()
  let isFirst = true
  contestedStore(on, cells, key => {
    if (isFirst) {
      isFirst = false
      cells.set(key, {
        value: { schema: 1, label: 'x', notes: [{ id: 'o', title: 'theirs', body: '' }] },
        version: 1,
      })
    }
  })
  host(on)

  expect((await run($, 'note', 'mine')).text).toBe('Note added.')

  const notes = (cells.get('notes:s1')?.value as { notes: { title: string }[] }).notes
  expect(notes.map(note => note.title)).toEqual(['theirs', 'mine'])
})

test('a write that keeps losing is reported, not faked', async ($, on) => {
  const cells = new Map<string, Cell>()
  contestedStore(on, cells, key => {
    cells.set(key, { value: { notes: [] }, version: (cells.get(key)?.version ?? 0) + 1 })
  })
  host(on)

  expect((await run($, 'note', 'mine')).text).toMatch(/could not be written/)
})

test('an unreadable record is backed up before it is replaced', async ($, on) => {
  const cells = new Map<string, Cell>([
    ['notes:s1', { value: { schema: 99, notes: [] }, version: 3 }],
  ])
  contestedStore(on, cells, () => {})
  host(on)

  await run($, 'note', 'fresh')

  expect(cells.get(`backup:notes:s1:${NOW}`)?.value).toEqual({ schema: 99, notes: [] })
})

test('control characters never reach a drawing', async ($, on) => {
  engine(on, {
    'notes:s1': {
      label: 'x',
      notes: [{ id: 'old', title: 'stored \u001b[1mbold\u0007', body: '', createdAt: 1 }],
    },
  })
  await run($, 'note', 'log\n\u001b[31mERROR\u001b[0m boom\u0000')

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /^ERROR boom$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^stored bold$/ })).toBeDefined()
  await ui.unmount()
})

test('many long notes stay within what a pane can draw', async ($, on) => {
  const notes = Array.from({ length: 45 }, (_, index) => ({
    id: `n${index}`,
    title: `note ${index}`,
    body: 'z'.repeat(10_000),
    createdAt: index + 1,
  }))
  engine(on, { 'notes:s1': { label: 'x', notes } })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /^note 44$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^note 0$/ })).toBe(undefined)
  await ui.press({ key: 'more-s1/n44' })
  expect(await ui.find({ type: 'Text', text: /^z{10000}$/ })).toBeDefined()
  await ui.press({ key: 'notes-older' })
  await ui.press({ key: 'notes-older' })
  expect(await ui.find({ type: 'Text', text: /^note 0$/ })).toBeDefined()
  await ui.unmount()
})

const settle = async () => {
  for (let turn = 0; turn < 50; turn += 1) {
    await Promise.resolve()
  }
}

test('a second submit during a write saves nothing twice', async ($, on) => {
  const cells = new Map<string, Cell>()
  let release = () => {}
  const gate = new Promise<void>(resolve => {
    release = resolve
  })
  on('store.get', (_$, e) => {
    const cell = cells.get(e.key)

    return e.isVersioned
      ? { value: cell?.value, version: cell?.version ?? 0 }
      : { value: cell?.value }
  })
  on('store.set', async (_$, e) => {
    await gate
    const version = (cells.get(e.key)?.version ?? 0) + 1
    cells.set(e.key, { value: e.value, version })

    return { value: { isSet: true, version } }
  })
  on('store.keys', () => ({ value: [...cells.keys()] }))
  host(on)

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const first = ui.input({ key: 'body-0', text: 'once', kind: 'submit' })
  await settle()
  const second = ui.input({ key: 'body-0', text: 'once', kind: 'submit' })
  await settle()
  release()
  await Promise.allSettled([first, second])

  const record = cells.get('notes:s1')?.value as { notes: unknown[] }
  expect(record.notes.length).toBe(1)
  await ui.unmount()
})

test('Enter on a title alone does not save', async ($, on) => {
  engine(on)

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.input({ key: 'title-0', text: 'Heading', kind: 'submit' })
  expect(await ui.find({ type: 'Text', text: /No notes yet/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Add the text below/ })).toBeDefined()
  await ui.input({ key: 'body-0', text: '', kind: 'submit' })
  expect(await ui.find({ type: 'Text', text: /This session \(1\)/ })).toBeDefined()
  await ui.unmount()
})

test('a note of another session can be deleted and restored', async ($, on) => {
  engine(on, {
    'notes:s2': {
      label: 'Other work',
      notes: [{ id: 'a', title: 'theirs', body: '', createdAt: 1 }],
    },
  })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'session-s2' })
  await ui.press({ key: 'delete-s2-a' })
  expect(await ui.find({ type: 'Button', text: /Other work/ })).toBe(undefined)
  await ui.press({ key: 'undo' })
  expect(await ui.find({ type: 'Button', text: /Other work \(1\)/ })).toBeDefined()
  await ui.unmount()
})

test('backups are removed on the second press', async ($, on) => {
  engine(on, { 'backup:notes:s9:1': { junk: true } })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'backups' })
  expect(await ui.find({ type: 'Button', text: /Press again/ })).toBeDefined()
  await ui.press({ key: 'backups' })
  expect(await ui.find({ type: 'Button', text: /backups|Press again/ })).toBe(undefined)
  await ui.unmount()
})
