# Contributing to QuietChat

QuietChat is a small AI chat app. Students add tools and features through GitHub issues. Keep changes small so they are easy to review.

## The contribution path

1. Find an open issue with `status: available`; start with `good first issue` if this is your first PR. This label means the bot can assign it to you.
2. Comment `/claim`. Wait for the bot to confirm the assignment before coding. You may have one active issue and 48 hours to open a PR.
3. Fork the repository, clone your fork, and add this repository as `upstream`. This keeps your work separate from the class repository.
4. Create a branch such as `issue-12-word-count`. Branches keep separate tasks easy to review.
5. Run the app and read the files named in the issue. Change only what the issue asks for.
6. Run typecheck, lint, and tests in every changed package. Tests must not call a real API, LLM, or database.
7. Commit your changes, push your branch to your fork, and open a PR with `Closes #<issue-number>` in its description. This links your work to the claimed issue.
8. Reply to review comments and push fixes. A maintainer merges the PR after CI and review pass.

## Project rules

- Work on one claimed issue at a time. This gives everyone a fair chance to contribute.
- Open a PR within 48 hours of claiming. The bot releases claims that expire.
- Keep one issue per PR and stay within the issue's scope. Small PRs are easier to test.
- Do not add a dependency unless the issue allows it. Fewer dependencies mean fewer updates and security risks.
- Never commit `.env`, keys, `dist/`, `build/`, or `node_modules/`. These files may expose secrets or generated content.
- You may use AI, but you must understand and explain every line. You may be asked to discuss your PR on Discord.

## Levels and bot commands

- `good first issue` is level 0 and needs no merged PRs.
- `level: medium` needs 1 merged PR.
- `level: hard` needs 2 merged PRs.
- `/claim` requests an available issue. The bot checks your active claims, cooldown, and level.
- `/unclaim` releases your own issue. A maintainer can release any claim.
- `/assign @login` is for maintainers and is used for approved proposals.
- The bot reminder at 36 hours means your 48-hour claim is nearing expiry. If no PR is opened by the deadline, the issue becomes available again.
- When a linked PR is in review, the claim timer pauses. If changes are requested, respond within 48 hours.

## Adding a tool

A tool is a small, focused function the agent can call. Follow the "Adding a tool" rules in [`AGENTS.md`](AGENTS.md#adding-a-tool). For example, a keyless word counter can be implemented in one file:

```ts
import { tool } from 'langchain';
import { z } from 'zod';

export default tool(
  async ({ text }) => `Word count: ${text.trim().split(/\s+/).filter(Boolean).length}`,
  {
    name: 'word_count',
    description: 'Count the words in text when the user asks how many words it contains.',
    schema: z.object({
      text: z.string().describe('Text to count. Example: "QuietChat helps students learn."'),
    }),
  },
);
```

Add a test next to the tool and one alphabetized export line in `server/src/tools/index.tools.ts`. Keep the tool's return value short and test it without network access.

## Keep your fork current

Fetch updates from `upstream` and merge the default branch into your feature branch. This helps you catch conflicts early.

```sh
git fetch upstream
git merge upstream/main
```

## Resolve a tool-registry conflict

Several tool issues may touch `index.tools.ts`. Keep both imports and exports, with names in alphabetical order.

In GitHub's conflict editor, remove the `<<<<<<<`, `=======`, and `>>>>>>>` markers, keep both lines, then sort them alphabetically. On the command line, edit the file the same way, then run `git add server/src/tools/index.tools.ts` and commit the resolution.

## Review other PRs

Review at least two classmates' PRs each week. A second pair of eyes catches bugs and helps the author learn.

- Is the PR linked to one issue claimed by its author?
- Does it stay in the issue's scope?
- Do tests cover the behavior and avoid real network or LLM calls?
- Are errors clear, types safe, and secrets absent?
- For a tool, does it meet the tool rules and return only needed data?
- Does it pass CI and explain how it was tested?

Approve only the latest commit after checking it. A peer approval on the latest commit adds `peer-approved` and puts the PR in the maintainer's queue.

## Getting help

Ask a clear question in the project Discord or on the issue. Include what you tried and the exact error, but never include keys or other secrets.
