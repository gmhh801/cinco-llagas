#!/usr/bin/env bash
set -euo pipefail

# Compila la PWA en dist-web/ y la publica en la rama gh-pages (GitHub Pages)
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

npm run build

TMP_WORKTREE="$(mktemp -d)"
cleanup() {
  git worktree remove --force "$TMP_WORKTREE" 2>/dev/null || rm -rf "$TMP_WORKTREE"
}
trap cleanup EXIT

if git show-ref --verify --quiet refs/heads/gh-pages; then
  git worktree add "$TMP_WORKTREE" gh-pages
else
  git worktree add --orphan -b gh-pages "$TMP_WORKTREE"
fi

rm -rf "$TMP_WORKTREE"/*
cp -a dist-web/. "$TMP_WORKTREE"/
touch "$TMP_WORKTREE/.nojekyll"

cd "$TMP_WORKTREE"
git add -A
if ! git diff --cached --quiet; then
  git commit -m "Despliegue PWA en GitHub Pages"
fi
git push -u origin gh-pages --force
echo "PWA publicada en https://gmhh801.github.io/cinco-llagas/"
