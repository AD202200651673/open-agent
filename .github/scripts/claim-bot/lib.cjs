'use strict';

const HOUR = 60 * 60 * 1000;

function parseCommand(body = '') {
  const firstWord = body.trim().split(/\s+/, 1)[0] || '';
  return /^\/(?:claim|unclaim|assign)$/.test(firstWord) ? firstWord : null;
}

function parseClosingIssues(body = '') {
  const matches = [];
  const pattern = /\b(?:close[sd]?|fix(?:es|ed)?|resolve[sd]?)\s+#(\d+)((?:\s*(?:,|and)\s*#\d+)*)/gi;
  for (const match of body.matchAll(pattern)) {
    for (const number of match[0].matchAll(/#(\d+)/g)) matches.push(Number(number[1]));
  }
  return [...new Set(matches)];
}

function parseMarkers(comments = []) {
  const markers = [];
  for (const comment of comments) {
    if (comment.user?.login !== 'github-actions[bot]') continue;
    const pattern = /<!-- claim-bot:([a-z-]+) (\{.*?\}) -->/g;
    for (const match of comment.body?.matchAll(pattern) || []) {
      try {
        markers.push({ kind: match[1], ...JSON.parse(match[2]), comment });
      } catch {
        // Ignore malformed bot markers.
      }
    }
  }
  return markers.sort((a, b) => Date.parse(a.time || a.claimTime || 0) - Date.parse(b.time || b.claimTime || 0));
}

function getCurrentClaim(markers, assignee) {
  return [...markers].reverse().find((marker) => marker.kind === 'claimed' && marker.login === assignee) || null;
}

function getIssueLevel(labels, levels) {
  const names = labels.map((label) => typeof label === 'string' ? label : label.name);
  return Math.max(0, ...Object.entries(levels)
    .filter(([label]) => names.includes(label))
    .map(([, required]) => required));
}

function decideClaim({ issue, user, labels, activeClaims, markers, mergedPrCount, now, config }) {
  const available = labels.includes(config.labels.available);
  const claimed = labels.includes(config.labels.claimed) || labels.includes(config.labels.inReview);
  if (issue.state !== 'open' || !available || issue.assignees?.length || claimed) {
    return {
      ok: false,
      reason: 'unavailable',
      assignee: issue.assignees?.[0]?.login || null,
      claim: getCurrentClaim(markers, issue.assignees?.[0]?.login),
    };
  }
  if (activeClaims.length >= config.maxActiveClaims) {
    return { ok: false, reason: 'active-claim', issue: activeClaims[0] };
  }
  const cooldown = [...markers].reverse().find((marker) =>
    marker.kind === 'released' && marker.login === user &&
    now - Date.parse(marker.time) < config.reclaimCooldownHours * HOUR);
  if (cooldown) {
    return {
      ok: false,
      reason: 'cooldown',
      availableAt: Date.parse(cooldown.time) + config.reclaimCooldownHours * HOUR,
    };
  }
  const required = getIssueLevel(issue.labels || [], config.levels);
  if (mergedPrCount < required) return { ok: false, reason: 'level', required, actual: mergedPrCount };
  return { ok: true, deadline: now + config.claimHours * HOUR };
}

function decideRelease({ assignee, requester, maintainers }) {
  return requester === assignee || maintainers.includes(requester);
}

function decideClaimSweep({ claim, now, config }) {
  if (!claim || !Number.isFinite(Date.parse(claim.time))) return { action: 'repair' };
  const elapsed = now - Date.parse(claim.time);
  if (elapsed >= config.claimHours * HOUR) return { action: 'release' };
  if (elapsed >= config.warnAfterHours * HOUR && claim.warned !== true) return { action: 'warn' };
  return { action: 'wait', remaining: config.claimHours * HOUR - elapsed };
}

function hasCurrentHeadApproval(reviews, author, headSha, maintainers) {
  return reviews.some((review) =>
    review.state === 'APPROVED' &&
    review.commit_id === headSha &&
    review.user?.login !== author &&
    !maintainers.includes(review.user?.login));
}

function getNewestReview(reviews) {
  return [...reviews].sort((a, b) => Date.parse(b.submitted_at) - Date.parse(a.submitted_at))[0] || null;
}

function decideStaleReview({ review, lastCommitAt, now, config, warned = false }) {
  if (!review || review.state !== 'CHANGES_REQUESTED' || Date.parse(lastCommitAt) > Date.parse(review.submitted_at)) {
    return { action: 'wait' };
  }
  const deadline = Date.parse(review.submitted_at) + config.staleReviewHours * HOUR;
  const remaining = deadline - now;
  if (remaining <= 0) return { action: 'close', deadline };
  if (remaining <= config.staleReviewWarnHours * HOUR && !warned) return { action: 'warn', deadline, remaining };
  return { action: 'wait', deadline, remaining };
}

function formatIst(timestamp, timeZone) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(new Date(timestamp));
  const part = (type) => parts.find((item) => item.type === type)?.value;
  return `${part('weekday')} ${part('day')} ${part('month')}, ${part('hour')}:${part('minute')} ${part('dayPeriod').toLowerCase()} IST`;
}

function marker(kind, data) {
  return `<!-- claim-bot:${kind} ${JSON.stringify(data)} -->`;
}

module.exports = {
  HOUR,
  decideClaim,
  decideClaimSweep,
  decideRelease,
  decideStaleReview,
  formatIst,
  getCurrentClaim,
  getIssueLevel,
  getNewestReview,
  hasCurrentHeadApproval,
  marker,
  parseClosingIssues,
  parseCommand,
  parseMarkers,
};
