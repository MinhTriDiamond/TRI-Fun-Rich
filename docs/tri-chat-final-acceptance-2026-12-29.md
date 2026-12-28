# TRI Chat Final Acceptance Pack - 29/12/2026

Private Preview only. Production remains UI ONLY and locked. No merge,
Cloudflare configuration, secret, key, budget, real-user, gift or finance
change is authorized by this pack.

## Implemented

- Authenticated `GET /api/chat/session` returns only an opaque history
  partition and provider/environment status. It does not call AI.
- Frontend loads no user history and keeps composer/history controls
  disabled until session bootstrap succeeds. It never persists
  `pending-identity`; legacy and expired partitions are cleaned.
- Identity change clears in-memory messages and bootstraps the new
  partition. No conversation is carried across accounts.
- No-save preference persists per history partition, removes stored
  history, and multi-tab preference/history events respect it.
- TRI identity validation removes wrong unquoted self-identification,
  preserves quoted text and honest ANGEL AI explanations, and narrows
  deterministic identity/CEO/slogan routing to TRI intent.
- ANGEL AI is in Admin Control/controlFacts. Server facts require
  Preview, explicit `angel-ai` route selection, server key and valid
  quota caps. Old Simulation-only stored control migrates in view only
  under those facts; an explicitly stored ANGEL AI row is respected.
- Durable atomic ANGEL quota governor defaults to 50/day and
  1000/month, configurable by server env. It reserves before upstream,
  deterministic identity consumes none, uncertain/consumed calls are
  not auto-refunded, and only a call stopped before upstream releases.
- SSE requires meta/request ID and valid terminal payload. Settlement
  is separate; malformed, out-of-order, duplicate terminal and missing
  terminal events become interrupted. Done before settlement remains
  completed with pending reconciliation.
- Final turn updates only the assistant bubble/action states, without
  full rerender or focus theft. Retry warns about later turns.
- Context contains complete completed Q-A pairs only.
- External links use `new URL()` plus HTTP/HTTPS and no credentials;
  tables/code are responsive.

## Evidence

- Behavior tests cover identity, quota, session bootstrap, Admin
  migration, context pairs, URL validation, TTL cleanup and SSE states.
- `npm test` and `npm run build` must pass on the pushed SHA.

## Remaining before production

- Owner browser acceptance on desktop, tablet, iPhone, Android,
  virtual keyboard and screen reader.
- Provider quota/usage reconciliation, or an approved durable cap
  accepted as the pilot protection with unverified provider usage.
- Production auth, separate `TRI - Triumph Production` key, Durable
  State/checkpoint, quota, feature flag and rollback configuration.
- Angel GPT re-audit of the final SHA and Tri GATE approval for that
  exact SHA, provider, quota and user scope.
- Private pilot before broad publication.
