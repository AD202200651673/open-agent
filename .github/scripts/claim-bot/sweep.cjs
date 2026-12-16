'use strict';

const config = require('./config.cjs');
const {
  decideAssignees,
  decideClaimLimit,
  decideClaimSweep,
  decidePullClosed,
  decideStaleReview,
  findLinkedPull,
  formatAssigneeFix,
  formatIst,
  getAssignedAt,
  getCurrentClaim,
  getNewestReview,
  hasCurrentHeadApproval,
  labelNames,
  marker,
  parseClosingIssues,
  parseMarkers,
  pullStillMatches,
} = require('./lib.cjs');
const { createApi } = require('./api.cjs');

const claimLabels = [config.labels.claimed, config.labels.inReview];

async function updateLabels(api, issueNumber, currentLabels, add, remove) {
  const names = currentLabels.filter((name) => !remove.includes(name));
  for (const name of add) if (!names.includes(name)) names.push(name);
  await api.setLabels(issueNumber, names);
}

function remainingText(milliseconds) {
  const minutes = Math.max(0, Math.ceil(milliseconds / 60000));
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours} hour${hours === 1 ? '' : 's'} ${remainingMinutes} minute${remainingMinutes === 1 ? '' : 's'}`;
}

async function releaseIssue(api, issue, login, now, reason) {
  await api.unassign(issue.number, login);
  await updateLabels(api, issue.number, labelNames(issue), [config.labels.available], claimLabels);
  await api.comment(issue.number, `The claim for this issue was released (${reason}).\n\n${marker('released', { login, time: new Date(now).toISOString(), reason })}`);
}

async function undoExtraClaim(api, issue, login, keptNumber, now) {
  await api.unassign(issue.number, login);
  await updateLabels(api, issue.number, labelNames(issue), [config.labels.available], claimLabels);
  await api.comment(issue.number, `@${login}, you held more than ${config.maxActiveClaims} claimed or in-review issue${config.maxActiveClaims === 1 ? '' : 's'}. I kept #${keptNumber}, which you were assigned first, and released this newer claim. There is no cooldown for this issue.\n\n${marker('undone', { login, time: new Date(now).toISOString(), reason: 'active-claim' })}`);
}

