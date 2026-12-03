import { readExecutionContext } from "./executionContext";

export function controlAccountScope(): string {
  return "signed-out";
}
export function windowQueryNamespace(key: readonly unknown[]): readonly unknown[] {
  const context = readExecutionContext();
  if (key[0] === "account") {
    return ["control", context?.controller.environmentId ?? "legacy", ...key];
  }
  return ["execution", "local", context?.execution.environmentId ?? "legacy", ...key];
}
