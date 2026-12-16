#!/usr/bin/env bash
set -euo pipefail

usage() {
  printf 'Usage: %s <folder>\n' "${0##*/}" >&2
  exit 2
}

[[ $# -eq 1 ]] || usage
folder=$1
[[ -d "$folder" ]] || { printf 'Not a directory: %s\n' "$folder" >&2; exit 2; }
command -v gh >/dev/null 2>&1 || { printf 'GitHub CLI (gh) is required.\n' >&2; exit 1; }
gh auth status >/dev/null

shopt -s nullglob
files=("$folder"/*.md)
[[ ${#files[@]} -gt 0 ]] || { printf 'No Markdown issue drafts found in %s\n' "$folder" >&2; exit 1; }

for file in "${files[@]}"; do
  title=$(awk '
    NR == 1 && $0 == "---" { in_front_matter = 1; next }
    in_front_matter && $0 == "---" { exit }
    in_front_matter && /^title:[[:space:]]*/ {
      sub(/^title:[[:space:]]*/, "")
      sub(/^"/, "")
      sub(/"$/, "")
      print
      exit
    }
  ' "$file")
  [[ -n "$title" ]] || { printf 'Missing title in front matter: %s\n' "$file" >&2; exit 1; }

  labels=()
  while IFS= read -r label; do
    [[ -n "$label" ]] && labels+=(--label "$label")
  done < <(awk '
    NR == 1 && $0 == "---" { in_front_matter = 1; next }
    in_front_matter && $0 == "---" { exit }
    in_front_matter && /^labels:[[:space:]]*$/ { in_labels = 1; next }
    in_labels && /^  - / {
      sub(/^  - /, "")
      sub(/^"/, "")
      sub(/"$/, "")
      print
      next
    }
    in_labels && !/^[[:space:]]*$/ { exit }
  ' "$file")
  [[ ${#labels[@]} -gt 0 ]] || { printf 'Missing labels in front matter: %s\n' "$file" >&2; exit 1; }

  open_titles=$(gh issue list --state open --search "in:title \"$title\"" --json title --jq '.[].title')
  if printf '%s\n' "$open_titles" | grep -Fqx -- "$title"; then
    printf 'Skipping existing open issue: %s\n' "$title"
    continue
  fi

  printf 'Creating issue: %s\n' "$title"
  url=$(awk '
    NR == 1 && $0 == "---" { in_front_matter = 1; next }
    in_front_matter && $0 == "---" { in_front_matter = 0; next }
    !in_front_matter { print }
  ' "$file" | gh issue create --title "$title" --label "status: available" "${labels[@]}" --body-file -)
  printf '%s\n' "$url"
done
