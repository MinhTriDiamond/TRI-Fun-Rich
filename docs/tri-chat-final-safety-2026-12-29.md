# TRI Chat Final Safety Patch - 29/12/2026

Private Preview only. Production remains UI ONLY and locked. No merge,
Cloudflare configuration, secret, key, real-user, gift or finance change
is authorized by this patch.

## Implemented

- Chat requests bind the bootstrapped `historyPartition` to the
  authenticated server identity before policy, idempotency, quota or
  provider execution. Mismatch returns
  `409 history-partition-mismatch`, does not call ANGEL AI, and the
  frontend clears the old in-memory session and re-bootstraps.
- Identity validation no longer bypasses a response that starts with
  a quote. It detects `I'm Angel AI`, `I’m Angel AI`, and wrong
  self-identification after a legitimate quote, removes the wrong
  claim, and preserves legitimate quoted text and honest ANGEL AI
  explanations.
- Durable ANGEL quota states are now `reserved`,
  `upstream-started`, `consumed`, `uncertain`, and
  `released-before-upstream`. Release is allowed only from
  `reserved`; consumed requires `upstream-started`; no release is
  possible after upstream starts. Reservations bind provider
  `angel-ai`, environment `preview`, and scope `chat`.
- Tri officially approved the TRI pilot cap on 29/12/2026:
  **50 upstream calls/day and 1,000 upstream calls/month**. Caps remain
  server-configurable. This TRI cap is separate from the ANGEL AI key
  limit of 1,000/day. Provider usage/quota remains unverified and not
  reconciled; 0 USD TRI budget does not mean ANGEL AI consumes no
  resource.
- Legacy Durable Admin config with Simulation primary and ANGEL AI
  disabled migrates once, durably and with audit, to the Tri-approved
  Private Preview ANGEL AI primary route when server facts prove
  Preview, explicit route, key and valid quota caps. A later explicit
  Admin disable is respected. Friendly Vietnamese error mapping hides
  raw model-not-enabled codes from the primary message.
- SSE reader error after a valid `done` preserves `COMPLETED` with
  `PENDING_RECONCILIATION` when settlement was not received. Invalid
  SSE clears any previously shown verified settlement/usage label.
  Malformed, wrong-request, duplicate and out-of-order terminal
  events remain interrupted.

## Evidence

- Behavior tests cover partition mismatch with zero ANGEL fetches,
  quote-start identity validation, quota state transitions and
  authorization binding, and SSE terminal/settlement handling.
- `npm test` and `npm run build` must pass on the pushed SHA.

## Remaining before production

- Owner browser acceptance on desktop, tablet, iPhone, Android,
  virtual keyboard and screen reader.
- Provider quota/usage reconciliation remains pending. The approved
  TRI durable cap is a pilot protection layer, not provider billing
  evidence.
- Production auth, separate `TRI - Triumph Production` key, Durable
  State/checkpoint, quota, feature flag and rollback configuration.
- Angel GPT re-audit of the final SHA and Tri GATE approval for that
  exact SHA, provider, quota and user scope.
- Private pilot before broad publication.

## Owner acceptance fix and UI simplification - 29/12/2026

Root cause of the 01:20 and 01:28 owner screenshots: the ANGEL migration
and quota endpoints live in the Durable state core, but the Durable
Worker `tri-brain-state-preview` is deployed separately from Pages.
Pushing the Pages branch alone did not update that Worker, so the
stored legacy Simulation-only control never migrated and
`selectRoute(..., "angel-ai")` returned null
(`model-not-enabled-or-approved`). A legacy `TRI_BRAIN_PROVIDER`
value could also make ANGEL approval facts false.

Fix, Private Preview only, production locked:
- Pages applies the same Tri-approved migration in view before route
  selection; explicit Admin disable (admin-control-vN approval) is
  never overridden.
- Approval facts are Preview + server key present + valid quota caps
  (Tri-approved 50/day, 1000/month); legacy provider env no longer
  blocks, Meta remains explicit-only, production never approves.
- If the Durable Worker predates ANGEL quota endpoints, a compatibility
  quota authority counts durable idempotency slot records under the
  already-claimed execution concurrency of 1, then claims day/month
  slots. Released-before-upstream excludes; consumed/uncertain count.
- Authenticated session bootstrap returns a safe diagnostic (booleans,
  caps, control version/approval id, migration flag), no secrets.
- UI: greeting only on empty chat; explanatory text removed; icon
  actions; + menu for new/delete/no-save and honestly disabled modes,
  file and image; error shown once; faint scrollbar on scroll/hover;
  TRI figure smaller flush right; collapsible left sidebar.

ANGEL AI official contract (Tri, 29/12/2026): one key for all endpoints,
header `x-api-key`, chat `POST angel-chat` body `{messages}` on project
`zghvgxwdpsapvuvvdgjl`. The TRI adapter already matches exactly.
`knowledge-search` (`{query, top_k}`) is deferred to the knowledge layer:
calling it per chat would double upstream usage against the approved
50/day and 1000/month pilot cap without a separate quota decision, and
citation structure needs its own design and audit. `api-key-status` is
not called automatically because its quota/side-effect cost is not
documented; the authenticated session diagnostic already reports
configured/approved booleans without exposing the key.
`generate-image` and `edit-image` remain locked until Tri separately
approves scope and quota.

## Emergency Stop race condition - Angel GPT audit b445426

Angel GPT audited `b44542692f07d0d002eae03e250ab9ebb96fd286`
(PASS WITH CONDITIONS, production HOLD). Newer owner-acceptance/UI
commit `b659b43b85dbb607c6b19aac76a867fcfffe2c0b` followed. This patch
applies the audit condition on top of b659b43:

