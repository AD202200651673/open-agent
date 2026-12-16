---
title: "Add a YouTube transcript tool"
labels:
  - "area: tools"
  - "level: medium"
  - "type: feature"
---

## Why

When a user asks about a public video's content, a transcript gives the assistant text it can work with instead of guessing from the title.

## What to build

Add a tool that accepts a public YouTube video ID, retrieves its transcript through a documented transcript-provider API, and returns a bounded plain-text excerpt.

## Acceptance criteria

- [ ] The tool follows the tool instructions and has a unique snake_case name.
- [ ] It uses the documented JSON endpoint `https://www.youtubetranscript.dev/api/v2/transcribe` with an API key read inside the tool.
- [ ] It validates the video ID, uses a 10-second timeout, checks `res.ok`, and clearly handles missing keys, unavailable transcripts, and provider errors.
- [ ] Add an empty `YOUTUBE_TRANSCRIPT_API_KEY` entry to `server/.env.example`; tests mock fetch and cover success and errors without network access.
- [ ] Return a bounded transcript excerpt, add one alphabetized registry export, and run the server checks.

## Files you'll probably touch

- `server/src/tools/youtubeTranscript.ts`
- `server/src/tools/youtubeTranscript.test.ts`
- `server/src/tools/index.tools.ts`
- `server/.env.example`

## Out of scope

- Downloading video/audio, bypassing access controls, or storing transcripts.
- This issue is independent; do not make it depend on another wave issue.

## Hints

- YouTube Transcript API documents the key-backed JSON endpoint `https://www.youtubetranscript.dev/api/v2/transcribe`; its free plan provides a key, and the HTTPS endpoint is reachable from India. Check the provider's current quota and terms before use.
- Never add a real key. Read the optional key only inside the tool so the server still starts without it. Keep the excerpt short.
- **Shared-file collision:** all 15 tool issues add a line to `server/src/tools/index.tools.ts`. Keep every contributor's export and sort the registry alphabetically when resolving a merge conflict.
- **Shared-file collision:** the public-holidays issue also adds a key placeholder to `server/.env.example`; preserve both empty entries.
