// FILE: dev.mjs
// Purpose: Runs the desktop bundle watcher and Electron watcher together in dev.
// Layer: Desktop dev script
// Depends on: package.json scripts `dev:bundle` and `dev:electron`

import { spawn } from "node:child_process";

const bunExecutable = process.execPath;
const childProcesses = [];
let isShuttingDown = false;

// Start one named Bun script and stream its output into the current terminal.
function startScript(scriptName, extraEnv = {}) {
  const child = spawn(bunExecutable, ["run", scriptName], {
    stdio: "inherit",
    env: { ...process.env, ...extraEnv },
  });

  childProcesses.push(child);
  return child;
}

function stopAll(signal = "SIGTERM") {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  for (const child of childProcesses) {
    if (child.exitCode !== null || child.signalCode !== null) {
      continue;
    }
    child.kill(signal);
  }
}

function wireExit(child, scriptName) {
  child.once("exit", (code, signal) => {
    if (isShuttingDown) {
      if (signal) {
        process.kill(process.pid, signal);
        return;
      }
      process.exit(code ?? 0);
      return;
    }

    stopAll(signal ?? "SIGTERM");
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }
    process.exit(code ?? 1);
  });

  child.once("error", (error) => {
    console.error(`[desktop-dev] Failed to start ${scriptName}`, error);
    stopAll();
    process.exit(1);
  });
}

const mainBundleWatcher = startScript("dev:bundle", { SYNARA_DESKTOP_BUNDLE_GROUP: "main" });
const helperBundleWatcher = startScript("dev:bundle", { SYNARA_DESKTOP_BUNDLE_GROUP: "helpers" });
const electronWatcher = startScript("dev:electron");

wireExit(mainBundleWatcher, "dev:bundle main");
wireExit(helperBundleWatcher, "dev:bundle helpers");
wireExit(electronWatcher, "dev:electron");

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.once(signal, () => {
    stopAll(signal);
  });
}
