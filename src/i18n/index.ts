import type { EngineInterface } from 'claude-code'

import { en } from './en'
import { tr } from './tr'
import type { Messages } from './types'

export type { Messages } from './types'

/** To add a language: add its file beside `en.ts` and list it here. */
export const LANGUAGES = { en, tr } satisfies Record<string, Messages>

export type LanguageCode = keyof typeof LANGUAGES

export const DEFAULT_LANGUAGE: LanguageCode = 'en'
export const LANGUAGE_CODES = Object.keys(LANGUAGES).join('|')

const STORE_KEY = 'settings:language'

export const isLanguageCode = (value: unknown): value is LanguageCode =>
  typeof value === 'string' && Object.hasOwn(LANGUAGES, value)

export async function loadMessages($: EngineInterface): Promise<Messages> {
  const stored = await $.store.get(STORE_KEY)

  return LANGUAGES[isLanguageCode(stored) ? stored : DEFAULT_LANGUAGE]
}

export async function saveLanguage($: EngineInterface, code: LanguageCode) {
  await $.store.set(STORE_KEY, code)
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Local date and time of a note; empty when the time is unknown. */
export const formatDateTime = (messages: Messages, epochMs: number): string => {
  const date = new Date(epochMs)

  if (epochMs <= 0 || Number.isNaN(date.getTime())) {
    return ''
  }

  return messages.dateTime({
    day: date.getDate(),
    month: messages.months[date.getMonth()] ?? '',
    year: date.getFullYear(),
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  })
}
