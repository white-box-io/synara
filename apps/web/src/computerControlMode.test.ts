import { beforeEach, expect, it, vi } from "vitest";
import type { ExecutionEnvironmentDescriptor } from "@synara/contracts";

const descriptor = { environmentId: "local" } as ExecutionEnvironmentDescriptor;

beforeEach(() => vi.resetModules());

it("applies the machine-wide computer control default only on this computer", async () => {
  const { initializeExecutionContext } = await import("./lib/hosts/executionContext");
  const { resolveComputerControlDefault } = await import("./computerControlMode");
  initializeExecutionContext({ controller: descriptor, execution: descriptor });
  expect(resolveComputerControlDefault(true)).toBe(true);
  expect(resolveComputerControlDefault(false)).toBe(false);
});
