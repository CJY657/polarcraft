#!/usr/bin/env python3
"""Deploy only build artifacts to the verified, fixed-path PM2 installation."""

import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import time
import urllib.request

ROOT = Path("/var/www/polarcraft")
APP = "polarcraft"
NODE = Path("/opt/node-v24.22.1-linux-x64/bin/node")
INTERNAL = "http://127.0.0.1:3001"
PUBLIC = "https://polarcraft.fun"
OWNED_MARKER = "polarcraft-artifact-deploy-v1"
REPLACE = ("dist", "server/dist", "server/node_modules",
           "server/package.json", "server/package-lock.json")
# Manual deployments never shipped the lockfile, so it may be absent live.
OPTIONAL_LIVE = {"server/package-lock.json"}


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def run(args, **kwargs):
    return subprocess.run(args, check=True, **kwargs)


def fetch(url):
    with urllib.request.urlopen(url, timeout=10) as response:
        require(response.status == 200, "Unexpected HTTP status")
        return response.read()


def check_health(index, attempts=1):
    expected = hashlib.sha256(index.read_bytes()).digest()
    for attempt in range(attempts):
        try:
            for base in (INTERNAL, PUBLIC):
                result = json.loads(fetch(base + "/api/health"))
                require(result.get("success") is True
                        and result.get("data", {}).get("status") == "healthy",
                        "API reports unhealthy")
                html = fetch(base + "/")
                require(hashlib.sha256(html).digest() == expected,
                        "Frontend response does not match the deployed index")
                assets = re.findall(rb'(?:src|href)="(/assets/[^"]+)"', html)
                require(assets, "Frontend index has no build assets")
                for asset in assets:
                    require(fetch(base + asset.decode()), "Frontend asset is empty")
            return
        except Exception:
            if attempt + 1 == attempts:
                # Do not log response bodies or configuration/credentials.
                raise RuntimeError("Frontend/API health verification failed") from None
            time.sleep(3)


def verify_pm2():
    processes = json.loads(run(["sudo", "-n", "pm2", "jlist"],
                              capture_output=True, text=True).stdout)
    matches = [p for p in processes if p.get("name") == APP]
    require(len(matches) == 1, "Expected exactly one production PM2 process")
    env = matches[0]["pm2_env"]
    require(env.get("status") == "online"
            and env.get("pm_cwd") == str(ROOT)
            and env.get("pm_exec_path") == str(ROOT / "server/dist/index.js")
            and env.get("exec_interpreter") == str(NODE)
            and env.get("exec_mode") == "fork_mode",
            "PM2 configuration differs from the verified production topology")


def verify_config():
    # Read only deployment-relevant fields; never print dotenv contents.
    config = {}
    for line in (ROOT / ".env").read_text().splitlines():
        key, sep, value = line.partition("=")
        if sep:
            config[key.strip()] = value.strip().strip("\"'")
    require(config.get("NODE_ENV") == "production"
            and config.get("PORT", "3001") == "3001",
            "Unexpected production mode or port")
    require(config.get("UPLOAD_ROOT_DIR") == "/data/polarcraft/uploads",
            "Upload root differs from verified persistent storage")
    require(config.get("FRONTEND_DIST_DIR", "dist") in ("dist", str(ROOT / "dist")),
            "Unexpected frontend artifact path")


def prune_successful_stages(deploy_root, current):
    # Keep the current and previous successful deployments (including backups).
    completed = []
    for candidate in deploy_root.iterdir():
        if (candidate.is_symlink() or not candidate.is_dir()
                or not re.fullmatch(r"[a-f0-9]{40}-[0-9]+-[0-9]+", candidate.name)):
            continue
        marker = candidate / "state.json"
        if marker.is_symlink() or not marker.is_file():
            continue
        try:
            state = json.loads(marker.read_text())
        except (ValueError, OSError):
            continue
        if state.get("owner") == OWNED_MARKER and state.get("status") == "success":
            completed.append(candidate)
    previous = sorted((p for p in completed if p != current),
                      key=lambda p: p.stat().st_mtime, reverse=True)
    for obsolete in previous[1:]:
        shutil.rmtree(obsolete)


