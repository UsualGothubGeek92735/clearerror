#!/usr/bin/env bash
#
# Manual release: package the VSIX, tag the current commit and publish a
# GitHub release with detailed notes.
#
# Bump package.json's version first (node scripts/set-version.js X.Y.Z) and
# commit it. Every push to main is also released automatically by
# .github/workflows/auto-release.yml, so this script is for manual overrides.
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ -n "$(git status --porcelain)" ]]; then
  echo "error: working tree is dirty. Commit (or stash) your changes first." >&2
  exit 1
fi

version="$(node -p "require('./package.json').version")"
tag="v$version"

if git rev-parse "$tag" >/dev/null 2>&1; then
  echo "error: tag $tag already exists. Bump the version first: node scripts/set-version.js X.Y.Z" >&2
  exit 1
fi

echo "==> Testing"
npm test

echo "==> Packaging"
node scripts/package-vsix.js

echo "==> Tagging and pushing $tag"
git tag -a "$tag" -m "ClearError $tag"
git push origin "$tag"

echo "==> Writing release notes"
mkdir -p dist
node scripts/release-notes.js "$tag" > "dist/RELEASE_NOTES_$tag.md"

echo "==> Publishing the GitHub release"
gh release create "$tag" \
  --title "ClearError $tag" \
  --notes-file "dist/RELEASE_NOTES_$tag.md" \
  "dist/clearerror-$version.vsix"

echo "Done: $tag released with dist/clearerror-$version.vsix."
