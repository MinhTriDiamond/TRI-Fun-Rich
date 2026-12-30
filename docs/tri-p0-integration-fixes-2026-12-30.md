# TRI P0 Integration Fixes - 30/12/2026

Private Preview only. Production remains fail-closed/UI-only in effect: no Preview secrets, env or bindings are copied to production and production chat/provider calls stay locked by hostname and environment guards.

## P0-01 Unpriced billable propagation

- ProviderUsage carries structured `reconciliationReason`.
- Cloudflare BYOK adapter preserves provider-reported usage with `unclassifiedBillableTokens > 0` as `PENDING_RECONCILIATION` plus `reconciliationReason: "unpriced-billable"` instead of discarding the candidate.
- If the candidate is otherwise invalid, a computable positive unclassified count is preserved in fallback usage.
- Gateway treats reconciliation reason or positive unclassified tokens as pending and calls Durable `markUncertain(..., "unpriced-billable")`, locking only the affected provider.
- End-to-end mocked OpenAI test proves Adapter -> Gateway -> Durable lock, blocked reserve/start, invalid reconciliation does not unlock, valid reconciliation unlocks.

## P0-02 Uncertain authorization response

- Explicit authorize denial and transport/outcome-unknown are separate paths.
- On authorize exception, Gateway reads authoritative Durable snapshot. Only authoritative `held` proves authorization did not commit and may release/settle.
- `upstream-authorized` becomes uncertain; missing/unreadable state stays `PENDING_RECONCILIATION`. No provider dispatch/retry, no false release, no false `SETTLED`.
- Explicit denial reports `SETTLED` only if release returns true; refused release becomes pending/uncertain.

## Runtime tests

`tests/brain-p0-integration.mts` covers unpriced lock/unlock, lost authorize response, unreadable authoritative state, denial with refused release, STOP/Admin Disable immediately before final authorize, and restart with authorized reservation preventing redispatch/release. Mocked fetch/storage only; no provider call or spend.

## Production binding

Tri approved production chat on 30/12/2026. Code now accepts only exact pairs: Preview hostname + `preview` + `tri-fun-rich-preview` + `tri-brain-private-preview`, or production hostname (`tri.fun.rich` / `tri-fun-rich.pages.dev`) + `production` + `tri-fun-rich-production` + `tri-brain-production`. Cross-environment gateway reuse is rejected. Production requires separate Access audience, Durable State/Checkpoint namespaces and Worker, AI Gateway and Run token, internal/checkpoint secrets, ANGEL production key and provider BYOK keys. Caps remain Gemini/OpenAI/Muse 0.50 USD/day and 10 USD/month each, total 1.50/30, ANGEL 50/day and 1000/month, concurrency 1, no fallback/retry.
