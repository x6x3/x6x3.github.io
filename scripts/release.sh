#!/bin/sh
set -eu
cd "$(dirname "$0")/.."

if [ -n "$(git status --porcelain)" ]; then
  echo 'Commit or stash your changes first.' >&2
  exit 1
fi

npm test
node scripts/check-links.mjs
npm run build
node scripts/check-dist.mjs
touch dist/.nojekyll

index=$(mktemp -d)
trap 'rm -rf "$index"' EXIT
export GIT_INDEX_FILE="$index/index"
git --work-tree=dist add -A
tree=$(git write-tree)
git fetch -q origin gh-pages 2>/dev/null && parent=$(git rev-parse FETCH_HEAD) || parent=
commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "Release $(git rev-parse --short HEAD)")
git push origin "$commit:refs/heads/gh-pages"
