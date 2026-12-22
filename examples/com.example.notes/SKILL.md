---
name: notes
description: Stores short notes the user asks Pana to keep.
---

# Notes

An example trick for [docs/testing.md](../../docs/testing.md). It is not installed from this repo.

- Event `note_added` `{ text: string }`: save a note. Use when the user says "note that…" or "remember…".
- Query `list_notes`: every note as `{ id, text }`. Use before answering "what are my notes?".
