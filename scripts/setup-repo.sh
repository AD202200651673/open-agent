#!/usr/bin/env bash
# Applies the class labels, repository settings, and main-protection ruleset to the current repository.
# Needs only the GitHub CLI (gh, which includes --jq) and Bash 3.2 or newer.
set -euo pipefail

usage() {
  printf '%s\n' \
    'Usage: scripts/setup-repo.sh [--dry-run] [--yes]' \
    '' \
    '  --dry-run  Run every check, then print each write (method, endpoint, body) without sending it.' \
    '  --yes      Apply without asking for confirmation.'
}

dry_run=false
assume_yes=false
for arg in "$@"; do
  case "$arg" in
    --dry-run) dry_run=true ;;
    --yes | -y) assume_yes=true ;;
    -h | --help) usage; exit 0 ;;
    *) printf 'Unknown option: %s\n\n' "$arg" >&2; usage >&2; exit 2 ;;
  esac
done

fail() {
  printf 'Error: %s\n' "$*" >&2
  exit 1
}

# Escapes the characters that need it in the fixed label and branch values used below.
json_string() {
  local input=$1 output='' char index
  for ((index = 0; index < ${#input}; index++)); do
    char=${input:index:1}
    case "$char" in
      '"') output+='\"' ;;
      '\') output+='\\' ;;
      *) output+=$char ;;
    esac
  done
  printf '"%s"' "$output"
}

urlencode() {
  local input=$1 output='' char index
  for ((index = 0; index < ${#input}; index++)); do
    char=${input:index:1}
    case "$char" in
      [A-Za-z0-9._~-]) output+=$char ;;
      *) output+=$(printf '%%%02X' "'$char") ;;
    esac
  done
  printf '%s' "$output"
}

# GitHub label names are case-insensitive.
label_exists() {
  local wanted=$1 existing found=1
  shopt -s nocasematch
  while IFS= read -r existing; do
    if [[ "$existing" == "$wanted" ]]; then
      found=0
      break
    fi
  done <<<"$existing_labels"
  shopt -u nocasematch
  return "$found"
}

find_ruleset_id() {
  local ids
  ids="$(gh api --paginate "repos/$repo/rulesets?per_page=100&includes_parents=false" \
    --jq '.[] | select(.name == "main-protection") | .id')" || return 1
  printf '%s' "${ids%%$'\n'*}"
}

api_write() {
  local method=$1 endpoint=$2 body=$3 line
  if [[ "$dry_run" == true ]]; then
    printf '  [dry run] %s %s\n' "$method" "$endpoint"
    while IFS= read -r line; do
      printf '    %s\n' "$line"
    done <<<"$body"
    return 0
  fi
  gh api --method "$method" "$endpoint" -H "Accept: application/vnd.github+json" --input - >/dev/null <<<"$body"
}

IFS= read -r -d '' label_data <<'LABELS' || true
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

IFS= read -r -d '' ruleset_summary <<'JQ' || true
def yn: if . == true then "yes" else "no" end;
"  Ruleset \(.name) (ID \(.id)), enforcement: \(.enforcement)",
"  Applies to: \((.conditions.ref_name.include // []) | join(", "))\(if ((.conditions.ref_name.exclude // []) | length) > 0 then ", except \(.conditions.ref_name.exclude | join(", "))" else "" end)",
"  Can bypass: \(if ((.bypass_actors // []) | length) == 0 then "nobody" else ([.bypass_actors[] | (if .actor_type == "RepositoryRole" and .actor_id == 5 then "repository admin role" else "\(.actor_type) \(.actor_id // "")" end) + " (\(.bypass_mode))"] | join(", ")) end)",
((.rules // [])[] |
  if .type == "deletion" then "  - Deleting the branch is blocked"
  elif .type == "non_fast_forward" then "  - Force pushes are blocked"
  elif .type == "pull_request" then
    .parameters as $p |
    "  - Changes need a pull request with \($p.required_approving_review_count) approval(s); code owner review: \($p.require_code_owner_review | yn); approvals dismissed on new pushes: \($p.dismiss_stale_reviews_on_push | yn); last push must be approved by someone else: \($p.require_last_push_approval | yn); conversations must be resolved: \($p.required_review_thread_resolution | yn); merge methods: \(($p.allowed_merge_methods // ["any"]) | join(", "))"
  elif .type == "required_status_checks" then
    .parameters as $p |
    "  - Status checks must pass: \([($p.required_status_checks // [])[].context] | join(", ")); branch must be up to date: \($p.strict_required_status_checks_policy | yn)"
  else "  - \(.type)"
  end)
JQ

# Every check runs before the first write.
command -v gh >/dev/null 2>&1 || fail "Install the GitHub CLI (gh) from https://cli.github.com, then retry."
gh auth status --hostname github.com >/dev/null 2>&1 || fail "Run 'gh auth login' as the repository owner, then retry."
login="$(gh api user --jq '.login')" || fail "Could not read the signed-in GitHub user."
repo="$(gh repo view --json nameWithOwner --jq '.nameWithOwner')" ||
  fail "Could not detect the repository. Run this script inside a clone of the class repository."
[[ -n "$repo" ]] || fail "Could not detect the repository. Run this script inside a clone of the class repository."
owner="${repo%%/*}"
[[ "$owner" == "ankurdotio" ]] || fail "Expected a personal repository owned by ankurdotio; found $repo."

repo_info="$(gh repo view "$repo" --json defaultBranchRef,isPrivate,viewerPermission \
  --jq '[(.defaultBranchRef.name // ""), (.isPrivate | tostring), (.viewerPermission // "")] | join("|")')" ||
  fail "Could not read the settings of $repo."
IFS='|' read -r default_branch is_private permission <<<"$repo_info"
[[ "$permission" == "ADMIN" ]] || fail "$login has ${permission:-no} access to $repo; admin access is required."
[[ "$is_private" == "false" ]] || fail "Make $repo public before applying the class settings."
[[ -n "$default_branch" ]] || fail "$repo has no default branch yet. Push the first commit, then retry."

existing_labels="$(gh api --paginate "repos/$repo/labels?per_page=100" --jq '.[].name')" ||
  fail "Could not list the labels on $repo."
ruleset_id="$(find_ruleset_id)" || fail "Could not list the rulesets on $repo."

labels_to_create=0
labels_to_update=0
while IFS='|' read -r name color description; do
  [[ -n "$name" ]] || continue
  if label_exists "$name"; then
    labels_to_update=$((labels_to_update + 1))
  else
    labels_to_create=$((labels_to_create + 1))
  fi
done <<<"$label_data"

if [[ -n "$ruleset_id" ]]; then
  ruleset_plan="update main-protection (ID $ruleset_id)"
else
  ruleset_plan="create main-protection"
fi

printf '%s\n' \
  "Target repository: $repo (public)" \
  "Default branch:    $default_branch" \
  "Signed in as:      $login ($permission)" \
  "Labels:            $labels_to_create to create, $labels_to_update to update" \
  "Ruleset:           $ruleset_plan"

if [[ "$dry_run" == true ]]; then
  printf '\nDry run: nothing will be sent to GitHub.\n'
elif [[ "$assume_yes" != true ]]; then
  [[ -t 0 ]] || fail "No terminal to confirm on. Re-run with --yes to apply the settings to $repo."
  answer=""
  read -r -p "Apply these settings to $repo? [y/N] " answer || answer=""
  case "$answer" in
    y | Y | yes | Yes | YES) ;;
    *) printf 'Cancelled. Nothing was changed.\n'; exit 1 ;;
  esac
fi

printf '\nConfiguring labels...\n'
while IFS='|' read -r name color description; do
  [[ -n "$name" ]] || continue
  if label_exists "$name"; then
    printf '  Update label: %s\n' "$name"
    api_write PATCH "repos/$repo/labels/$(urlencode "$name")" \
      "{\"new_name\": $(json_string "$name"), \"color\": \"$color\", \"description\": $(json_string "$description")}"
  else
    printf '  Create label: %s\n' "$name"
    api_write POST "repos/$repo/labels" \
      "{\"name\": $(json_string "$name"), \"color\": \"$color\", \"description\": $(json_string "$description")}"
  fi
done <<<"$label_data"

printf '\nEnabling issues and squash-only merges...\n'
api_write PATCH "repos/$repo" '{
  "has_issues": true,
  "allow_squash_merge": true,
  "allow_merge_commit": false,
  "allow_rebase_merge": false,
  "delete_branch_on_merge": true,
  "allow_auto_merge": false
}'

printf '\nSetting the default Actions token to read-only and disabling PR approval...\n'
api_write PUT "repos/$repo/actions/permissions/workflow" '{
  "default_workflow_permissions": "read",
  "can_approve_pull_request_reviews": false
}'

