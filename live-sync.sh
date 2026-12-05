#!/usr/bin/env bash
# NYPO 2026 Live Two-Developer Synchronization Script
# Usage: ./live-sync.sh a   (for Person A on branch dev-a)
#        ./live-sync.sh b   (for Person B on branch dev-b)
#
# Safety guarantees:
# - Never uses `git add -A`
# - Never force-pushes
# - Stages strictly owned files only
# - Updates partner worktree (.partner-code/) in detached mode
# - Detects accidental edits inside .partner-code/ before updating

set -u

ROLE="${1:-}"
INTERVAL=20
PARTNER_DIR=".partner-code"

if [[ "$ROLE" != "a" && "$ROLE" != "b" ]]; then
  echo "Usage: ./live-sync.sh <a|b>"
  exit 1
fi

if [[ "$ROLE" == "a" ]]; then
  MY_BRANCH="dev-a"
  PARTNER_BRANCH="dev-b"
  OWNED_FILES=("index.html" "styles.css" "js/ui.js" "assets" "STATE-A.md")
else
  MY_BRANCH="dev-b"
  PARTNER_BRANCH="dev-a"
  OWNED_FILES=("js/config.js" "js/state.js" "js/engine.js" "supabase/functions/ai-proxy" "supabase/ai-budget.sql" "STATE-B.md")
fi

RUNNING=1
trap 'echo ""; echo "[live-sync] Caught stop signal. Exiting safely."; RUNNING=0' INT TERM

CURRENT_BRANCH="$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "")"
if [[ "$CURRENT_BRANCH" != "$MY_BRANCH" ]]; then
  echo "[live-sync] Error: Expected branch '$MY_BRANCH', but currently on '$CURRENT_BRANCH'."
  echo "Run: git checkout $MY_BRANCH"
  exit 1
fi

cd "$(git rev-parse --show-toplevel)" || exit 1

# One sync process per worktree. Never remove a pre-existing lock automatically.
SYNC_LOCK="$(git rev-parse --git-path nypo-sync.lock)"
if ! mkdir "$SYNC_LOCK" 2>/dev/null; then
  echo "[live-sync] Another sync process or stale sync lock exists. Stop and inspect it manually."
  exit 1
fi
trap 'rmdir "$SYNC_LOCK" 2>/dev/null || true' EXIT

if ! git remote get-url origin >/dev/null 2>&1; then
  echo "[live-sync] Warning: No 'origin' remote configured. Local commits will still run, push/fetch skipped."
fi

echo "[live-sync] Started for Person ${ROLE^^} on '$MY_BRANCH' (partner: '$PARTNER_BRANCH', interval: ${INTERVAL}s)"
echo "[live-sync] Press Ctrl+C to stop safely."

while [[ "$RUNNING" -eq 1 ]]; do
  # Stop if the developer switches branches or starts an integration operation.
  if [[ "$(git branch --show-current)" != "$MY_BRANCH" ]] ||
     [[ -f "$(git rev-parse --git-path MERGE_HEAD)" ]] ||
     [[ -d "$(git rev-parse --git-path rebase-merge)" ]] ||
     [[ -d "$(git rev-parse --git-path rebase-apply)" ]]; then
    echo "[live-sync] Branch/integration state changed. Stopping safely."
    exit 1
  fi
  # 1. Stage strictly owned files that exist
  STAGED_ANY=0
  STAGE_FAILED=0
  ACTIVE_FILES=()
  for file in "${OWNED_FILES[@]}"; do
    if [[ -e "$file" ]] || git ls-files --error-unmatch -- "$file" >/dev/null 2>&1; then
      ACTIVE_FILES+=("$file")
      if git add -- "$file" 2>/dev/null; then STAGED_ANY=1; else STAGE_FAILED=1; fi
    fi
  done

  if [[ "$STAGE_FAILED" -eq 1 ]]; then
    echo "[live-sync] Staging failed (possibly another Git operation). Stopping without committing."
    exit 1
  fi
  [[ "$RUNNING" -eq 0 ]] && break

  # 2. Commit owned changes if staged diff is non-empty
  if [[ "$STAGED_ANY" -eq 1 ]] && ! git diff --cached --quiet -- "${OWNED_FILES[@]}"; then
    STAMP="$(date -u +%H:%M:%S)"
    if git commit --only -m "sync(${MY_BRANCH}): auto-save owned files at ${STAMP} UTC" -- "${ACTIVE_FILES[@]}" >/dev/null 2>&1; then
      echo "[$(date +%H:%M:%S)] Committed ${MY_BRANCH} changes."
    else
      echo "[$(date +%H:%M:%S)] Warning: Commit failed."
    fi
  fi

  # 3. Push own branch & fetch partner branch (never force push)
  [[ "$RUNNING" -eq 0 ]] && break
  if git remote get-url origin >/dev/null 2>&1; then
    if ! git push origin "$MY_BRANCH" >/dev/null 2>&1; then
      echo "[$(date +%H:%M:%S)] Warning: Push to origin/$MY_BRANCH failed (will retry)."
    fi

    if git fetch origin "$PARTNER_BRANCH:refs/remotes/origin/$PARTNER_BRANCH" >/dev/null 2>&1; then
      if [[ -f "$PARTNER_DIR/.git" ]] &&
         [[ "$(git -C "$PARTNER_DIR" rev-parse --show-prefix 2>/dev/null)" == "" ]]; then
        # Check for accidental edits inside partner worktree
        PARTNER_STATUS="$(git -C "$PARTNER_DIR" status --porcelain 2>/dev/null)"
        if [[ "$?" -ne 0 ]] || [[ -n "$PARTNER_STATUS" ]]; then
          echo "[$(date +%H:%M:%S)] ALERT: Uncommitted changes detected inside $PARTNER_DIR! Skipping worktree refresh to protect edits."
        else
          if git -C "$PARTNER_DIR" checkout --detach "origin/$PARTNER_BRANCH" >/dev/null 2>&1; then
            echo "[$(date +%H:%M:%S)] Updated $PARTNER_DIR -> origin/$PARTNER_BRANCH"
          fi
        fi
      fi
    else
      echo "[$(date +%H:%M:%S)] Info: origin/$PARTNER_BRANCH not fetched yet."
    fi
  fi

  # Interruptible 20s sleep
  for ((i=0; i<INTERVAL; i++)); do
    [[ "$RUNNING" -eq 0 ]] && break
    sleep 1
  done
done
