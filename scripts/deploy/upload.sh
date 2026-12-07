#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/../.."
: "${DEPLOY_HOST:?}"
: "${DEPLOY_USER:?}"
: "${DEPLOY_ID:?}"
: "${DEPLOY_SSH_DIR:?}"
[[ "$DEPLOY_HOST" =~ ^[a-zA-Z0-9][a-zA-Z0-9.-]*$ ]]
[[ "$DEPLOY_USER" =~ ^[a-z_][a-z0-9_-]*$ ]]
[[ "$DEPLOY_ID" =~ ^[a-f0-9]{40}-[0-9]+-[0-9]+$ ]]
[[ "$DEPLOY_SSH_DIR" = /* && "$DEPLOY_SSH_DIR" != *"'"* && "$DEPLOY_SSH_DIR" != *$'\n'* ]]
test -s dist/index.html
test -s server/dist/index.js
test -s "$DEPLOY_SSH_DIR/key"
test -s "$DEPLOY_SSH_DIR/known_hosts"

root=/var/www/polarcraft
remote="$DEPLOY_USER@$DEPLOY_HOST"
stage="$root/.deploy/$DEPLOY_ID"
ssh_options=(-i "$DEPLOY_SSH_DIR/key" -o BatchMode=yes -o StrictHostKeyChecking=yes
  -o "UserKnownHostsFile=$DEPLOY_SSH_DIR/known_hosts" -o ConnectTimeout=15
  -o ServerAliveInterval=15 -o ServerAliveCountMax=4 -o LogLevel=ERROR)
payload=$(mktemp -d)
trap 'rm -rf -- "$payload"' EXIT

# Copy allowlisted artifacts, never the source tree or local upload data.
excludes=(--exclude=uploads/ --exclude=node_modules/ --exclude='.env*'
  --exclude='*.pem' --exclude='*.key' --exclude='.ssh/')
mkdir -p "$payload/dist" "$payload/server/dist"
rsync -rt --safe-links "${excludes[@]}" dist/ "$payload/dist/"
rsync -rt --safe-links "${excludes[@]}" server/dist/ "$payload/server/dist/"
cp server/package.json server/package-lock.json "$payload/server/"
cp .nvmrc "$payload/node-version"

# Only create staging under an existing, canonical production root.
ssh "${ssh_options[@]}" "$remote" \
  "test \"\$(realpath '$root')\" = '$root' && test -f '$root/.env' && mkdir -p '$root/.deploy' && test ! -L '$root/.deploy' && mkdir '$stage'"
printf -v rsync_ssh 'ssh -i %q -o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=%q -o ConnectTimeout=15 -o ServerAliveInterval=15 -o ServerAliveCountMax=4 -o LogLevel=ERROR' \
  "$DEPLOY_SSH_DIR/key" "$DEPLOY_SSH_DIR/known_hosts"
rsync -rtz --safe-links "${excludes[@]}" -e "$rsync_ssh" "$payload/" "$remote:$stage/payload/"
rsync -tz -e "$rsync_ssh" scripts/deploy/remote.py "$remote:$stage/deploy.py"
ssh "${ssh_options[@]}" "$remote" "python3 -u '$stage/deploy.py' '$DEPLOY_ID'"
