import { readWorkspaceFrame } from "./workspaceFrame";
import { recoverBeforeLocalEscape } from "./executionSwitch";

export type WorkspaceExecutionScope = Readonly<Record<string, unknown>> & {
  readonly environmentId: string;
};

export interface ActiveHost {
  readonly executionScope?: WorkspaceExecutionScope;
  readonly hostId: string;
  readonly hostName: string;
  /** The shell's local upgrade path for this host's bridged session. */
  readonly wsPath: string;
}

export function readActiveHost(): ActiveHost | null {
  return readWorkspaceFrame()?.host ?? null;
}

export function deactivateHost(): void {
  const frame = readWorkspaceFrame();
  if (frame) {
    recoverBeforeLocalEscape();
    frame.close();
    return;
  }
  void import("../../appNavigation").then(({ appHistory }) => appHistory.push("/"));
}
