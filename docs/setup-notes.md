# Setup notes

## Phase 0: Preflight

- Built the root ignore, editor, Node-version, README, and setup-notes files.
- Check: Google Stitch MCP tools are available; `list_projects` returned accessible projects successfully.
- Skipped: none.
- Deviations: initialized local Git because this workspace did not contain Git metadata and the setup prompt requires a local commit after every phase.

## Phase 1: Server foundation

- Built the TypeScript/Express 5 server foundation, validated env config, common API/error handling, `/api/health`, unit tests, Dockerfile, and Compose MongoDB/server services.
- Checks: `npm run typecheck`, `npm run lint`, `npm test` (3 tests passed), and `npm run build` all pass in `server/`; Docker Compose built and started MongoDB/server, and `GET /api/health` returned the expected success envelope.
- Skipped: none. Docker smoke test used the non-secret placeholder Cohere key from a temporary ignored `server/.env`; no real key was used.
- Deviations: `jsonwebtoken` error constructors use its default ESM import because Node 24 does not expose them as named exports.

## Phase 2: Authentication

- Built the user model/DAO, registration and login validation, bcrypt password hashing, access JWT middleware, hashed rotating refresh tokens, refresh-cookie lifecycle, auth rate limit, and auth routes.
- Checks: `npm run typecheck`, `npm run lint`, `npm test` (8 tests passed, including MongoDB-memory-server auth flows), and `npm run build` all pass in `server/`.
- Skipped: none.
- Deviations: none.

## Phase 3: Agent, tools, chats, and streaming

- Built the Cohere provider, LangChain agent factory, explicitly registered calculator/current-time tools, validated registry, test model, async token/tool stream helper, chat/message models and DAOs, owner-scoped routes, and SSE helper/controller.
- Checks: `npm run typecheck`, `npm run lint`, `npm test` (21 tests passed), and `npm run build` all pass in `server/`.
- Skipped: live Cohere registration/streaming check because no real `COHERE_API_KEY` is configured; it remains on the final checklist.
- Deviations: none.

## Phase 4: Stitch design and client

- Stitch project: `open-agent UI` (`4784004970210217059`); design system: Quietude (`assets/16e70d377b3d44d6a9b50e874c689886`).
- Screens generated and reviewed:

| Screen | Stitch screen ID | HTML resource ID | Local screenshot |
| --- | --- | --- | --- |
| Login light | `511b693b015a4af19f7d2b46edd3a388` | `955b3a58457c4cd39054c6f4052809fc` | `docs/design/login-light.png` |
| Login dark | `ddbaf2e081764741a87a2162bdbf15b0` | `432375eeec454d8f8db026cd1a51d398` | `docs/design/login-dark.png` |
| Register light | `e6d07eb6e852483bbf2e88cc7b4daaeb` | `58474c5b6da840ca8f8a933e33f800ed` | `docs/design/register-light.png` |
| Register dark | `6c8e9fcacf4244b694c4802ce90502c9` | `02c4479c402c4821b8e516ee6073f53b` | `docs/design/register-dark.png` |
| Chat empty light | `910e331860fb4094b62b646f69998b7e` | `f5a75781b218437c80dfa8afe4a6aeae` | `docs/design/chat-empty-light.png` |
| Chat empty dark | `0e99f678d5a94b81a75976ec9ce56b23` | `8adc85e3097e4116bff07015fefc839d` | `docs/design/chat-empty-dark.png` |
| Chat active light | `e5c01a9fc54b45aa8b65968911b8649a` | `41120a5946064ff3982f0d4a806df8de` | `docs/design/chat-active-light.png` |
| Chat active dark | `ef715b74781742779c1ab9bc0b10a263` | `0a0f5fecf274493e8e841e75c9c57e25` | `docs/design/chat-active-dark.png` |
| Chat mobile light | `095a38f673244097990bbf306d5f3cab` | `ca314b0c74564653b43cc417f7b6cef4` | `docs/design/chat-mobile-light.png` |
| Chat mobile dark | `e08b7b49e4a2474b9d1d7068116270db` | `e250d26a0b0246fea275fcf6a3b19116` | `docs/design/chat-mobile-dark.png` |

