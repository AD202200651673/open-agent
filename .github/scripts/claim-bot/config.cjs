'use strict';

module.exports = Object.freeze({
  maintainers: ['ankurdotio'],
  claimHours: 48,
  warnAfterHours: 36,
  staleReviewHours: 48,
  staleReviewWarnHours: 12,
  reclaimCooldownHours: 48,
  maxActiveClaims: 1,
  levels: {
    'good first issue': 0,
    'level: medium': 1,
    'level: hard': 2,
  },
  timeZone: 'Asia/Kolkata',
  labels: {
    available: 'status: available',
    claimed: 'status: claimed',
    inReview: 'status: in review',
    needsClaim: 'needs-claim',
    peerApproved: 'peer-approved',
  },
});
