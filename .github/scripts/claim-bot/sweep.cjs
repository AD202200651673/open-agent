'use strict';

const config = require('./config.cjs');
const {
  decideClaimSweep,
  decideStaleReview,
  formatIst,
  getCurrentClaim,
  getNewestReview,
  hasCurrentHeadApproval,
  marker,
  parseClosingIssues,
  parseMarkers,
} = require('./lib.cjs');
const { createApi } = require('./api.cjs');

function labelNames(issue) {
  return issue.labels.map((label) => typeof label === 'string' ? label : label.name);
}

async function updateLabels(api, issueNumber, currentLabels, add, remove) {
  const names = currentLabels.filter((name) => !remove.includes(name));
  for (const name of add) if (!names.includes(name)) names.push(name);
  await api.setLabels(issueNumber, names);
}

function linkedPull(pulls, issueNumber, author) {
  return pulls.find((pull) =>
    pull.user?.login === author &&
    parseClosingIssues(pull.body || '').length === 1 &&
    parseClosingIssues(pull.body || '').includes(issueNumber));
}

function remainingText(milliseconds) {
  const minutes = Math.max(0, Math.ceil(milliseconds / 60000));
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours} hour${hours === 1 ? '' : 's'} ${remainingMinutes} minute${remainingMinutes === 1 ? '' : 's'}`;
}

async function releaseIssue(api, issue, login, now, reason) {
  await api.unassign(issue.number, login);
  await updateLabels(api, issue.number, labelNames(issue), [config.labels.available], [config.labels.claimed, config.labels.inReview]);
  await api.comment(issue.number, `The claim for this issue was released (${reason}).\n\n${marker('released', { login, time: new Date(now).toISOString(), reason })}`);
}

module.exports = async function run({ github, context, core }) {
  const api = createApi(github, context);
  const now = Date.now();
  const [issues, pulls] = await Promise.all([api.openIssues(), api.openPulls()]);

  for (const issue of issues) {
    const names = labelNames(issue);
    if (!names.includes(config.labels.claimed) && !names.includes(config.labels.inReview)) continue;
    const comments = await api.comments(issue.number);
    const markers = parseMarkers(comments);
    const assignee = issue.assignees?.[0]?.login;
    if (assignee && config.maintainers.includes(assignee)) continue;
    const claim = assignee && getCurrentClaim(markers, assignee);

    if (names.includes(config.labels.claimed)) {
      if (!assignee || !claim) {
        if (assignee) await api.unassign(issue.number, assignee);
        await updateLabels(api, issue.number, names, [config.labels.available], [config.labels.claimed, config.labels.inReview]);
        continue;
      }

      const linked = linkedPull(pulls, issue.number, assignee);
      if (linked) {
        await updateLabels(api, issue.number, names, [config.labels.inReview], [config.labels.claimed]);
        if (!markers.some((item) => item.kind === 'pr-linked' && Number(item.pull) === linked.number)) {
          await api.comment(issue.number, `⏸ Timer paused: PR #${linked.number} is in review.\n\n${marker('pr-linked', { pull: linked.number, time: new Date(now).toISOString() })}`);
        }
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
      } else if (decision.action === 'release') {
        await releaseIssue(api, issue, assignee, now, 'expired');
      } else if (decision.action === 'repair') {
        await api.unassign(issue.number, assignee);
        await updateLabels(api, issue.number, names, [config.labels.available], [config.labels.claimed, config.labels.inReview]);
      }
      continue;
    }

    const linked = assignee && linkedPull(pulls, issue.number, assignee);
    if (!linked) {
      if (assignee) await releaseIssue(api, issue, assignee, now, 'pr-closed');
      else await updateLabels(api, issue.number, names, [config.labels.available], [config.labels.claimed, config.labels.inReview]);
    }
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

    const commits = await api.commits(pull.number);
    const latestCommitAt = commits
      .map((item) => item.commit.committer?.date || item.commit.author?.date)
      .filter(Boolean)
      .sort((a, b) => Date.parse(b) - Date.parse(a))[0];
    const newestReview = getNewestReview(reviews);
    if (!latestCommitAt || !newestReview || newestReview.state !== 'CHANGES_REQUESTED') continue;

    const prComments = await api.comments(pull.number);
    const markers = parseMarkers(prComments);
    const hasWarning = markers.some((item) => item.kind === 'stale-warned' && Number(item.review) === newestReview.id);
    const stale = decideStaleReview({
      review: newestReview,
      lastCommitAt: latestCommitAt,
      now,
      config,
      warned: hasWarning,
    });
    if (stale.action === 'warn') {
      await api.comment(pull.number, `Please respond to the requested changes by ${formatIst(stale.deadline, config.timeZone)}; this PR will be closed if there are no new commits.\n\n${marker('stale-warned', { review: newestReview.id, time: new Date(now).toISOString() })}`);
    } else if (stale.action === 'close') {
      await api.comment(pull.number, `This PR is being closed because there have been no new commits after the requested changes within ${config.staleReviewHours} hours.`);
      const linkedIssues = parseClosingIssues(pull.body || '');
      if (linkedIssues.length === 1) {
        const issue = await api.issue(linkedIssues[0]);
        if (labelNames(issue).includes(config.labels.inReview) && issue.assignees?.some((item) => item.login === author)) {
          await releaseIssue(api, issue, author, now, 'stale-review');
        }
      }
      await api.closePull(pull.number);
    }
  }
  core?.info('Claim bot hourly sweep completed.');
};
