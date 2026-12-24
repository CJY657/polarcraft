# Production deployment

[Deploy production](../../.github/workflows/deploy.yml) builds both packages on GitHub and sends artifacts to the existing server using rsync. Pushes to `main` deploy automatically; **Run workflow** also works, but only on `main`. Nothing deploys until this workflow is committed/pushed and its credentials are configured.

## Verified installation

| Setting | Value |
| --- | --- |
| SSH | `ubuntu@43.161.250.206`, port 22 |
| Root / dotenv | `/var/www/polarcraft` / `/var/www/polarcraft/.env` |
| PM2 | `sudo -n pm2`, app `polarcraft`, fork mode |
| Entry / cwd | `server/dist/index.js` / project root |
| Node | `/opt/node-v24.22.1-linux-x64/bin/node`, version 24.22.1 |
| Persistent uploads | `/data/polarcraft/uploads` |
| Public URL | `https://polarcraft.fun` |
| Internal health | `http://127.0.0.1:3001/api/health` |

These settings were checked read-only on 2026-12-07. The deployer rejects a different topology rather than modifying Nginx, PM2 ownership or storage paths. Update the scripts deliberately if infrastructure changes.

## One-time GitHub setup

1. In repository **Settings → Environments**, create `polarcraft-deploy` (the name the workflow's `environment:` key uses). Restrict deployment branches to `main`. Optional reviewers add a manual approval gate; omit them for fully automatic deployment.
2. Under that environment's **Secrets**, add:
   - `DEPLOY_SSH_KEY`: the complete unencrypted SSH private key, including header/footer and line breaks. Prefer a dedicated deployment key. Its public key must already be authorized for the deployment account. Never commit either credentials or dotenv files.
   - `DEPLOY_KNOWN_HOSTS`: verified OpenSSH known-hosts entries for the host. Obtain its fingerprint through a trusted channel and compare it before copying entries from a trusted local `known_hosts`. Do not trust an unchecked `ssh-keyscan` result, and never disable host checking.
3. Under that environment's **Variables**, add:
   - `VITE_PUBLIC_POSTHOG_KEY` (**required**): the public PostHog project key (`phc_...`). It is compiled into the frontend; without it the site silently records no analytics, so the workflow fails before uploading anything if it is empty or missing from the built bundle.
   - `VITE_PUBLIC_POSTHOG_HOST`, `VITE_PUBLIC_POSTHOG_SESSION_RECORDING` (optional): default to the US host and recording disabled. Do not copy backend secrets into these variables.
   - `DEPLOY_HOST` and `DEPLOY_USER` (optional) override the defaults above, but must point to the same verified installation.
   - `VITE_API_URL` (optional): empty by default, using same-origin `/api`.
4. Confirm Node 24.22.1 is available to `actions/setup-node`, pnpm 10.33.2 is available from npm, and the runner can reach the server's SSH port. Server egress must reach npm and the public site over HTTPS.
5. Commit and push the workflow, scripts and README together after review. The first push to `main` with credentials configured will deploy. Alternatively, push before configuring credentials (the run fails without changing production), configure them, then use **Actions → Deploy production → Run workflow → main**.

The existing local private key has **not** been uploaded to GitHub by this implementation.

## Server prerequisites and login

The account needs Python 3, rsync, npm, the exact Node interpreter above, write access to the project artifact directories and `.deploy`, and passwordless access to the existing PM2 application's `jlist` and `restart` commands. Do not grant new unrestricted sudo access just for this workflow. The current service already uses root's PM2; calling plain `pm2` would target a different process list.

Existing SSH sessions print a Tencent WeChat security-login banner, although key-authenticated commands completed without scanning during inspection. **Unattended authentication from a GitHub runner's IP has not been verified.** A security challenge, IP allowlist or firewall can still block CI. Resolve deployment access through approved server administration; this workflow does not disable login protections or automate QR approval.

Root `.env` must retain `NODE_ENV=production`, `PORT=3001`, `UPLOAD_ROOT_DIR=/data/polarcraft/uploads` and the existing database/security configuration. `FRONTEND_DIST_DIR` may be absent, `dist`, or `/var/www/polarcraft/dist`. No backend dotenv is copied from GitHub or the developer machine.

## What runs

1. Independently install root dependencies with frozen pnpm lockfile and backend dependencies with `npm ci`. There is no pnpm workspace in this checkout.
2. Build Vite and backend TypeScript on the runner. No test suites run.
3. Package only `dist/`, `server/dist/`, backend package/lock metadata and the Node version. Exclude every `uploads/`, `node_modules/`, `.env*`, `.ssh/`, `*.pem` and `*.key` path.
4. Upload to a unique `/var/www/polarcraft/.deploy/<commit>-<run>-<attempt>` directory without deleting anything in the live project.
5. Lock deployments, verify PM2/runtime/paths and baseline internal/public health. Install production dependencies in staging on the target architecture. Compile nothing from application source on the server; a dependency's native install script may still compile its native module.
6. Back up and switch only frontend dist, backend dist, backend dependencies and backend package/lock files. Preserve old hashed frontend assets for already-open tabs.
7. Restart only `polarcraft`. Verify internal and public API health, exact index contents and all assets linked directly from the index. On failure, restore all switched artifacts and restart/check the previous application.

**This is not zero-downtime deployment.** The current single-process PM2 app briefly stops during restart; fixed-path activation also has a short switching window. Deploy at a quiet time if that matters. There is no database rollback, and startup-time database/index changes can limit application rollback compatibility.

## Recovery and cleanup

Successful runs retain their backup plus the preceding successful deployment directory. Older directories are removed only if they match this tool's run-ID format and success marker. Temporary runner keys and local packaging files are removed. Cleanup never touches uploads, dotenv, databases, Nginx, arbitrary project files or unrelated PM2 processes.

Failed/incomplete stages remain for diagnosis. Inspect `.deploy/<id>/state.json`:

- `rolled-back`: the previous application's HTTP health was verified.
- `rollback-failed` or `activating` after a disconnected/killed job: inspect the saved `backup/` and `failed/` paths before recovery. Do not blindly retry or delete them.
- No marker: failure occurred before activation; live artifacts were not switched by this tool.

New deployments refuse to activate while a prior owned stage has an unresolved state. After manual recovery and health verification, mark the recovered stage `rolled-back` or move that deployment-owned stage out of `.deploy` for archival before deploying again.

For manual recovery, first stop concurrent deployments, inspect the PM2 process and saved directories, then restore only the affected allowlisted artifact paths and restart `sudo pm2 restart polarcraft`. Never restore the whole project over `.env` or uploads. A killed process or server crash cannot guarantee automatic rollback.

Hashed frontend assets from prior runs are deliberately retained in live `dist/assets` to avoid breaking open tabs; this set can grow over time. Removing them requires a separate cache-aware maintenance decision, not a broad cleanup during deployment.

## Verification status

The implementation is validated statically without test suites. Local server HTTP health was observed before implementation. This change does not itself configure GitHub secrets, push commits, trigger deployment, or prove that future production deployments succeed. Review the first authorized Actions run and its rollback/health output before relying on automation.