def main():
    require(len(sys.argv) == 2, "Expected a deployment ID")
    deploy_id = sys.argv[1]
    require(re.fullmatch(r"[a-f0-9]{40}-[0-9]+-[0-9]+", deploy_id),
            "Invalid deployment ID")
    require(ROOT.resolve() == ROOT and (ROOT / ".env").is_file(),
            "Production root or dotenv is missing")
    deploy_root = ROOT / ".deploy"
    stage = deploy_root / deploy_id
    require(not deploy_root.is_symlink() and stage.resolve() == stage
            and Path(__file__).resolve() == stage / "deploy.py",
            "Unsafe staging path")
    payload = stage / "payload"
    require(payload.is_dir() and not payload.is_symlink(), "Payload is missing")
    require(not (stage / "state.json").exists(), "Deployment ID has already been used")
    with (deploy_root / "lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        for previous in deploy_root.iterdir():
            if (previous == stage or previous.is_symlink() or not previous.is_dir()
                    or not re.fullmatch(r"[a-f0-9]{40}-[0-9]+-[0-9]+", previous.name)):
                continue
            marker = previous / "state.json"
            if marker.is_file():
                # Corrupt state also fails closed, preserving the recovery scene.
                prior = json.loads(marker.read_text())
                require(prior.get("owner") != OWNED_MARKER
                        or prior.get("status") in ("success", "rolled-back"),
                        "A previous deployment requires manual recovery")
        for path in payload.rglob("*"):
            require(not path.is_symlink(), "Payload symlinks are not allowed")
            require(path.name not in ("uploads", "node_modules", ".ssh")
                    and not path.name.startswith(".env")
                    and path.suffix not in (".pem", ".key"),
                    "Payload contains a protected path")
        require({p.name for p in payload.iterdir()} == {"dist", "server", "node-version"}
                and {p.name for p in (payload / "server").iterdir()}
                == {"dist", "package.json", "package-lock.json"},
                "Unexpected payload layout")
        for rel in ("dist/index.html", "server/dist/index.js",
                    "server/package.json", "server/package-lock.json"):
            require((payload / rel).is_file(), "Required artifact is missing")
        require(NODE.is_file(), "Verified Node interpreter is missing")
        expected_node = (payload / "node-version").read_text().strip().lstrip("v")
        actual_node = run([str(NODE), "--version"], capture_output=True,
                          text=True).stdout.strip().lstrip("v")
        require(expected_node == actual_node, "Runner and server Node versions must match")
        require(shutil.disk_usage(ROOT).free > 512 * 1024 * 1024,
                "Less than 512 MiB disk space available before dependency installation")
        for rel in REPLACE:
            live = ROOT / rel
            if rel in OPTIONAL_LIVE and not live.exists() and not live.is_symlink():
                continue
            require(live.exists() and not live.is_symlink()
                    and live.resolve() == live,
                    f"Unexpected live artifact layout: {rel}")
        verify_pm2()
        verify_config()
        check_health(ROOT / "dist/index.html")
        print("Preflight passed; preparing isolated production dependencies.", flush=True)
        npm_env = dict(os.environ, PATH=str(NODE.parent) + ":" + os.environ["PATH"],
                       NODE_ENV="production", npm_config_cache=str(stage / "npm-cache"))
        run(["npm", "ci", "--omit=dev", "--no-audit", "--no-fund"],
            cwd=payload / "server", env=npm_env, timeout=600)
        run([str(NODE), "--input-type=module", "-e",
             "import bcrypt from 'bcrypt'; bcrypt.hashSync('deployment-check', 4);"],
            cwd=payload / "server", env=npm_env, timeout=30)
        # Preserve old hashed assets for already-open tabs through this switch.
        assets = ROOT / "dist/assets"
        if assets.is_dir():
            for path in assets.iterdir():
                target = payload / "dist/assets" / path.name
                if path.is_file() and not path.is_symlink() and not target.exists():
                    target.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(path, target)
        verify_pm2()
        check_health(ROOT / "dist/index.html")
        backup = stage / "backup"
        backup.mkdir()
        state_file = stage / "state.json"

        def state(status):
            state_file.write_text(json.dumps({"owner": OWNED_MARKER, "status": status}) + "\n")

        switched = []
        absent = set()
        state("activating")
        try:
            for rel in REPLACE:
                live, old, new = ROOT / rel, backup / rel, payload / rel
                old.parent.mkdir(parents=True, exist_ok=True)
                if rel in OPTIONAL_LIVE and not live.exists():
                    absent.add(rel)
                else:
                    live.rename(old)
                switched.append(rel)
                new.rename(live)
            run(["sudo", "-n", "pm2", "restart", APP], timeout=60)
            check_health(ROOT / "dist/index.html", attempts=10)
            verify_pm2()
        except BaseException:
            print("Activation failed; restoring previous application artifacts.", flush=True)
            try:
                failed = stage / "failed"
                for rel in reversed(switched):
                    live, old, saved = ROOT / rel, backup / rel, failed / rel
                    saved.parent.mkdir(parents=True, exist_ok=True)
                    if live.exists():
                        live.rename(saved)
                    if rel not in absent:
                        old.rename(live)
                run(["sudo", "-n", "pm2", "restart", APP], timeout=60)
                check_health(ROOT / "dist/index.html", attempts=10)
                verify_pm2()
                state("rolled-back")
                print("Rollback verified; deployment failed.", flush=True)
            except BaseException:
                state("rollback-failed")
                print("ROLLBACK FAILED: manual recovery is required. Backups retained.", flush=True)
            raise RuntimeError("Production deployment failed; inspect deployment state") from None
        state("success")
        print("Deployment succeeded: internal/public API, index and assets verified.", flush=True)
        # Cleanup failure must not roll back an already healthy application.
        try:
            for disposable in (stage / "npm-cache", payload):
                shutil.rmtree(disposable)
            prune_successful_stages(deploy_root, stage)
        except OSError:
            print("Warning: deployment succeeded, but staging cleanup needs attention.", flush=True)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Deployment stopped: {error}", file=sys.stderr)
        sys.exit(1)
