'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const config = require('./config.cjs');
const {
  HOUR,
  decideAssignees,
  decideClaim,
  decideClaimLimit,
  decideClaimSweep,
  decidePullClosed,
  decideStaleReview,
  getAssignedAt,
  hasCurrentHeadApproval,
  marker,
  parseClosingIssues,
  parseCommand,
  parseMarkers,
  pullStillMatches,
} = require('./lib.cjs');

const now = Date.parse('2026-12-16T12:00:00Z');

function claim(overrides = {}) {
  return decideClaim({
    issue: {
      state: 'open',
      assignees: [],
      labels: [{ name: config.labels.available }],
    },
    user: 'student',
    labels: [config.labels.available],
    activeClaims: [],
    markers: [],
    mergedPrCount: 0,
    now,
    config,
    ...overrides,
  });
}

test('claim rejects an issue that is closed, assigned, or unavailable', () => {
  assert.equal(claim({ issue: { state: 'closed', assignees: [], labels: [] } }).reason, 'unavailable');
  assert.equal(claim({ issue: { state: 'open', assignees: [{ login: 'other' }], labels: [] } }).reason, 'unavailable');
  assert.equal(claim({ labels: [] }).reason, 'unavailable');
});

test('claim rejects a student with an active claim', () => {
  const active = [{ number: 17, html_url: 'https://example.test/issues/17' }];
  assert.deepEqual(claim({ activeClaims: active }), { ok: false, reason: 'active-claim', issue: active[0] });
});

test('claim rejects a user still within the reclaim cooldown and allows the exact boundary', () => {
  const release = { kind: 'released', login: 'student', time: new Date(now - 47 * HOUR).toISOString() };
  assert.equal(claim({ markers: [release] }).reason, 'cooldown');
  const boundary = { ...release, time: new Date(now - config.reclaimCooldownHours * HOUR).toISOString() };
  assert.equal(claim({ markers: [boundary] }).ok, true);
});

test('claim enforces merged PR levels and succeeds at the required level', () => {
  const medium = {
    state: 'open',
    assignees: [],
    labels: [{ name: config.labels.available }, { name: 'level: medium' }],
  };
  assert.deepEqual(claim({ issue: medium, labels: [config.labels.available], mergedPrCount: 0 }), {
    ok: false, reason: 'level', required: 1, actual: 0,
  });
  assert.equal(claim({ issue: medium, labels: [config.labels.available], mergedPrCount: 1 }).ok, true);
  const hard = { ...medium, labels: [{ name: config.labels.available }, { name: 'level: hard' }] };
  assert.equal(claim({ issue: hard, mergedPrCount: 1 }).reason, 'level');
  assert.equal(claim({ issue: hard, mergedPrCount: 2 }).ok, true);
});

test('claim success returns a deadline based on the supplied clock', () => {
  assert.deepEqual(claim(), { ok: true, deadline: now + 48 * HOUR });
});

test('commands use the trimmed first word and ignore unrelated text', () => {
  assert.equal(parseCommand('  /claim please'), '/claim');
  assert.equal(parseCommand('/unclaim\nthanks'), '/unclaim');
  assert.equal(parseCommand('/assign @person'), '/assign');
  assert.equal(parseCommand('hello /claim'), null);
  assert.equal(parseCommand('/claiming'), null);
});

test('closing issue parser recognizes keywords, multiple issues, and ignores bare references', () => {
  assert.deepEqual(parseClosingIssues('Fixes #12'), [12]);
  assert.deepEqual(parseClosingIssues('closes #3 and #4'), [3, 4]);
  assert.deepEqual(parseClosingIssues('This relates to #5'), []);
});

test('markers from non-bot users are ignored', () => {
  const body = '<!-- claim-bot:claimed {"login":"student","time":"2026-12-16T00:00:00Z"} -->';
  assert.deepEqual(parseMarkers([{ body, user: { login: 'student' } }]), []);
  assert.equal(parseMarkers([{ body, user: { login: 'github-actions[bot]' } }])[0].kind, 'claimed');
});

test('claimed issue is warned at 36 hours and released at 48 hours', () => {
  const time = new Date(now - 0).toISOString();
  const claimMarker = { login: 'student', time };
  assert.equal(decideClaimSweep({ claim: claimMarker, now: Date.parse(time) + 36 * HOUR, config }).action, 'warn');
  assert.equal(decideClaimSweep({ claim: { ...claimMarker, warned: true }, now: Date.parse(time) + 36 * HOUR, config }).action, 'wait');
  assert.equal(decideClaimSweep({ claim: claimMarker, now: Date.parse(time) + 48 * HOUR, config }).action, 'release');
});

