# Claim bot manual test plan

Use a test issue labeled `status: available` and two non-maintainer GitHub accounts. Confirm the configured labels exist before starting. The bot uses only GitHub Actions and GitHub's built-in token.

1. **Claim:** As student A, comment `/claim`. Confirm A is assigned, `status: available` is replaced by `status: claimed`, and the bot posts the 48-hour deadline in IST with the branch and `Closes #N` instructions.
2. **Double claim:** As student A, try `/claim` again. Confirm the bot says the issue is not available and identifies the current holder/deadline.
3. **Second student blocked:** As student B, comment `/claim`. Confirm B cannot claim the issue while it is assigned to A.
4. **Unclaim:** As A, comment `/unclaim`. Confirm A is unassigned, the issue becomes available, and a release marker is posted. Confirm B can claim it after the cooldown is deliberately bypassed for subsequent steps, or use a separate issue.
5. **Cooldown:** On the released issue, have A immediately comment `/claim`. Confirm the bot reports when A can claim again. For testing the remaining scenarios, use a separate available issue.
6. **PR without `Closes`:** Open a PR as a student with no closing keyword/reference in its body. Confirm it receives `needs-claim` and a single request to add `Closes #<issue>`.
7. **Another student's issue:** Have A claim an issue, then open a PR as B with `Closes #N`. Confirm the bot identifies A as the claimant and closes B's PR.
8. **Timer pause:** Have A claim an issue and open a PR containing `Closes #N`. Confirm the issue changes to `status: in review`, the bot posts the pause message once, and the hourly sweep leaves it in review while the PR remains open.
9. **Expiry:** In `config.cjs`, temporarily set `claimHours` to `0.05` and `warnAfterHours` to a smaller value (for example `0.02`), then commit the test-only change to the trusted default branch. Claim a fresh available issue, wait past the configured limit, and run the sweep manually from Actions. Confirm the claim is released, the issue returns to available, and the bot posts the expired marker. Restore the normal values afterward.

Do not use a real maintainer account for student checks: maintainers are intentionally exempt from the claim workflow.
