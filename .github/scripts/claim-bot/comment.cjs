'use strict';

const config = require('./config.cjs');
const {
  decideClaim,
  decideRelease,
  formatIst,
  marker,
  parseCommand,
  parseMarkers,
} = require('./lib.cjs');
const { createApi } = require('./api.cjs');

function labelsOf(issue) {
  return issue.labels.map((label) => typeof label === 'string' ? label : label.name);
}

async function setIssueLabels(api, issue, add, remove) {
  const names = labelsOf(issue).filter((name) => !remove.includes(name));
  for (const name of add) if (!names.includes(name)) names.push(name);
  await api.setLabels(issue.number, names);
}

function failureMessage(decision, api, issue, config) {
  if (decision.reason === 'unavailable') {
    if (decision.assignee) {
      const deadline = decision.claim?.time
        ? formatIst(Date.parse(decision.claim.time) + config.claimHours * 3600000, config.timeZone)
        : 'until it is released';
      return `This issue is currently claimed by @${decision.assignee} ${deadline === 'until it is released' ? deadline : `until ${deadline}`}.`;
    }
    return 'This issue is not available to claim right now.';
  }
  if (decision.reason === 'active-claim') {
    return `You already have an active claim: [#${decision.issue.number}](${decision.issue.html_url}). Please finish or release it first.`;
  }
  if (decision.reason === 'cooldown') return `You can claim this issue again after ${formatIst(decision.availableAt, config.timeZone)}.`;
  return `This issue needs ${decision.required} merged pull request${decision.required === 1 ? '' : 's'}; you have ${decision.actual}. Try a good first issue.`;
}

module.exports = async function run({ github, context, core }) {
  const issue = context.payload.issue;
  const comment = context.payload.comment;
  if (!issue || issue.pull_request || comment.user?.type === 'Bot' || comment.user?.login === 'github-actions[bot]') return;
  const command = parseCommand(comment.body);
  if (!command) return;

  const api = createApi(github, context);
  const requester = comment.user.login;
  if (command === '/claim' && config.maintainers.includes(requester)) {
    await api.comment(issue.number, 'Maintainers do not need to claim issues. Use `/assign @login` to assign an approved contribution.');
    return;
  }
  const comments = await api.comments(issue.number);
  const markers = parseMarkers(comments);
  const fullIssue = await api.issue(issue.number);
  const timestamp = Date.now();

  if (command === '/unclaim') {
    const assignee = fullIssue.assignees?.[0]?.login;
    if (!assignee || !decideRelease({ assignee, requester, maintainers: config.maintainers })) {
      await api.comment(issue.number, 'Only the assignee or a maintainer can do this.');
      return;
    }
    await api.unassign(issue.number, assignee);
    await setIssueLabels(api, fullIssue, [config.labels.available], [config.labels.claimed, config.labels.inReview]);
    const reason = requester === assignee ? 'unclaimed' : 'maintainer';
    await api.comment(issue.number, `Released by @${requester}.\n\n${marker('released', { login: assignee, time: new Date(timestamp).toISOString(), reason })}`);
    return;
  }

  if (command === '/assign') {
    const targetArgument = comment.body.trim().split(/\s+/)[1];
    const target = targetArgument?.startsWith('@') ? targetArgument.slice(1) : null;
    if (!config.maintainers.includes(requester)) {
      await api.comment(issue.number, 'Only a maintainer can use `/assign @login`.');
      return;
    }
    if (!target || !/^[A-Za-z0-9-]+$/.test(target)) {
      await api.comment(issue.number, 'Use `/assign @login` with a GitHub username.');
      return;
    }
    for (const assignee of fullIssue.assignees || []) {
      if (assignee.login !== target) await api.unassign(issue.number, assignee.login);
    }
    await api.assign(issue.number, target);
    await setIssueLabels(api, fullIssue, [config.labels.claimed], [config.labels.available, config.labels.inReview]);
    const deadline = timestamp + config.claimHours * 3600000;
    await api.comment(issue.number, `Assigned to @${target} by a maintainer. Please fork, create branch \`issue-${issue.number}-<short-name>\`, and include \`Closes #${issue.number}\` in your PR.\n\nClaim deadline: ${formatIst(deadline, config.timeZone)}.\n${marker('claimed', { login: target, time: new Date(timestamp).toISOString() })}`);
    return;
  }

  const user = requester;
  const assignedIssues = await api.assignedOpenIssues(user);
  const activeClaims = assignedIssues.filter((candidate) =>
    candidate.number !== issue.number &&
    labelsOf(candidate).some((name) => [config.labels.claimed, config.labels.inReview].includes(name)));
  const mergedPrCount = await api.mergedPullCount(user);
  const decision = decideClaim({
    issue: fullIssue,
    user,
    labels: labelsOf(fullIssue),
    activeClaims,
    markers,
    mergedPrCount,
    now: timestamp,
    config,
  });
  if (!decision.ok) {
    await api.comment(issue.number, failureMessage(decision, api, issue, config));
    return;
  }

  await api.assign(issue.number, user);
  await setIssueLabels(api, fullIssue, [config.labels.claimed], [config.labels.available, config.labels.inReview]);
  await api.comment(issue.number, `Claimed by @${user} until ${formatIst(decision.deadline, config.timeZone)}. Fork the repository, create branch \`issue-${issue.number}-<short-name>\`, and include \`Closes #${issue.number}\` in your PR description.\n\n${marker('claimed', { login: user, time: new Date(timestamp).toISOString() })}`);
};
