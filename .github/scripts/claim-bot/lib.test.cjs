'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const config = require('./config.cjs');
const {
  HOUR,
  decideClaim,
  decideClaimSweep,
  decideStaleReview,
  hasCurrentHeadApproval,
  parseClosingIssues,
  parseCommand,
  parseMarkers,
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

test('stale review is warned in the final 12 hours and closed at its deadline', () => {
  const reviewedAt = now - 36 * HOUR;
  const review = { state: 'CHANGES_REQUESTED', submitted_at: new Date(reviewedAt).toISOString() };
  const lastCommitAt = new Date(reviewedAt - HOUR).toISOString();
  assert.equal(decideStaleReview({ review, lastCommitAt, now, config }).action, 'warn');
  assert.equal(decideStaleReview({ review, lastCommitAt, now: reviewedAt + 48 * HOUR, config }).action, 'close');
  assert.equal(decideStaleReview({ review, lastCommitAt: new Date(reviewedAt + 1).toISOString(), now, config }).action, 'wait');
});