test('approval counts only for the current head and excludes the PR author', () => {
  const approval = (login, commit_id) => ({ state: 'APPROVED', commit_id, user: { login } });
  assert.equal(hasCurrentHeadApproval([approval('reviewer', 'old')], 'student', 'head', config.maintainers), false);
  assert.equal(hasCurrentHeadApproval([approval('student', 'head')], 'student', 'head', config.maintainers), false);
  assert.equal(hasCurrentHeadApproval([approval('reviewer', 'head')], 'student', 'head', config.maintainers), true);
  assert.equal(hasCurrentHeadApproval([approval('ankurdotio', 'head')], 'student', 'head', config.maintainers), false);
});

test('stale review is warned in the final 12 hours and closed at its deadline when the head is the reviewed commit', () => {
  const reviewedAt = now - 36 * HOUR;
  const review = { state: 'CHANGES_REQUESTED', commit_id: 'reviewed', submitted_at: new Date(reviewedAt).toISOString() };
  assert.equal(decideStaleReview({ review, headSha: 'reviewed', now, config }).action, 'warn');
  assert.equal(decideStaleReview({ review, headSha: 'reviewed', now, config, warned: true }).action, 'wait');
  assert.equal(decideStaleReview({ review, headSha: 'reviewed', now: reviewedAt + 48 * HOUR, config }).action, 'close');
});

test('stale review waits once the head SHA differs from the reviewed commit, whatever the commit date says', () => {
  const reviewedAt = now - 60 * HOUR;
  const review = { state: 'CHANGES_REQUESTED', commit_id: 'reviewed', submitted_at: new Date(reviewedAt).toISOString() };
  // This commit is dated a day before the review but was pushed after it, so it is new work.
  const oldDatedCommit = { sha: 'pushed-later', commit: { committer: { date: new Date(reviewedAt - 24 * HOUR).toISOString() } } };
  assert.equal(decideStaleReview({ review, headSha: oldDatedCommit.sha, now, config }).action, 'wait');
  assert.equal(decideStaleReview({ review: { ...review, commit_id: undefined }, headSha: 'reviewed', now, config }).action, 'wait');
  assert.equal(decideStaleReview({ review: { ...review, state: 'COMMENTED' }, headSha: 'reviewed', now, config }).action, 'wait');
});

test('a PR is closed only if its state, head SHA, and linked issue are unchanged', () => {
  const listed = { state: 'open', head: { sha: 'abc' }, body: 'Closes #7' };
  assert.equal(pullStillMatches(listed, { ...listed }), true);
  assert.equal(pullStillMatches(listed, { ...listed, state: 'closed' }), false);
  assert.equal(pullStillMatches(listed, { ...listed, head: { sha: 'def' } }), false);
  assert.equal(pullStillMatches(listed, { ...listed, body: 'Closes #8' }), false);
});

test('the active-claim recount keeps the earliest assignment no matter which run checks', () => {
  const events = {
    10: [{ id: 1, event: 'assigned', assignee: { login: 'student' }, created_at: '2026-12-16T12:00:01Z' }],
    11: [{ id: 2, event: 'assigned', assignee: { login: 'student' }, created_at: '2026-12-16T12:00:03Z' }],
  };
  const claims = [11, 10].map((number) => ({ number, ...getAssignedAt(events[number], 'student') }));
  assert.deepEqual(decideClaimLimit({ claims, max: 1 }), { keep: [10], release: [11] });
  assert.deepEqual(decideClaimLimit({ claims: [...claims].reverse(), max: 1 }), { keep: [10], release: [11] });
  assert.deepEqual(decideClaimLimit({ claims: claims.slice(0, 1), max: 1 }), { keep: [11], release: [] });
});

test('the active-claim recount treats a missing assignment as newest and ignores exempt claims', () => {
  const visible = { number: 12, assignedAt: Date.parse('2026-12-16T12:00:05Z'), eventId: 9 };
  const pending = { number: 4, ...getAssignedAt([], 'student') };
  assert.deepEqual(decideClaimLimit({ claims: [pending, visible], max: 1 }), { keep: [12], release: [4] });
  const maintainerAssigned = { number: 2, assignedAt: Date.parse('2026-12-01T00:00:00Z'), eventId: 1, exempt: true };
  assert.deepEqual(decideClaimLimit({ claims: [maintainerAssigned, visible], max: 1 }), { keep: [12], release: [] });
});