- Theme tokens recorded in `client/src/styles/theme.css`: light `#f9f9ff` background, `#ffffff` surface, `#c3c6d7` border, `#141b2b` text, `#434655` muted text, `#2563eb` accent, `#ffffff` accent text, `#ba1a1a` danger, `#0e8a16` success; dark `#0b0f19` background, `#111827` surface, `#334155` border, `#f8fafc` text, `#94a3b8` muted text, `#2563eb` accent, `#ffffff` accent text, `#f87171` danger, `#4ade80` success. Radius 8px; Inter.
- Implemented the React 19/Vite client, Tailwind v4 tokens, in-memory access token, shared refresh handling, SSE parsing, auth/chat routes, theme toggle, focused tests, development Docker service, and README run instructions.
- Checks: `npm run typecheck`, `npm run lint`, `npm test` (7 tests), and `npm run build` all pass in `client/`; the theme/palette scan found no hex values or raw palette classes outside `theme.css`. The Vite page loaded in the integrated browser, including the sign-in form and theme toggle.
- Skipped: end-to-end account/chat flow because the API and database were not running for the browser smoke check; no real Cohere key is configured.
- Deviation: Stitch screenshots and screen metadata are saved. The Stitch HTML exports were returned inline by the integration but are not yet saved as local files; their resource IDs are recorded above for follow-up download.

## Phase 5: CI

- Added `.github/workflows/ci.yml` for pull requests and pushes to `main`, with read-only permissions, per-PR concurrency, a forbidden-file check, and named server/client install, typecheck, lint, test, and build steps.
- Checks: both server and client `npm ci`, typecheck, lint, tests, and builds pass locally. Ruby's YAML parser accepted the workflow.
- Skipped: `actionlint` validation because `actionlint` is not installed.
- Deviations: none.

## Phase 6: Claim bot

- Added the claim-bot config, pure decision library and tests, GitHub API helper, and comment, pull-request, and hourly-sweep entry points. Added three least-privilege workflows and the CI test step.
- Checks: `node --test ".github/scripts/claim-bot/*.test.cjs"` passes (11 tests); workflow YAML parses.
- Added `docs/claim-bot-test-plan.md` for owner-run verification with a second GitHub account.
- Skipped: live GitHub event tests; no workflows were triggered and no GitHub state was changed.

## Phase 7: Contribution materials

- Added the beginner-focused contribution guide, CODEOWNERS, PR template, feature/bug/tool proposal issue forms, concise Copilot project instructions, and tool-specific instructions.
- Checks: issue-form YAML parses; the tool rules and contribution guide use the claim-bot labels, 48-hour claim window, 36-hour reminder, one active claim, level thresholds, and `/claim`, `/unclaim`, `/assign` commands.
- Deviations: Discord contact URL remains the requested placeholder until Ankur supplies the project invite.

## Phase 8: Repo setup script

- Added executable `scripts/setup-repo.sh`. It checks `gh` and owner login, detects and verifies the public personal repository, idempotently creates/updates labels, configures repository and Actions settings, attempts the fork-approval policy with the documented manual fallback, and creates or updates the default-branch ruleset.
- `gh api` calls in the script (not run):
  - `PATCH repos/{owner}/{repo}` enables issues, squash-only merges, delete-branch-on-merge, and keeps auto-merge off.
  - `PUT repos/{owner}/{repo}/actions/permissions/workflow` sets the default token to read-only and disallows PR approval.
  - `PUT repos/{owner}/{repo}/actions/permissions/fork-pr-contributor-approval` attempts the first-time-new-to-GitHub policy; failure prints the manual settings path.
  - Paginated `GET repos/{owner}/{repo}/rulesets` finds the named ruleset; `POST repos/{owner}/{repo}/rulesets` creates it or `PUT repos/{owner}/{repo}/rulesets/{id}` updates it with branch protection.