module.exports = async function run({ github, context, core }) {
  const api = createApi(github, context);
  const now = Date.now();
  const [issues, pulls] = await Promise.all([api.openIssues(), api.openPulls()]);
  const held = [];
  const releasedNumbers = new Set();

  for (const issue of issues) {
    const names = labelNames(issue);
    if (!names.includes(config.labels.claimed) && !names.includes(config.labels.inReview)) continue;
    if (issue.assignees?.some((item) => config.maintainers.includes(item.login))) continue;
    const comments = await api.comments(issue.number);
    const markers = parseMarkers(comments);
    let assignee = issue.assignees?.[0]?.login;
    if (issue.assignees?.length > 1) {
      const { keep, remove } = decideAssignees({ assignees: issue.assignees, comments, maintainers: config.maintainers });
      for (const login of remove) await api.unassign(issue.number, login);
      await api.comment(issue.number, formatAssigneeFix(keep, remove));
      assignee = keep;
    }
    const claim = assignee && getCurrentClaim(markers, assignee);

    if (names.includes(config.labels.claimed)) {
      if (!assignee || !claim) {
        if (assignee) await api.unassign(issue.number, assignee);
        await updateLabels(api, issue.number, names, [config.labels.available], claimLabels);
        continue;
      }

      const linked = findLinkedPull(pulls, issue.number, assignee);
      if (linked) {
        await updateLabels(api, issue.number, names, [config.labels.inReview], [config.labels.claimed]);
        if (!markers.some((item) => item.kind === 'pr-linked' && Number(item.pull) === linked.number)) {
          await api.comment(issue.number, `⏸ Timer paused: PR #${linked.number} is in review.\n\n${marker('pr-linked', { pull: linked.number, time: new Date(now).toISOString() })}`);
        }
        held.push({ issue, login: assignee, claim });
        continue;
      }

      const claimTime = claim.time;
      const hasWarning = markers.some((item) =>
        item.kind === 'warned' && item.login === assignee && item.claimTime === claimTime);
      const decision = decideClaimSweep({
        claim: { ...claim, warned: hasWarning },
        now,
        config,
      });
      if (decision.action === 'warn') {
        const remaining = config.claimHours * 3600000 - (now - Date.parse(claim.time));
        await api.comment(issue.number, `Reminder: your claim expires in ${remainingText(remaining)}. Please open a PR with \`Closes #${issue.number}\` before ${formatIst(Date.parse(claim.time) + config.claimHours * 3600000, config.timeZone)}.\n\n${marker('warned', { login: assignee, claimTime, time: new Date(now).toISOString() })}`);
        held.push({ issue, login: assignee, claim });
      } else if (decision.action === 'release') {
        await releaseIssue(api, issue, assignee, now, 'expired');
      } else if (decision.action === 'repair') {
        await api.unassign(issue.number, assignee);
        await updateLabels(api, issue.number, names, [config.labels.available], claimLabels);
      } else {
        held.push({ issue, login: assignee, claim });
      }
      continue;
    }

    const linked = assignee && findLinkedPull(pulls, issue.number, assignee);
    if (!linked) {
      if (assignee) await releaseIssue(api, issue, assignee, now, 'pr-closed');
      else await updateLabels(api, issue.number, names, [config.labels.available], claimLabels);
      continue;
    }
    held.push({ issue, login: assignee, claim });
  }

  for (const pull of pulls) {
    const author = pull.user?.login;
    if (!author || config.maintainers.includes(author)) continue;

    const reviews = await api.reviews(pull.number);
    const approved = hasCurrentHeadApproval(reviews, author, pull.head.sha, config.maintainers);
    if (approved) {
      if (!labelNames(pull).includes(config.labels.peerApproved)) await api.addLabel(pull.number, config.labels.peerApproved);
    } else {
      await api.removeLabel(pull.number, config.labels.peerApproved);
    }

    const newestReview = getNewestReview(reviews);
    if (!newestReview || newestReview.state !== 'CHANGES_REQUESTED') continue;

    const prComments = await api.comments(pull.number);
    const markers = parseMarkers(prComments);
    const hasWarning = markers.some((item) => item.kind === 'stale-warned' && Number(item.review) === newestReview.id);
    const stale = decideStaleReview({
      review: newestReview,
      headSha: pull.head.sha,
      now,
      config,
      warned: hasWarning,
    });
    if (stale.action === 'warn') {
      await api.comment(pull.number, `Please respond to the requested changes by ${formatIst(stale.deadline, config.timeZone)}; this PR will be closed if there are no new commits.\n\n${marker('stale-warned', { review: newestReview.id, time: new Date(now).toISOString() })}`);
    } else if (stale.action === 'close') {
      const fresh = await api.pull(pull.number);
      if (!pullStillMatches(pull, fresh)) {
        core?.info(`Skipped closing PR #${pull.number}: its state, head commit, or linked issue changed during the sweep.`);
        continue;
      }
      await api.comment(pull.number, `This PR is being closed because there have been no new commits after the requested changes within ${config.staleReviewHours} hours.`);
      await api.closePull(pull.number);

      // Closing with GITHUB_TOKEN does not trigger the pull-request workflow, so handle the linked issue here.
      const linkedIssues = parseClosingIssues(fresh.body || '');
      if (linkedIssues.length !== 1) continue;
      const issue = await api.issue(linkedIssues[0]);
      const decision = decidePullClosed({ pull: fresh, issue, openPulls: await api.openPulls(), config });
      if (decision.action === 'release') {
        await releaseIssue(api, issue, author, now, 'stale-review');
        releasedNumbers.add(issue.number);
      } else if (decision.action === 'keep') {
        await api.comment(issue.number, `PR #${pull.number} was closed after the requested changes went unanswered. ⏸ The timer stays paused because PR #${decision.pull.number} is still open for this issue.`);
      }
    }
  }

  const heldByStudent = new Map();
  for (const entry of held) {
    if (releasedNumbers.has(entry.issue.number)) continue;
    heldByStudent.set(entry.login, [...(heldByStudent.get(entry.login) || []), entry]);
  }
  for (const [login, entries] of heldByStudent) {
    if (entries.length <= config.maxActiveClaims) continue;
    const claims = [];
    for (const entry of entries) {
      claims.push({
        number: entry.issue.number,
        exempt: config.maintainers.includes(entry.claim?.by),
        ...getAssignedAt(await api.events(entry.issue.number), login),
      });
    }
    const limit = decideClaimLimit({ claims, max: config.maxActiveClaims });
    for (const number of limit.release) {
      const fresh = await api.issue(number);
      const stillHeld = fresh.state === 'open' &&
        fresh.assignees?.some((item) => item.login === login) &&
        labelNames(fresh).some((name) => claimLabels.includes(name));
      if (stillHeld) await undoExtraClaim(api, fresh, login, limit.keep[0], now);
    }
  }
  core?.info('Claim bot hourly sweep completed.');
};
