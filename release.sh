#!/usr/bin/env bash
# Versions the package from its changesets, tags it and creates a GitHub release.
# The release starts .github/workflows/publish.yml, which publishes to npm.
set -euo pipefail
cd "$(dirname "$0")"

BRANCH="main"
PACKAGE_DIR="packages/advance-data-grid"

fail() {
  echo "release: $*" >&2
  exit 1
}
version_of() { node -p "require('./$PACKAGE_DIR/package.json').version"; }

[ "$(git branch --show-current)" = "$BRANCH" ] || fail "switch to $BRANCH first"
[ -z "$(git status --porcelain)" ] || fail "commit or stash your changes first"
gh auth status >/dev/null 2>&1 || fail "sign in with 'gh auth login' first"
git fetch --quiet --tags origin "$BRANCH"
[ -z "$(git rev-list "HEAD..origin/$BRANCH")" ] || fail "pull $BRANCH first"

# only what the version bump writes, so edits made meanwhile stay out of the release
RELEASE_FILES=(.changeset package-lock.json "$PACKAGE_DIR/package.json" "$PACKAGE_DIR/CHANGELOG.md")
undo() {
  git restore --quiet --staged --worktree -- .changeset package-lock.json "$PACKAGE_DIR/package.json"
  git restore --quiet --staged --worktree -- "$PACKAGE_DIR/CHANGELOG.md" 2>/dev/null ||
    rm -f "$PACKAGE_DIR/CHANGELOG.md"
}

if [ -n "$(find .changeset -name '*.md' ! -name README.md)" ]; then
  npm run version-packages </dev/null || { undo; fail "could not set the version"; }
fi
VERSION="$(version_of)"

if gh release view "$VERSION" >/dev/null 2>&1; then
  undo
  fail "$VERSION is already released; add a changeset with 'npm run changeset'"
fi

git --no-pager diff --stat -- "$PACKAGE_DIR/package.json"
read -r -p "Release $VERSION and publish it to npm? [y/N] " answer || answer=""
if [ "$answer" != "y" ] && [ "$answer" != "Y" ]; then
  undo
  fail "cancelled, nothing was pushed"
fi

if [ -n "$(git status --porcelain -- "${RELEASE_FILES[@]}")" ]; then
  git add -A -- "${RELEASE_FILES[@]}"
  git commit --quiet -m "Release $VERSION"
fi
git rev-parse --quiet --verify "refs/tags/$VERSION" >/dev/null ||
  git tag -a "$VERSION" -m "Release $VERSION"
git push --atomic origin "$BRANCH" "$VERSION"

NOTES="$(mktemp)"
trap 'rm -f "$NOTES"' EXIT
awk -v heading="## $VERSION" '
  $0 == heading { on = 1; next }
  on && /^## / { exit }
  on
' "$PACKAGE_DIR/CHANGELOG.md" >"$NOTES"

if [[ "$VERSION" == *-* ]]; then
  gh release create "$VERSION" --title "Release $VERSION" --notes-file "$NOTES" --verify-tag --prerelease
else
  gh release create "$VERSION" --title "Release $VERSION" --notes-file "$NOTES" --verify-tag
fi
echo "Publishing: follow it with 'gh run list --workflow publish.yml'"
