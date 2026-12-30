# TRI GATE A Source Safety + GATE B Runtime Acceptance - 30/12/2026

Private Preview only. Production remains UI ONLY. No provider call or spend in this pack.

## GATE A

- Durable reservation state is HELD -> UPSTREAM_AUTHORIZED -> SETTLED or UNCERTAIN.
- authorizeProviderStart consumes HELD exactly once in the serialized Durable State mutation. Duplicate or replay authorization is denied and audited.
- Release is allowed only from HELD, which proves upstream was not authorized. UPSTREAM_AUTHORIZED and UNCERTAIN cannot be released.
- Restart persistence is tested with a new Durable core over the same storage.
- ANGEL AI quota reserved -> upstream-started occurs in the same authorizeProviderStart mutation as Emergency Stop, Admin, approval, budget and reservation binding checks. Direct markAngelQuota upstream-started is denied.
- Reservation overrun or unpriced billable tokens move the reservation to UNCERTAIN, lock only the affected provider, append audit events and block new reservations or starts for that provider until reconciliation. Reconciliation with billing evidence settles and unlocks when no locked uncertain reservation remains for that provider.
- Finish reasons are classified as completed, length, safety, protocol or unknown. Continue is shown and accepted only for length or max_tokens and only after user confirmation. Safety, protocol and unknown are incomplete, not truncated.
- Follow-up affinity remains limited to clear follow-up phrases without a stronger current specialist signal.

## GATE B Simulation evidence

tests/brain-gateab-runtime.mts covers START-ONCE, replay, release protection, restart, ANGEL atomic quota, overrun lock and unlock, approval expiry, Admin disable isolation, provider cap exhaustion, finish reasons, follow-up affinity, concurrent request denial, timeout uncertain, cancel uncertain, late cancel and Emergency STOP fail-closed. Existing suites cover RESUME approval, checkpoint recovery, Admin control, idempotency, settlement and history.

No real provider was called for Runtime Acceptance in this pack.

## Cloudflare gateway billing semantics

Cloudflare documentation states byok_only true requires customer provider credentials and prevents fallback to Unified Billing for third-party providers. The cf-aig-no-wholesale true request header has the same per-request effect and cannot relax the gateway setting. Workers AI is separate: workers_ai_billing_mode postpaid bills Workers AI directly to the account, while unified deducts AI Gateway credits. ZDR applies only to Unified Billing traffic using Cloudflare-managed credentials; zdr false therefore does not prove BYOK prompt retention, and gateway collect-log settings remain the logging control.

The live gateway field wholesale true is not, by itself, documented proof that Unified Billing is active for TRI third-party BYOK routes when byok_only and cf-aig-no-wholesale are both true. This pack does not claim Unified Billing is disabled on every possible Cloudflare path. Workers AI routes are not part of the approved TRI provider package. Provider billing reconciliation remains pending for Gemini, OpenAI, Muse and ANGEL AI.

Sources:
- https://developers.cloudflare.com/ai-gateway/features/unified-billing/
- https://developers.cloudflare.com/api/terraform/resources/ai_gateway/
