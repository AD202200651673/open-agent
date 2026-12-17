#!/usr/bin/env bash
# Opens claiming for a wave: adds 'status: available' to every open, unassigned issue labelled 'wave: N'.
# Safe to run twice: an issue that already has the label is only listed again.
# Needs only the GitHub CLI (gh) and Bash 3.2 or newer.
set -euo pipefail

available_label='status: available'
number_pattern='^[1-9][0-9]*$'

usage() {
  printf 'Usage: %s <wave-number>\n' "${0##*/}" >&2
  exit 2
}

[[ $# -eq 1 && "$1" =~ $number_pattern ]] || usage
wave_label="wave: $1"
command -v gh >/dev/null 2>&1 || { printf 'GitHub CLI (gh) is required.\n' >&2; exit 1; }
gh auth status >/dev/null

# Listing by label reads the issues directly, so a just-created issue is not missed the way search can miss it.
rows=$(gh issue list --state open --label "$wave_label" --limit 1000 \
  --json number,title,url,assignees,labels \
  --jq '.[] | select((.assignees | length) == 0)
    | [.number, ([.labels[].name] | join(",")), .url, .title] | @tsv')

opened=0
already=0
skipped=0
while IFS=$'\t' read -r number labels url title; do
  [[ -n "$number" ]] || continue
  case ",$labels," in
    *",$available_label,"*)
      printf 'Already available #%s %s %s\n' "$number" "$title" "$url"
      already=$((already + 1))
      ;;
    *",status: claimed,"* | *",status: in review,"*)
      printf 'Skipped #%s (has a claimed or in-review label but no assignee) %s %s\n' "$number" "$title" "$url"
      skipped=$((skipped + 1))
      ;;
    *)
      gh issue edit "$number" --add-label "$available_label" >/dev/null </dev/null
      printf 'Opened #%s %s %s\n' "$number" "$title" "$url"
      opened=$((opened + 1))
      ;;
  esac
done <<<"$rows"

if [[ $((opened + already + skipped)) -eq 0 ]]; then
  printf "No open, unassigned issues are labelled '%s'.\n" "$wave_label"
else
  printf "%s: %d opened, %d already available, %d skipped.\n" "$wave_label" "$opened" "$already" "$skipped"
fi
