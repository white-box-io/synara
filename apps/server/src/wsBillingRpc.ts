// FILE: wsBillingRpc.ts
// Purpose: Billing RPC answers while the app has no Synara account: nothing is subscribed or purchasable.
// Layer: server RPC handlers
//
// Temporary: the billing UI and these RPCs are removed together in the billing step.

import { type AccountBillingStatus, WS_METHODS, WsRpcError } from "@synara/contracts";
import { Effect } from "effect";

const NO_BILLING_STATUS: AccountBillingStatus = {
  provider: "polar",
  environment: "production",
  available: false,
  access: "none",
  subscriptionStatus: null,
  validUntil: null,
  cancelAtPeriodEnd: false,
  checkedAt: null,
  canCheckout: false,
  canManage: false,
  plans: [],
};

const billingUnavailable = () =>
  Effect.fail(new WsRpcError({ message: "Billing is unavailable.", retryable: false }));

export function makeBillingRpcHandlers() {
  return {
    [WS_METHODS.accountBillingStatus]: () => Effect.succeed(NO_BILLING_STATUS),
    [WS_METHODS.accountBillingCheckout]: billingUnavailable,
    [WS_METHODS.accountBillingPortal]: billingUnavailable,
  };
}
