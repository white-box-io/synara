import { rememberVerifiedController } from "./controllerRecovery";
import { WS_METHODS, type ExecutionEnvironmentDescriptor } from "@synara/contracts";
import { WsTransport } from "../../wsTransport";
import { initializeExecutionContext } from "./executionContext";

let clients: { controller: WsTransport; execution: WsTransport } | undefined;
let generationChanged: (() => void) | undefined;
export function setExecutionGenerationHandler(handler: () => void): void {
  generationChanged = handler;
}
export function getConnectionClients(): { controller: WsTransport; execution: WsTransport } {
  if (!clients) {
    const local = new WsTransport(undefined, {
      onGenerationChanged: () => {
        if (clients?.execution === local) generationChanged?.();
      },
    });
    clients = { controller: local, execution: local };
  }
  return clients;
}
export async function bootstrapExecutionContext(): Promise<void> {
  const current = getConnectionClients();
  const local = await current.controller.request<ExecutionEnvironmentDescriptor>(
    WS_METHODS.serverGetEnvironment,
  );
  rememberVerifiedController(local);
  initializeExecutionContext({ controller: local, execution: local });
}
export async function disposeConnectionClients(): Promise<void> {
  const current = clients;
  clients = undefined;
  generationChanged = undefined;
  if (!current) return;
  await Promise.all(
    [...new Set([current.controller, current.execution])].map((client) => client.dispose()),
  );
}

/** Controller reconnects refetch account state without touching execution stores. */
export function onControllerStateChange(
  listener: Parameters<WsTransport["onStateChange"]>[0],
): () => void {
  return getConnectionClients().controller.onStateChange(listener, { replayCurrent: true });
}
