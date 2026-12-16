#!/usr/bin/env bash
set -euo pipefail

if ! command -v gh >/dev/null 2>&1; then
  echo "Install the GitHub CLI (gh) before running this script." >&2
  exit 1
fi
if ! gh auth status >/dev/null 2>&1; then
  echo "Run 'gh auth login' as the repository owner, then retry." >&2
  exit 1
fi

repo="$(gh repo view --json nameWithOwner --jq '.nameWithOwner')"
owner="${repo%%/*}"
default_branch="$(gh repo view --json defaultBranchRef --jq '.defaultBranchRef.name')"
is_private="$(gh repo view --json isPrivate --jq '.isPrivate')"

if [[ "$owner" != "ankurdotio" ]]; then
  echo "Expected a personal repository owned by ankurdotio; found $repo." >&2
  exit 1
fi
if [[ "$is_private" == "true" ]]; then
  echo "Make the repository public before applying the class settings." >&2
  exit 1
fi

echo "Configuring labels on $repo..."
while IFS='|' read -r name color description; do
  [[ -n "$name" ]] || continue
  echo "  Create or update label: $name"
  gh label create "$name" --repo "$repo" --color "$color" --description "$description" --force
done <<'LABELS'
status: available|0E8A16|Ready to claim: comment /claim
status: claimed|FBCA04|Locked to the assignee for 48 hours
status: in review|1D76DB|PR open, timer paused
good first issue|7057FF|Level 0: start here
level: medium|D93F0B|Needs 1 merged PR
level: hard|B60205|Needs 2 merged PRs
area: tools|C5DEF5|Tool work
area: backend|C5DEF5|Backend work
area: frontend|C5DEF5|Frontend work
area: devops|C5DEF5|DevOps work
type: feature|A2EEEF|Feature request
type: bug|D73A4A|Bug report
proposal|BFD4F2|Student proposal, waiting for approval
needs-claim|E99695|PR isn't linked to an issue claimed by its author
peer-approved|0E8A16|Approved by a peer on the latest commit
LABELS

echo "Enabling issues and squash-only merges..."
gh api --method PATCH "repos/$repo" \
  -F has_issues=true \
  -F allow_squash_merge=true \
  -F allow_merge_commit=false \
  -F allow_rebase_merge=false \
  -F delete_branch_on_merge=true \
  -F allow_auto_merge=false >/dev/null

echo "Setting the default Actions token to read-only and disabling PR approval..."
gh api --method PUT "repos/$repo/actions/permissions/workflow" \
  -H "Accept: application/vnd.github+json" \
  -f default_workflow_permissions=read \
  -F can_approve_pull_request_reviews=false >/dev/null

echo "Configuring fork pull request workflow approval..."
if gh api --method PUT "repos/$repo/actions/permissions/fork-pr-contributor-approval" \
  -H "Accept: application/vnd.github+json" \
  -f approval_policy=first_time_contributors_new_to_github >/dev/null; then
  echo "  Set approval policy to first_time_contributors_new_to_github."
else
  echo "  Could not set this policy by API. Set it manually:"
  echo "  Settings → Actions → General → Approval for running fork pull request workflows from contributors"
  echo "  → Require approval for first-time contributors who are new to GitHub."
fi

echo "Finding the main-protection ruleset..."
ruleset_id="$(gh api --paginate --slurp "repos/$repo/rulesets?per_page=100" \
  --jq '[.[][] | select(.name == "main-protection") | .id][0] // empty')"
method=POST
endpoint="repos/$repo/rulesets"
if [[ -n "$ruleset_id" ]]; then
  method=PUT
  endpoint="repos/$repo/rulesets/$ruleset_id"
  echo "Updating ruleset main-protection (ID $ruleset_id)..."
else
  echo "Creating ruleset main-protection..."
fi

gh api --method "$method" "$endpoint" \
  -H "Accept: application/vnd.github+json" \
  --input - <<JSON
{
  "name": "main-protection",
  "target": "branch",
  "enforcement": "active",
  "bypass_actors": [
    { "actor_id": 5, "actor_type": "RepositoryRole", "bypass_mode": "always" }
  ],
  "conditions": {
    "ref_name": {
      "include": ["refs/heads/$default_branch"],
      "exclude": []
    }
  },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    {
      "type": "pull_request",
      "parameters": {
        "dismiss_stale_reviews_on_push": true,
        "require_code_owner_review": true,
        "require_last_push_approval": false,
        "required_approving_review_count": 1,
        "required_review_thread_resolution": false,
        "allowed_merge_methods": ["squash"],
        "dismissal_restriction": { "enabled": false, "allowed_actors": [] }
      }
    },
    {
      "type": "required_status_checks",
      "parameters": {
        "do_not_enforce_on_create": false,
        "required_status_checks": [{ "context": "ci" }],
        "strict_required_status_checks_policy": true
      }
    }
  ]
}
JSON

cat <<'CHECKLIST'

Manual checklist before students join:
- Set Watch → Custom for issues and pull requests; create an email filter.
- Run docs/claim-bot-test-plan.md with a second GitHub account before releasing issues.
- Request Copilot code review manually on peer-approved, green PRs; do not enable automatic review.
- Keep the repository public so Actions minutes are free and contributions appear on student profiles.
CHECKLIST

echo "Repository setup complete. Review the applied settings before inviting contributors."
