# session-notes

Per-session notes for Claude Code. Leave yourself a note, come back later and see where you stopped.

English (default) and Turkish. [Türkçe README](README.tr.md)

![Illustration of the notes pane](assets/notes-pane.svg)

*Illustration of the notes pane with sample notes; the app may look slightly different.*

## Features

- `/note <title>` adds a note to the current session. Following lines become the note text.
- `/notes` opens the notes pane: add and delete notes, and open your other sessions to read or delete theirs.
- In the pane, Enter on the title moves on to the note text; **Save** there stores the note.
- The last deleted note can be brought back with **Undo**.
- Long notes are folded and long lists are paged.
- A session that has notes shows a dim **Show all (N)** button above the prompt. Note text is never drawn there.
- Every note shows when it was created.
- `/notes lang tr` or `/notes lang en` changes the language; `/notes lang` shows the current one.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install session-notes --marketplace muminkoykiran/session-notes
```

Answer `y` to add the marketplace, then pick a scope.

From a shell:

```
claude plugin install session-notes --marketplace muminkoykiran/session-notes
```

In the desktop app, where `/plugin` does not run: click **+** next to the prompt box, then **Plugins**, add the marketplace `muminkoykiran/session-notes`, then **Add plugin**.

Requires a Claude Code version with mod (function hooks) support. Developed and tested against 2.1.354.

## Data and privacy

- Notes and the language choice are kept in the plugin's own store, a JSON file under your Claude Code configuration directory. The plugin makes no network requests.
- The store is shared by your sessions, which is how the pane can list other sessions' notes.
- A note added with `/note` is typed into the conversation, so treat it like any other command you type there: it may be sent to the model. Do not put secrets in notes.
- The language applies to all sessions. Command descriptions in sessions that are already open update when those sessions next start.

## Limits

- Titles longer than 120 characters are shortened; the full text is kept in the note body.
- Note text is limited to 10,000 characters.
- Claude Code limits a plugin's store to 4 MiB in total. If saving starts to fail, delete old notes: open a session under **Other sessions** in the pane to remove its notes.
- A stored record this version cannot read is copied to a `backup:` key before it is replaced. The pane then offers to delete the backups.

## Development

```
claude plugin validate .
claude plugin test .
```

See [CONTRIBUTING.md](CONTRIBUTING.md), [CHANGELOG.md](CHANGELOG.md) and [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