- Durable core `markAngelQuota("upstream-started")` atomically rechecks
  Emergency Stop in the same serialized mutation as the
  reserved -> upstream-started transition. STOPPED/RESUMING denies,
  releases only the still-reserved slot, decrements day/month counts,
  and appends audit reason `emergency-stop-before-upstream`.
- Pages compatibility path (old Durable Worker without quota
  endpoints) re-claims the held execution slot as its atomic
  authorization point; the old core checks STOPPED/RESUMING and
  activeRequestId in that mutation. Denial completes/releases compat
  quota slots and ANGEL is not called.
- Non-ANGEL routes use the same execution re-claim authorization.
- Tests: STOP after reserve (core, gateway, compat), RESUMING denial,
  uncertain after upstream-started cannot release, Admin disable
  persistence across fresh core, session mismatch and quota uncertain
  regressions retained. Owner browser acceptance remains pending;
  production remains HOLD/UI ONLY, no merge.

## Angel GPT b659 P0 additions and Worker sync plan

Angel GPT audited b659b43 and required single-authority quota:

- Compatibility quota fallback removed. Any `reserveAngelQuota`
  error (old Worker, unknown route, auth, network) fails closed 503
  `angel-ai-quota-authority-unavailable`; no second ledger and no
  ANGEL upstream call. Null reserve remains quota/emergency denial.
- Env caps are hard maximum Tri-approved 50/day and 1000/month.
  Lower caps allowed; higher caps invalid and ANGEL not approved.
  Gateway also rejects caps above the hard maximum.
- Key presence is capability only. Migration applies only to
  positively identified legacy pre-approval control (system default
  or updated before 29/12/2026 Asia/Kuala_Lumpur) and never over
  explicit Admin marker or a deliberate new Admin Simulation choice.
- Emergency Stop atomic upstream authorization from 5ffdbea remains.

### Exact Worker sync plan - Preview only, Tri approval required

Target Worker: `tri-brain-state-preview`, entry
`workers/tri-brain-state/index.ts`, compatibility date 2026-12-28,
workers_dev false, no routes. Preserve exact Durable Object bindings
and namespaces: `TRI_BRAIN_STATE` ->
`TriBrainStateDurableObject` namespace
`4c2b22a2289e4701921c4811fd21abb0`; `TRI_BRAIN_CHECKPOINT` ->
`TriBrainCheckpointDurableObject` namespace
`fdba8f2f301c4553bdad321811df0a16`. Preserve object names used by
Pages: `tri-brain-pilot-authority` and `tri-brain-audit-checkpoint`.
Preserve vars TRI_DAILY_BUDGET_USD=0, TRI_MONTHLY_BUDGET_USD=0 and
existing secret bindings without reading or changing secret values.
Do not create/delete namespaces, do not run a new_sqlite_classes
migration for existing classes, do not rename classes or state key
`tri-brain-layer2a-state-v1`, do not reset storage.

Grouped operation, one approval:
1. Read current Worker script metadata, bindings, vars, routes,
   latest version/deployment and both namespace IDs; snapshot
   metadata (no secret values) for rollback.
2. Reconcile compatibility usage before reopening: inspect durable
   idempotency records with `tri-angel-quota:` day/month prefixes and
   audit entries since b659b43 deployment; count consumed/uncertain
   compat calls, exclude completed/released, and record the count in
   the operation report. If any compat upstream call occurred, seed
   or account it against the single Durable quota ledger before
   reopening so total remains within 50/day and 1000/month; if it
   cannot be reconciled, keep Emergency Stop / fail closed.
3. Bundle Worker from final pushed SHA and deploy as a new version of
   the same Worker with identical bindings/namespaces/vars/no routes.
4. Read back version/deployment/bindings/namespaces; verify Pages
   Preview session diagnostic and quota authority endpoint behavior
   without an extra ANGEL call unless Tri-approved acceptance needs
   one. Verify production tri.fun.rich untouched/UI ONLY.
5. Rollback: redeploy/rollback to the prior Worker version with the
   same bindings if verification fails; never delete namespaces or
   storage. Pages remains fail closed on quota authority errors.

No Worker deployment in the code round; separate Tri approval.
- Reconciliation guard: gateway snapshots durable idempotency before
  ANGEL reserve; any counted current day/month `tri-angel-quota:`
  compatibility slot returns 503 `compatibility-usage-unreconciled`
  with no upstream call until seeded into the single ledger. Session
  diagnostic reports compatibilityQuotaCounted and angelQuotaPeriods.
  Cloudflare DO SQL cannot read internal `_cf_KV` value (SQLITE_AUTH),
  so this in-authority guard is the reconciliation gate.

## Owner UI acceptance additions
- One small TRI figure flush far right; blurred giant background TRI
  removed, clean bright sky/landscape gradient only.
- Instant custom tooltips on hover/focus; regenerate and retry use
  distinct icons; message actions reveal on hover/focus.
- Multiple saved conversations in sidebar with search, create,
  switch, rename, delete; title from first user message; partitioned
  by authenticated identity; v2 single history migrates to v3;
  no-save deletes v2/v3 and keeps current in memory; history is kept
  until the user deletes it with no seven-day expiry; archive is separate;
  export/delete-all and local-storage warnings are available; multi-tab
  storage sync is preserved.
- New/Rename/Delete/No-save moved to chat header ... menu; composer
  + contains only honestly disabled attachments/modes/tools.
