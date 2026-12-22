# Contributing

## Layout

| Path | Responsibility |
| -- | -- |
| `hooks/register.tsx` | Registers hooks and commands |
| `src/model.ts` | Note rules and parsing of stored data (pure) |
| `src/repository.ts` | Reading and writing the store |
| `src/revision.ts` | Redraw signal |
| `src/i18n/` | All user-visible text |
| `src/ui/` | Button band, pane and form |
| `types/index.d.ts` | Public types and the state contract |
| `tests/` | Tests |

## Workflow

1. Make the change and add or update a test.
2. Run `claude plugin validate .` and `claude plugin test .`; both must pass without type errors.
3. Add a line to `CHANGELOG.md`.

To try the plugin from a folder: `claude --plugin-dir <path to this repository>`.

## Conventions

- Code, comments and test names are in English.
- No user-visible string outside `src/i18n/`.
- A function that receives `$` and is imported by another file must be a `function` declaration; the engine rejects other forms.

## Adding a language

1. Copy `src/i18n/en.ts` to `src/i18n/<code>.ts` and translate it. The `Messages` type flags missing keys.
2. Import it in `src/i18n/index.ts` and add it to `LANGUAGES`.
