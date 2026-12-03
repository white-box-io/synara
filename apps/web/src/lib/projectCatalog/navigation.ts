import { readExecutionContext } from "../hosts/executionContext";
import { projectCatalogKey } from "./storage";
import type { CatalogCheckout } from "./model";

export const CATALOG_OPEN_EVENT = "synara:open-catalog-checkout";
export async function openCatalogCheckout(checkout: CatalogCheckout): Promise<void> {
  const context = readExecutionContext();
  const catalogKey = projectCatalogKey();
  if (!context || !catalogKey || checkout.missing) throw new Error("This checkout is unavailable.");
  if (checkout.environmentId !== context.execution.environmentId)
    throw new Error("This checkout belongs to another computer.");
  window.dispatchEvent(new CustomEvent(CATALOG_OPEN_EVENT, { detail: checkout }));
}
