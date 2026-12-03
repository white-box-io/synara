// FILE: wsHostsRpc.ts
// Purpose: The account-host RPC handlers (list, update, delete), as one owner-guarded unit.
// Layer: server RPC handlers
//
// Kept separate for the same enumerable owner boundary as wsAccountRpc.ts:
// every handler built here runs behind `requireOwnerRole`, and the tests
// iterate this module's keys. Hosts are machine account state; a paired
// client-role session must neither read nor mutate them. The guard runs before
// the handler effect is built, so a refused session touches no account state.

import { WS_METHODS } from "@synara/contracts";
import { Effect } from "effect";

import { toAccountWsRpcError } from "./accountRpcErrors";
import type { HostsAccountSession } from "./accountSession";
import { requireRemoteConnections } from "./remoteFeaturePolicy";
import { requireOwnerRole } from "./wsOwnerOnly";

export interface HostsRpcHandlerDeps {
  readonly accountSession: HostsAccountSession;
}

const ownerHostsRpc = <A, E, R>(make: () => Effect.Effect<A, E, R>, fallbackMessage: string) =>
  requireOwnerRole.pipe(
    Effect.andThen(Effect.try({ try: () => requireRemoteConnections(), catch: (cause) => cause })),
    Effect.mapError((cause) => toAccountWsRpcError(cause, fallbackMessage)),
    Effect.flatMap(() =>
      make().pipe(Effect.mapError((cause) => toAccountWsRpcError(cause, fallbackMessage))),
    ),
  );

export function makeHostsRpcHandlers({ accountSession }: HostsRpcHandlerDeps) {
  return {
    [WS_METHODS.hostsList]: () =>
      ownerHostsRpc(
        () => Effect.tryPromise(() => accountSession.listHosts()),
        "Failed to list hosts",
      ),
    [WS_METHODS.hostsUpdate]: (input: Parameters<HostsAccountSession["updateHost"]>[0]) =>
      ownerHostsRpc(
        () => Effect.tryPromise(() => accountSession.updateHost(input)),
        "Failed to update the host",
      ),
    [WS_METHODS.hostsDelete]: (input: Parameters<HostsAccountSession["deleteHost"]>[0]) =>
      ownerHostsRpc(
        () => Effect.tryPromise(() => accountSession.deleteHost(input)),
        "Failed to delete the host",
      ),
  };
}