printf '\nConfiguring fork pull request workflow approval...\n'
if api_write PUT "repos/$repo/actions/permissions/fork-pr-contributor-approval" '{
  "approval_policy": "first_time_contributors_new_to_github"
}'; then
  if [[ "$dry_run" != true ]]; then
    printf '  Set approval policy to first_time_contributors_new_to_github.\n'
  fi
else
  printf '%s\n' \
    '  Could not set this policy by API. Set it manually:' \
    '  Settings → Actions → General → Approval for running fork pull request workflows from contributors' \
    '  → Require approval for first-time contributors who are new to GitHub.'
fi

IFS= read -r -d '' ruleset_body <<JSON || true
{
  "name": "main-protection",
  "target": "branch",
  "enforcement": "active",
  "bypass_actors": [
    { "actor_id": 5, "actor_type": "RepositoryRole", "bypass_mode": "always" }
  ],
  "conditions": {
    "ref_name": {
      "include": [$(json_string "refs/heads/$default_branch")],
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

if [[ -n "$ruleset_id" ]]; then
  printf '\nUpdating ruleset main-protection (ID %s)...\n' "$ruleset_id"
  api_write PUT "repos/$repo/rulesets/$ruleset_id" "$ruleset_body"
else
  printf '\nCreating ruleset main-protection...\n'
  api_write POST "repos/$repo/rulesets" "$ruleset_body"
fi

printf '\nReading main-protection back from GitHub...\n'
if [[ "$dry_run" != true ]]; then
  ruleset_id="$(find_ruleset_id)" || fail "Could not list the rulesets on $repo."
  [[ -n "$ruleset_id" ]] || fail "main-protection was not found after saving it. Check Settings → Rules → Rulesets."
fi
if [[ -n "$ruleset_id" ]]; then
  if [[ "$dry_run" == true ]]; then
    printf '  Dry run: this is what the ruleset enforces now, before any change.\n'
  fi
  gh api "repos/$repo/rulesets/$ruleset_id" --jq "$ruleset_summary" || fail "Could not read ruleset $ruleset_id."
else
  printf '  main-protection does not exist yet. A real run creates it with the body printed above.\n'
fi

printf '%s\n' \
  '' \
  'Manual checklist before students join:' \
  '- Set Watch → Custom for issues and pull requests; create an email filter.' \
  '- Run docs/claim-bot-test-plan.md with a second GitHub account before releasing issues.' \
  '- Request Copilot code review manually on peer-approved, green PRs; do not enable automatic review.' \
  '- Keep the repository public so Actions minutes are free and contributions appear on student profiles.'

if [[ "$dry_run" == true ]]; then
  printf '\nDry run complete. Nothing was changed. Re-run without --dry-run to apply.\n'
else
  printf '\nRepository setup complete. Review the applied settings before inviting contributors.\n'
fi
