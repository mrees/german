#!/bin/bash
# SpeakGerman — Push to GitHub
# Pushes this folder to github.com/mrees/german.
# No access key is stored here. Sign in once with the GitHub CLI (`gh auth login`)
# or let macOS Keychain remember your GitHub sign-in.

set -e

GITHUB_USER="mrees"
REPO="german"

echo "Pushing SpeakGerman to github.com/$GITHUB_USER/$REPO …"

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

if [ ! -d ".git" ]; then
  git init
  git branch -M main
fi

git remote remove origin 2>/dev/null || true
git remote add origin "https://github.com/$GITHUB_USER/$REPO.git"

git add -A
git commit -m "Update SpeakGerman app" || echo "Nothing new to commit."

git pull --rebase origin main || true
git push -u origin main

echo ""
echo "Done. Your app is at: https://github.com/$GITHUB_USER/$REPO"
