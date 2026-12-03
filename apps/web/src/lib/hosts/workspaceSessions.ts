import { useSyncExternalStore } from "react";
import type { ActiveHost, WorkspaceExecutionScope } from "./activeHost";
import type {
  WorkspaceConnectionRecovery,
  WorkspaceNavigation,
  WorkspaceSummary,
} from "./workspaceFrame";

export interface WorkspaceSession {
  readonly host: ActiveHost & { executionScope: WorkspaceExecutionScope };
  readonly summary?: WorkspaceSummary;
  readonly navigation?: WorkspaceNavigation | undefined;
  readonly resumeConnection?: WorkspaceConnectionRecovery["resume"] | undefined;
  readonly error?: string | undefined;
  /** Bumped to remount a frame whose bootstrap failed; a failed frame cannot resume itself. */
  readonly frameGeneration?: number | undefined;
}

let sessions: readonly WorkspaceSession[] = [];
const listeners = new Set<() => void>();

function publish(next: readonly WorkspaceSession[]): void {
  sessions = next;
  for (const listener of listeners) listener();
}

export function addWorkspaceSession(host: WorkspaceSession["host"]): WorkspaceSession {
  const previous = sessions.find(
    (entry) => entry.host.executionScope.environmentId === host.executionScope.environmentId,
  );
  if (previous) return previous;
  const next = { host };
  publish([...sessions, next]);
  return next;
}

export function updateWorkspaceSession(
  environmentId: string,
  update: Partial<Omit<WorkspaceSession, "host">>,
): void {
  publish(
    sessions.map((session) =>
      session.host.executionScope.environmentId === environmentId
        ? { ...session, ...update }
        : session,
    ),
  );
}

export function readWorkspaceSessions(): readonly WorkspaceSession[] {
  return sessions;
}

/** A captured row/dialog can only act through the same connected owner and frame generation. */
export function readAvailableWorkspaceNavigation(
  session: WorkspaceSession,
): WorkspaceNavigation | undefined {
  const current = sessions.find((entry) => entry.host === session.host);
  return current?.navigation === session.navigation &&
    current?.summary?.state === "open" &&
    !current.error
    ? current.navigation
    : undefined;
}
export function subscribeWorkspaceSessions(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useWorkspaceSessions(): readonly WorkspaceSession[] {
  return useSyncExternalStore(
    subscribeWorkspaceSessions,
    readWorkspaceSessions,
    readWorkspaceSessions,
  );
}

export function waitForWorkspaceNavigation(environmentId: string): Promise<WorkspaceNavigation> {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      listeners.delete(check);
      clearTimeout(timeout);
    };
    const check = () => {
      const session = sessions.find(
        (entry) => entry.host.executionScope.environmentId === environmentId,
      );
      if (session?.navigation) {
        cleanup();
        resolve(session.navigation);
      } else if (!session || session.error) {
        cleanup();
        reject(new Error(session?.error ?? "This computer is no longer connected."));
      }
    };
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error("This computer did not become ready. Try again after reconnecting."));
    }, 60_000);
    listeners.add(check);
    check();
  });
}