test('getAssignedAt uses the newest assignment of that student only', () => {
  const events = [
    { id: 1, event: 'assigned', assignee: { login: 'student' }, created_at: '2026-12-10T00:00:00Z' },
    { id: 2, event: 'unassigned', assignee: { login: 'student' }, created_at: '2026-12-11T00:00:00Z' },
    { id: 3, event: 'assigned', assignee: { login: 'student' }, created_at: '2026-12-16T00:00:00Z' },
    { id: 4, event: 'assigned', assignee: { login: 'other' }, created_at: '2026-12-17T00:00:00Z' },
  ];
  assert.deepEqual(getAssignedAt(events, 'student'), { assignedAt: Date.parse('2026-12-16T00:00:00Z'), eventId: 3 });
});

test('an undone claim leaves no cooldown', () => {
  const undone = { kind: 'undone', login: 'student', time: new Date(now - HOUR).toISOString() };
  assert.equal(claim({ markers: [undone] }).ok, true);
});

function userComment(id, login, body, createdAt) {
  return { id, body, user: { login }, created_at: createdAt };
}

test('with several assignees the student whose /claim is oldest stays', () => {
  const comments = [
    userComment(2, 'second', '/claim', '2026-12-16T12:00:02Z'),
    userComment(1, 'first', '/claim', '2026-12-16T12:00:01Z'),
  ];
  const assignees = [{ login: 'second' }, { login: 'first' }];
  assert.deepEqual(decideAssignees({ assignees, comments, maintainers: config.maintainers }), { keep: 'first', remove: ['second'] });
  assert.deepEqual(decideAssignees({ assignees: [{ login: 'first' }], comments, maintainers: config.maintainers }), { keep: 'first', remove: [] });
});

test('the assignee tie-break ignores requests from before the last release and never removes maintainers', () => {
  const released = marker('released', { login: 'first', time: '2026-12-16T11:00:00Z', reason: 'unclaimed' });
  const comments = [
    userComment(1, 'first', '/claim', '2026-12-16T10:00:00Z'),
    userComment(2, 'github-actions[bot]', released, '2026-12-16T11:00:00Z'),
    userComment(3, 'second', '/claim', '2026-12-16T12:00:00Z'),
    userComment(4, 'first', '/claim', '2026-12-16T12:00:05Z'),
  ];
  const assignees = [{ login: 'ankurdotio' }, { login: 'first' }, { login: 'second' }];
  assert.deepEqual(decideAssignees({ assignees, comments, maintainers: config.maintainers }), { keep: 'second', remove: ['first'] });
});

function pullRequest(number, login, body, state = 'open') {
  return { number, state, body, user: { login } };
}

test('closing a PR keeps the issue in review while another open PR by the author closes it', () => {
  const issue = { number: 7, labels: [{ name: config.labels.inReview }], assignees: [{ login: 'student' }] };
  const closed = pullRequest(20, 'student', 'Closes #7', 'closed');
  const other = pullRequest(21, 'student', 'Fixes #7');
  assert.deepEqual(decidePullClosed({ pull: closed, issue, openPulls: [other], config }), { action: 'keep', pull: other });
  assert.deepEqual(decidePullClosed({ pull: closed, issue, openPulls: [pullRequest(20, 'student', 'Closes #7')], config }), { action: 'release' });
  const unrelated = [
    pullRequest(22, 'someone-else', 'Closes #7'),
    pullRequest(23, 'student', 'Related to #7'),
    pullRequest(24, 'student', 'Closes #7 and #8'),
  ];
  assert.deepEqual(decidePullClosed({ pull: closed, issue, openPulls: unrelated, config }), { action: 'release' });
  const claimedOnly = { ...issue, labels: [{ name: config.labels.claimed }] };
  assert.deepEqual(decidePullClosed({ pull: closed, issue: claimedOnly, openPulls: [], config }), { action: 'none' });
  const otherAssignee = { ...issue, assignees: [{ login: 'other' }] };
  assert.deepEqual(decidePullClosed({ pull: closed, issue: otherAssignee, openPulls: [], config }), { action: 'none' });
});