- Checks: `bash -n scripts/setup-repo.sh` passes. `shellcheck` is not installed. Reviewed ruleset fields against [GitHub REST rules docs](https://docs.github.com/rest/repos/rules?apiVersion=2022-11-28) and Actions policy fields against [GitHub Actions permissions docs](https://docs.github.com/rest/actions/permissions?apiVersion=2022-11-28).
- Skipped: the script was not run and no GitHub labels, repository settings, or rulesets were changed.

## Phase 9: First-wave issue drafts

- Added 29 Markdown issue drafts in `issues/wave-1/` after merging the overlapping Docker drafts, plus `scripts/create-issues.sh`. Draft structure checks pass and both repository scripts pass `bash -n`.
- Shared-file collisions are called out in the relevant drafts. All 15 tool issues edit `server/src/tools/index.tools.ts`; feature overlaps include chat routes/controllers/DAOs/tests, `ChatPage.tsx`, `MessageList.tsx`, `server/src/app.ts`, and `.env.example`.
- Skipped: the issue-creation script was not run and no GitHub issues were created.

## Premium Stitch refresh

- Created Stitch project `open-agent Premium UI` (`12411646956436719869`) with the QuietChat light design system (`assets/27790726ebc04ce1b6dc71c4271be7e6`) and dark sign-in system (`assets/36847a6a90774871b9faa4ddc9b5921c`).
- The light palette uses warm porcelain (`#faf9f5`), white (`#ffffff`), field fill (`#f7f6f2`), ink (`#1b1c1a`), muted text (`#74766f`), and forest green (`#2f5d50`). The dark palette uses charcoal (`#121413`), tonal surface (`#1e201f`), field (`#0d0f0e`), text (`#e2e3e0`), muted text (`#c0c8c4`), and mint accent (`#a0d1c0`). Both use Inter, 12px card radius, solid colors, generous spacing, and borderless surfaces.

| Screen | Stitch screen ID | Screenshot resource | HTML resource | Local screenshot |
| --- | --- | --- | --- | --- |
| Sign in light | `dd1175c3aeda4d1b998e461eb1e1a193` | `4c15b9ed03d6401cb3afd354dbc5a3f8` | `a750f4af2b7e48c4918352aae9d46a29` | `docs/design/premium/login-light.png` |
| Sign in dark | `03c7024d9c2841f08181ac8dee4eb61e` | `93eabf5069dc4373818b9ad07b26110f` | `0a224301316646a9869648dfbcbeb17c` | `docs/design/premium/login-dark.png` |
| Create Account light with consent | `83c1ce457f3e46c9965f74ad8865f085` | `5e4279a9791d467fb8e3d32a0287b2e2` | `190688c0fc2143448d17ded31fb17915` | `docs/design/premium/register-light-desktop-consent.png` |
| Create Account mobile | `781ee07c67ba471eae949d0eddae6963` | `585aac2344b34b30b91e1ae22e169e92` | `f853748ca7b94c33a9960a7a009365a7` | `docs/design/premium/register-light-mobile.png` |
| Workspace light | `88b7e0f8c9cb4d249eec83f640093c4d` | `9ab4e8c077b04c19a34ea61c97f15d0a` | `45983893fa6c47eebc434242d9ed06a5` | `docs/design/premium/workspace-light.png` |
| Workspace dark | `e91167860b294a9c8939f3541cf84acf` | `44a6b82c2ebb4759a1339e94990f9633` | `16fb40e602c84208931379addf6f15c1` | `docs/design/premium/workspace-dark.png` |
| Settings modal exploration | `6b7aa9f5ff604c45804b9cdf6a481058` | `e0c9e70e470d4be8b04e74a8c1343105` | `8ac31519257b46f59a01d3b4623c11b2` | `docs/design/premium/settings-modal-light.png` |
| Collapsed-sidebar workspace | `38d1be11cd914e9c9128903245ce3b82` | `5639712f01804033a086ab8d44186a16` | `8f08082c2de3403283e19970f87bb6e1` | `docs/design/premium/workspace-collapsed-light.png` |

- Refined the React auth and chat surfaces to use the warm neutral/green tokens, generous spacing, and borderless tonal composition. The consent, settings, and collapsed-sidebar variants remain design explorations; they do not add unsupported app behavior.
- Checks: client typecheck, lint, 9 tests, and production build pass. Five new Stitch screenshots are saved locally; the `workspace-light` HTML export is also saved. Other HTML exports remain available through their recorded Stitch resource IDs.

## Google sign-in

- Both auth screens start Passport.js OAuth at `GET /api/auth/google`. The callback checks browser-bound state before Passport exchanges the code and retrieves the Google profile.
- A verified Google email is required. A matching existing email is linked to that Google subject without removing its password login; a conflicting Google link is rejected. Google-only accounts have no local password.
- Configure `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_CALLBACK_URL` in `server/.env`. See [Google sign-in setup](../README.md#google-sign-in-setup) for the Google Cloud Console redirect URI.
- OAuth callback and account linking tests mock Google's network responses; the live Google flow still needs a configured Web client.
- Server dependency installation reports the same 5 audit advisories (1 high, 4 critical) as before; no audit remediation was attempted.

## What Ankur needs to do

- [ ] Complete the live Cohere curl check if a real `COHERE_API_KEY` is configured.
- [ ] Open the app in a browser in both themes and compare it with the Stitch designs.
- [ ] Create a Google OAuth 2.0 Web client, configure its credentials and callback in `server/.env`, and test the live sign-in flow.
- [ ] Run `gh auth login`, review and run `scripts/setup-repo.sh`.
- [ ] Run the claim-bot test plan with a second GitHub account.
- [ ] Edit and create the drafted issues.
- [ ] Push the repository when ready.
- [ ] Production Docker images, nginx, and production Compose configuration are intentionally left for the drafted student issue.

## Docker: dev/prod split

- Moved the shared Compose configuration to `compose.yaml` and added `compose.override.yaml` for development. The shared base contains only common services; the override adds dev targets, bind mounts with anonymous Node dependency volumes, commands, ports, and the localhost-only MongoDB port.
- Converted both Dockerfiles to cached `deps` and `dev` stages and expanded both `.dockerignore` files. Production image stages and `compose.prod.yaml` remain for the new student issue `issues/wave-1/31-production-docker-setup.md`; deleted the two overlapping Docker issue drafts and merged their work into that issue.
- Checks: merged development/base Compose config assertions pass; development services start using `MONGO_PORT=27018` because a host MongoDB already owns `127.0.0.1:27017`; `/api/health` responds; source edits trigger server restart and Vite update; the server's `/app/node_modules` is populated from its container volume. Server and client typecheck, lint, tests, and builds pass. Tracked-file scan confirms no `.env`, `dist/`, `build/`, or `node_modules/`.
- Stopped services with `docker compose down` without `-v`, preserving the MongoDB data volume. No live production configuration was built.

## Calm borderless redesign

- Stitch project `5790166276381656528` ("QuietChat — Premium Borderless UI") with design system `assets/9749542839134741030`. Final screens: workspace light `2f2a483f288a4a55b11930417d4f7603`, workspace dark `69750c4086c545c491389bb54b14fdab`, centered sign-in `f5c997117a374c1c96b98482e87db93c`, centered register `5e779cfaaaef45668e38f1073bc748f1`, empty state `61d635566c714caba4665b87fd376ece`, mobile `380a4ad9c32548b4b12fbd21999ecba5`.
- Rebuilt the client with solid tonal surfaces and no borders: centered auth card, collapsible sidebar with chat search, serif empty state with suggestions, accent user bubbles, bubble-free assistant replies with tool chips and copy. All colors, radii, and fonts are tokens in `client/src/styles/theme.css`; base styles sit in `@layer base`, and fields draw their focus ring inside their edge.
- Fixed three chat bugs found while testing: the client read `_id` although the API returns `id` (messages went to `/chats/undefined/messages` and failed with "Please fix the highlighted fields"); `/chats/*` never provided `chatId`; and the SSE reader ignored the server's `event:` names, so replies only appeared after a reload.
- Checks: client typecheck, lint, 17 tests, and production build pass; the send → tool → streamed reply → follow-up → reload flow was checked in the browser against the dev stack.

## Automation fixes

- **CI test command:** replaced `node --test .github/scripts/claim-bot/` with `node --test ".github/scripts/claim-bot/*.test.cjs"` in `ci.yml`, the Phase 6 note above, and `copilot-setup-prompt.md`. Node 22 and 24 treat a folder argument as a module path and fail with "Cannot find module". The quotes let Node expand the pattern itself. `CONTRIBUTING.md` and `scripts/` didn't contain the command.
- **`scripts/setup-repo.sh`:**
  - Every check now runs before the first write. The script checks that `gh` is installed and signed in, the repository is detected, owned by `ankurdotio`, public and has a default branch, and that the signed-in user has `ADMIN`. It also reads the existing labels and the ruleset ID up front.
  - It uses only `gh` and Bash 3.2 builtins, so there are no other tools to check.
  - It prints the target repository, branch, user, label plan and ruleset plan, then asks for confirmation. `--yes` skips the question; without a terminal the script stops and asks for `--yes`.
  - It finds the ruleset with `gh api --paginate --jq '.[] | select(.name == "main-protection") | .id'` instead of `--slurp`.
  - `--dry-run` runs the same checks and prints each write (method, endpoint and JSON body) without sending it. Labels are now created and updated with `POST`/`PATCH repos/{repo}/labels` instead of `gh label create --force`, so each write can be printed. A dry run doesn't ask for confirmation.
  - At the end it reads the ruleset back with `GET repos/{repo}/rulesets/{id}` and prints what it enforces. A dry run shows the current ruleset if one exists.
- **Concurrency:** added `queue: max` to `claim-bot-comment` and `claim-bot-pull-request`. The per-issue and per-PR groups and `cancel-in-progress: false` stay.
- **One active claim:**
  - After `/claim` assigns, the bot re-fetches the issue and re-counts the student's open assigned issues that are claimed or in review. Assigned issues still labeled `status: available` also count, because another run may be finishing a claim on them.
  - Over the limit, claims are ranked by their `assigned` event, and any claim outside the oldest `maxActiveClaims` is undone. Undoing unassigns the student, sets `status: available`, replies with the reason, and posts an `undone` marker, which sets no cooldown.
  - **Deviation:** the request was to undo this claim whenever the student is over the limit. When two `/claim`s on different issues run at the same time, both runs see two claims, so each would undo its own claim and leave the student with none. Ranking by assignment time makes every run keep the same claim, so exactly one survives.
  - **Multiple assignees:** the student whose `/claim` comment (or a maintainer's `/assign @student`) is oldest since the last release stays, and the others are unassigned with a comment. Both `/claim` and the sweep do this.
  - **Sweep:** it releases a student's newest extra claims using the same ordering, and re-fetches each issue first. It doesn't count issues a maintainer assigned with `/assign`, because `/assign` deliberately skips the claim checks. `/assign` markers now record `by` so the sweep can tell them apart.
- **PR closed without merging:** the issue is released only if the author has no other open PR that closes it. Otherwise it stays in review and the bot comments that the timer stays paused for that PR. A PR links the issue only when it uses a closing keyword and links exactly one issue, which is the rule the PR check and the sweep already use. Without that, the sweep would release an issue that the PR handler kept.
- **Stale reviews:**
  - Commit dates are no longer used, and the commits API call was removed. A PR has new commits when its head SHA differs from the `commit_id` of the "changes requested" review. A review without a `commit_id` never closes a PR.
  - Right before closing, the sweep re-fetches the PR and skips it if the state, head SHA or linked issue changed.
  - Because closing with `GITHUB_TOKEN` doesn't trigger `claim-bot-pull-request`, the sweep handles the linked issue in the same run. It releases the issue, or keeps it in review if another open PR links it.
- **Pure decisions in `lib.cjs`:**
  - New functions: `decideClaimLimit`, `getAssignedAt`, `decideAssignees`, `findLinkedPull`, `decidePullClosed` and `pullStillMatches`. `decideStaleReview` now compares SHAs.
  - Tests cover the active-claim recount, the multiple-assignee tie-break, closing a PR while another open PR links the same issue, and head SHA vs `commit_id`, including an old-dated commit pushed after the review.
- **Test plan:** added steps 10–13 to `docs/claim-bot-test-plan.md` and a note that the test repository must be public.
- Checks:
  - `node --test ".github/scripts/claim-bot/*.test.cjs"` passes 20 tests on Node 24.24.0 (`.nvmrc`) and on the local Node.
  - A throwaway harness with a fake GitHub API ran the comment, pull-request and sweep handlers through each new path. The harness isn't committed.
  - Workflow YAML parses.
  - `bash -n` passes on Bash 3.2, and the script's helpers, JSON bodies and read-back filter were tested on their own.
  - `shellcheck` and `actionlint` are not installed.
- Skipped: `scripts/setup-repo.sh` (including `--dry-run`) and `scripts/create-issues.sh` were not run. Nothing was pushed or changed on GitHub. Run `scripts/setup-repo.sh --dry-run` first to review every write.

## Wave 2

- **Issue drafts:** 23 drafts in `issues/wave-2/`, in the wave-1 format: front matter, then Why, What to build, Acceptance criteria, Files you'll probably touch, Out of scope and Hints.
  - 18 `good first issue`: 12 new keyless tools (01–12), 3 small UI issues (13–15) and 3 test-only issues (16–18). 5 `level: medium` (19–23), 2 of them tools. No new `level: hard`.
  - Every draft has `wave: 2` and starts with the bold "Read the acceptance criteria before you claim…" line.
  - No two wave-2 issues list the same file, except `server/src/tools/index.tools.ts`, which every tool issue lists with a merge-conflict note. Issues 19 and 20 also edit `ChatPage.tsx`, `MessageList.tsx` or `app.ts`, which wave-1 issues edit too, so they name the one line to change and say to rebase.
  - None of the 14 tools exists yet or is in wave 1.
- **Two-step release:**
  - `scripts/create-issues.sh [--hold] <folder>`: `--hold` creates the issues without `status: available`. Any `wave: N` label in the drafts is created if it's missing (compared case-insensitively). Every draft is checked for a title and labels before the first write. A `status: available` label written in a draft is ignored, so `--hold` always holds.
  - New `scripts/open-wave.sh <N>`: adds `status: available` to every open, unassigned `wave: N` issue and prints each one. Running it twice lists the issues as already available and changes nothing.
  - Release order: `scripts/create-issues.sh --hold issues/wave-2`, announce the time on Discord, then `scripts/open-wave.sh 2`.
- **Claim bot:**
  - `config.cjs`: `maxMergedForLevel` (`good first issue`: 0), `requireClaimNote: false` and `minClaimNoteLength: 30`.
  - `lib.cjs`: new `decideClaimGate` checks closed, already claimed, missing `status: available` and, when `requireClaimNote` is on, the note. It needs only the re-fetched issue and the comment. `decideClaim` runs the gate first, then active claim, cooldown, the level minimum and the new maximum. New helpers: `getClaimNote`, `getMaxMerged`, `needsMergedCount` and `suggestLevel`.
  - `comment.cjs`: re-fetches the issue once at the start. On `/claim`, a closed, claimed or held issue (or a missing note) gets one reply and the run stops before any other lookup. Merged PRs are counted only when the issue's level label has a minimum above 0 or a maximum, so an issue with no level label never triggers the merged-PR search. Level refusals now suggest the hardest level the student can claim.
  - Replies: "Claiming for this issue hasn't opened yet. Check Discord for the time." and "Good first issues are for students who haven't had a PR merged yet. You have N merged, so try a `level: medium` issue.", word for word. The note reply shows an example `/claim` comment.
  - `lib.test.cjs`: 6 new tests for the held issue, the good-first maximum, the note (off by default, 29 vs 30 characters, collapsed whitespace), check order, and the API calls for each early stop, using a fake `github` that records calls.
- **Docs:** `CONTRIBUTING.md` explains waves, the good-first rule and claim notes, and lists every refusal reply. `docs/claim-bot-test-plan.md` has new steps 14–16 (claiming before a wave opens, a student with a merged PR on a good first issue, `requireClaimNote` off and on), and step 2 no longer expects a deadline.
- Checks:
  - `node --test ".github/scripts/claim-bot/*.test.cjs"` passes 27 tests (was 21) on Node 26.11.1. Node 24 (`.nvmrc`) isn't installed locally; CI runs the same command on Node 24.
  - `bash -n` passes for both scripts on Bash 3.2.57. The `open-wave.sh` jq filter was tested offline with sample JSON.
  - A script checked every draft's front matter, label set, bold first line, section order and file lists, and found no overlap besides `index.tools.ts`.
  - Every API named in Hints was fetched with plain GET requests from India. The worked examples (EMI ₹21,247.04 for ₹10,00,000 at 10% over 60 months; 201 days from 2026-01-26 to 2026-08-15) were recomputed in Node.
- Skipped: no script was run (`create-issues.sh`, `open-wave.sh`, `setup-repo.sh`). Nothing was pushed, and no issue, label or comment was created on GitHub. The server and client suites weren't run because no app code changed.
- Deviations:
  - The "already claimed" reply no longer shows the holder's deadline. Showing it needs the comments lookup, which 3d says to skip on a claimed issue.
  - `open-wave.sh` skips an unassigned issue that still has `status: claimed` or `status: in review` and prints it as skipped, instead of making it claimable. That state means a claim is half-finished or was left by hand.
  - API swaps: `api.postalpincode.in` has an expired TLS certificate, so the PIN code issue uses Zippopotam.us. REST Countries now needs authentication, so that slot became a TVMaze TV show tool.
  - Issue 16 accepts `e.g.` or `for example` in schema descriptions, because open wave-1 PR #35 uses "for example".
  - rdap.org rate-limits bursts (HTTP 429), so issue 23 requires a clear "try again later" error.
- For Ankur:
  - Turn on claim notes by setting `requireClaimNote: true` in `.github/scripts/claim-bot/config.cjs` on `main`.
  - Wave-1 issue #18 "Search chats by title" is still open with `status: available`, but the search box and its test already exist (`ChatSidebar.tsx`, `ChatPage.test.tsx`). Close it before students claim it.
