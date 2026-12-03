// FILE: api.ts
// Purpose: The account host directory surface the web app consumes.
// Layer: Web host directory port.
// Exports: HostsApi and the capability probe that produces one.

import type { AccountHost, AccountHostPlatform } from "@synara/contracts";

import { ensureNativeApi, readNativeApi } from "~/nativeApi";

/** The account-side host directory operations, brokered by the local server. */
export interface HostsApi {
  /** Owner rows plus discoverable rows of the active workspace. */
  listHosts: () => Promise<{ readonly hosts: readonly AccountHost[] }>;
  /** Owner-only. Rejects for a host the caller does not own. */
  updateHost: (input: {
    readonly hostId: string;
    readonly discoverable?: boolean;
    readonly name?: string;
  }) => Promise<AccountHost>;
  /** Owner-only, and irreversible: the host and its stored secrets both go. */
  deleteHost: (input: { readonly hostId: string }) => Promise<void>;
}

/**
 * The remote-host namespace as it appears on a shell that has one.
 *
 * Probed structurally rather than typed onto `NativeApi`: the server half of
 * this slice ships separately, and a client that assumed the namespace exists
 * would fail with `undefined is not a function` deep inside a query instead of
 * telling the user their server is too old. Every consumer treats `null` as a
 * first-class state.
 */
function readHostsNamespace(api: unknown): HostsApi | null {
  if (typeof api !== "object" || api === null) return null;
  const candidate = (api as { hosts?: unknown }).hosts;
  if (typeof candidate !== "object" || candidate === null) return null;
  const required: readonly (keyof HostsApi)[] = ["listHosts", "updateHost", "deleteHost"];
  const namespace = candidate as Record<string, unknown>;
  for (const method of required) {
    if (typeof namespace[method] !== "function") return null;
  }
  return candidate as HostsApi;
}

/** The remote-host API, or null when this server/shell does not expose one. */
export function readHostsApi(): HostsApi | null {
  return readHostsNamespace(readNativeApi());
}

/**
 * The remote-host API, or a rejection naming the reason. Used by mutations,
 * where a silent no-op would look like a successful toggle.
 */
export function ensureHostsApi(): HostsApi {
  const hosts = readHostsNamespace(ensureNativeApi());
  if (!hosts) {
    throw new Error("This Synara server does not support hosts yet.");
  }
  return hosts;
}

const PLATFORM_LABELS: Record<AccountHostPlatform, string> = {
  darwin: "macOS",
  linux: "Linux",
  windows: "Windows",
};

export function hostPlatformLabel(platform: AccountHostPlatform): string {
  return PLATFORM_LABELS[platform];
}

/**
 * Owner badge copy. `mine` is set by the list read; an absent flag means the
 * server did not say, and the safe reading is "not mine" — claiming ownership
 * the caller does not have would offer them controls the API will refuse.
 */
export function hostOwnerBadgeLabel(host: AccountHost): "Mine" | "Workspace" {
  return host.mine === true ? "Mine" : "Workspace";
}

/** Only the owner may change discoverability, rename, or delete (ADR 0002). */
export function canManageHost(host: AccountHost): boolean {
  return host.mine === true;
}
