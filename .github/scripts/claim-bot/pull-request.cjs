'use strict';

const config = require('./config.cjs');
const { decidePullClosed, labelNames, marker, parseClosingIssues, parseMarkers } = require('./lib.cjs');
const { createApi } = require('./api.cjs');

async function updateLabels(api, issueNumber, currentLabels, add, remove) {
  const names = currentLabels.filter((name) => !remove.includes(name));
  for (const name of add) if (!names.includes(name)) names.push(name);
  await api.setLabels(issueNumber, names);
}

async function markNeedsClaim(api, pull, message, markerKind = 'no-link') {
  if (markerKind === null) {
    await api.addLabel(pull.number, config.labels.needsClaim);
    await api.comment(pull.number, message);
    return;
  }
  const comments = await api.comments(pull.number);
  const markers = parseMarkers(comments);
  await api.addLabel(pull.number, config.labels.needsClaim);
  if (!markers.some((item) => item.kind === markerKind)) {
    const hiddenMarker = markerKind === 'no-link' ? `\n\n${marker('no-link', { time: new Date().toISOString() })}` : '';
    await api.comment(pull.number, `${message}${hiddenMarker}`);
  }
}

module.exports = async function run({ github, context }) {
  const pull = context.payload.pull_request;
  const author = pull.user?.login;
  if (!pull || !author || config.maintainers.includes(author)) return;
  const action = context.payload.action;
  if (!['opened', 'edited', 'reopened', 'closed'].includes(action)) return;
  if (action === 'edited' && !context.payload.changes?.body) return;

  const api = createApi(github, context);
  const linkedIssues = parseClosingIssues(pull.body || '');
  if (action === 'closed') {
    if (pull.merged) {
      for (const number of linkedIssues) {
        const linked = await api.issue(number);
        await updateLabels(api, number, labelNames(linked), [], [
          config.labels.available,
          config.labels.claimed,
          config.labels.inReview,
        ]);
      }
      return;
    }
    if (linkedIssues.length !== 1) return;
    const linked = await api.issue(linkedIssues[0]);
    const decision = decidePullClosed({ pull, issue: linked, openPulls: await api.openPulls(), config });
    if (decision.action === 'keep') {
      await api.comment(linked.number, `PR #${pull.number} was closed without merging. ⏸ The timer stays paused because PR #${decision.pull.number} is still open for this issue.`);
    } else if (decision.action === 'release') {
      await api.unassign(linked.number, author);
      await updateLabels(api, linked.number, labelNames(linked), [config.labels.available], [config.labels.claimed, config.labels.inReview]);
      await api.comment(linked.number, `PR #${pull.number} was closed without merging; the issue is available again.\n\n${marker('released', { login: author, time: new Date().toISOString(), reason: 'pr-closed' })}`);
    }
    return;
  }

  if (linkedIssues.length !== 1) {
    await markNeedsClaim(
      api,
      pull,
      linkedIssues.length === 0
        ? 'Please add a closing reference such as `Closes #<issue>` to the PR description.'
        : 'Please link exactly one issue per PR using a closing reference such as `Closes #<issue>`.',
    );
    return;
  }

  const linked = await api.issue(linkedIssues[0]);
  const names = labelNames(linked);
  const assignedToAuthor = linked.assignees?.some((item) => item.login === author);
  if (assignedToAuthor && (names.includes(config.labels.claimed) || names.includes(config.labels.inReview))) {
    const comments = await api.comments(linked.number);
    const markers = parseMarkers(comments);
    await updateLabels(api, pull.number, labelNames(pull), [], [config.labels.needsClaim]);
    await updateLabels(api, linked.number, names, [config.labels.inReview], [config.labels.claimed]);
    if (!markers.some((item) => item.kind === 'pr-linked' && Number(item.pull) === pull.number)) {
      await api.comment(linked.number, `⏸ Timer paused: PR #${pull.number} is in review.\n\n${marker('pr-linked', { pull: pull.number, time: new Date().toISOString() })}`);
    }
    return;
  }

  if (linked.assignees?.length && !assignedToAuthor &&
      (names.includes(config.labels.claimed) || names.includes(config.labels.inReview))) {
    await api.comment(pull.number, `This issue is claimed by @${linked.assignees[0].login}. Please work on an issue assigned to you.`);
    await api.closePull(pull.number);
    return;
  }

  await markNeedsClaim(
    api,
    pull,
    `Issue #${linked.number} is not claimed by you. Please comment \`/claim\` on it, then edit this PR description to rerun the check.`,
    null,
  );
};
