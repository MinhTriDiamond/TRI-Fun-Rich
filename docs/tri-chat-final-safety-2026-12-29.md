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
