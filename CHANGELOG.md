# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Plugin icon, CI workflow and issue templates.
- Illustration of the notes pane in the READMEs.

## [0.1.0] - 2026-12-23

### Added

- `/note` to add a titled note with optional multi-line text to the current session.
- `/notes` pane to add and delete notes and to read other sessions' notes.
- Dim "Show all (N)" button above the prompt for sessions that have notes.
- Creation time on every note.
- Undo for the last deletion, deletion in other sessions, folding of long notes and paging.
- English and Turkish, switchable with `/notes lang`.
- Compare-and-set writes so that concurrent changes are not lost, and backup of unreadable records.
