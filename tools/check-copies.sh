#!/usr/bin/env bash
# Text copied between skills must stay identical; run before committing.
set -euo pipefail
cd "$(dirname "$0")/.."

# copy_of <file A> <file B> <first line of the shared part (regex)>
copy_of() {
  if ! diff <(sed -n "/$3/,\$p" "$1" | tail -n +2) <(sed -n "/$3/,\$p" "$2" | tail -n +2); then
    echo "DRIFT: $1 vs $2" >&2
    return 1
  fi
}

copy_of skills/check-security/references/feature-risks.md \
        skills/code-standard/references/feature-risks.md '^## 1\. What'
echo "copies in sync"
