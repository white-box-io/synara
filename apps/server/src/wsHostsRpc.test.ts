// The hosts RPC owner boundary: list, update, and delete expose account state,
// so every handler is owner-only. Iterating the handler map guards new methods.
import { WS_METHODS } from "@synara/contracts";
import { Effect } from "effect";
import { describe, expect, it, vi } from "vitest";

import type { HostsAccountSession } from "./accountSession";
import { CurrentWsSessionRole, type WsSessionRole } from "./wsConnectionSessions";
import { makeHostsRpcHandlers } from "./wsHostsRpc";

const SAMPLE_INPUTS: Record<string, unknown> = {
  [WS_METHODS.hostsList]: undefined,
  [WS_METHODS.hostsUpdate]: { hostId: "host_1", discoverable: false, name: "Ada's Mac" },
  [WS_METHODS.hostsDelete]: { hostId: "host_1" },
};

function makeSession() {
  const listHosts = vi.fn(async () => ({ hosts: [] }));
  const updateHost = vi.fn(async () => ({}));
  const deleteHost = vi.fn(async () => undefined);
  const session = { listHosts, updateHost, deleteHost } as unknown as HostsAccountSession;
  return { session, calls: { listHosts, updateHost, deleteHost } };
}

async function runWithRole(effect: Effect.Effect<unknown, unknown, never>, role: WsSessionRole) {
  return Effect.runPromise(
    effect.pipe(Effect.provideService(CurrentWsSessionRole, role), Effect.exit),
  );
}

describe("hosts RPC owner boundary", () => {
  it("exposes only list, update, and delete", () => {
    const { session } = makeSession();
    expect(Object.keys(makeHostsRpcHandlers({ accountSession: session })).toSorted()).toEqual(
      [WS_METHODS.hostsList, WS_METHODS.hostsUpdate, WS_METHODS.hostsDelete].toSorted(),
    );
  });

  it("refuses client sessions before touching account state", async () => {
    const { session, calls } = makeSession();
    const handlers = makeHostsRpcHandlers({ accountSession: session }) as unknown as Record<
      string,
      (input: unknown) => Effect.Effect<unknown, unknown, never>
    >;
    for (const [method, handler] of Object.entries(handlers)) {
      const exit = await runWithRole(handler(SAMPLE_INPUTS[method]), "client");
      expect(exit._tag, method).toBe("Failure");
    }
    expect(calls.listHosts).not.toHaveBeenCalled();
    expect(calls.updateHost).not.toHaveBeenCalled();
    expect(calls.deleteHost).not.toHaveBeenCalled();
  });
});
