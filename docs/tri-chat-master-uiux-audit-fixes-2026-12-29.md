# TRI Chat Master UI/UX audit fixes - 29/12/2026

Private Preview only. Production HOLD/UI ONLY, quota unchanged 50/day and 1,000/month, no Phase D.

## Implemented from Angel GPT audit 568271e

- TRI-UIUX-002: per-partition V4 migration marker/tombstone. Once V4 is present, migrated, saved, deleted, expired through the V4 store, or No-save removes history, V2/V3 are never read again for that partition.
- TRI-UIUX-003: conversation store revision plus merge by conversation ID and message ID before every write and on storage events, including while a request is active. Deleted conversation tombstones prevent resurrection. In-flight conversation/message object identity is preserved during merge.
- TRI-UIUX-004: request finish updates only the assistant message row. Other rows are not rebuilt; selection, focus inside the row, scroll anchor and near-bottom behavior are preserved.
- TRI-UIUX-005: assistant response details action shows response source, usage, settlement, status and TRI request ID, with honest unknown wording when server metadata is absent.
- Remembered selected child branch per parent, restored when switching back to a sibling.
- Search results carry message ID, switch to the containing branch, scroll to the message and highlight it temporarily.

## History retention - TRI-UIUX-001 resolved

Tri approved the ChatGPT-like policy on 29/12/2026: conversations are kept
until the user deletes them. There is no seven-day age expiry for messages,
branches, archived conversations or inactive conversations.

- Archive only hides a conversation from the main list and can be restored.
- No-save is the temporary mode: it removes the device copy and keeps the
  current conversation only in session memory.
- Partition, migration tombstone and multi-tab merge/tombstone behavior are
  preserved. Cleanup removes only the unsafe pre-auth pending-identity bucket.
- The former silent 100-conversation cap is removed from load, save and merge.
- Browser local storage is finite. TRI estimates history size in the account
  menu, warns at about 3.5 MB and 4.5 MB, reports quota failure honestly, and
  offers JSON export plus confirmed delete-all. It never silently deletes old
  history to make room. Clearing browser data can still remove local history.
- Export includes active and archived conversations and branches, excludes the
  opaque owner partition, and is downloaded only by explicit user action.
- Delete-all writes revisioned tombstones for known conversations so another
  tab merges the deletion instead of resurrecting them.

## Verification

- npm test --prefix tests: pass.
- npm run build: pass.
- Behavior tests cover remembered branch, multi-tab merge with a new conversation in another tab, message union, deleted tombstone and search message ID.
- Preview deployment and exact SHA are recorded in PR #3 metadata after push.

## Final re-audit 276d3d5 - data integrity P0/P1

- P0-01: received/stored message text and drafts are no longer truncated at 12,000 characters during normalize, merge or reload. Context selection remains separately bounded. User input over the existing 4,000-character server limit is blocked explicitly before send/edit, with the full text retained for shortening.
- P0-02: legacy/V3 migration writes normalized V4, reads it back and verifies revision, epoch, conversation IDs and tombstones before writing the migration marker. Failure leaves legacy data readable for retry and reports honestly.
- P0-03: history writes are queued and protected by Web Locks when available, with a single-writer localStorage lease fallback that fails closed on timeout. Read-merge-write happens inside the lock. Clear/delete/No-save advances a history epoch with clearedAt and tombstones; stale tabs cannot resurrect conversations created at or before the clear, including unknown IDs, and a stored No-save epoch overrides stale normal writes.
- P0-04: exiting No-save discards the temporary conversation by default and starts a normal new conversation. Keeping it requires explicit user confirmation. Preference/store epoch sync discards temporary state in other tabs, deferred only until an in-flight request finishes.
- P0-05: persistence returns success/failure. Delete one, delete all, enable No-save and exit No-save only report success after write plus read-back verification; failure restores local state and reports that deletion/state change was not verified.
- P1: invalid/interrupted SSE clears settlement, settlementStatus, usageLabel, usageKind and responseSource so response details never present unverified metadata as verified.
- Behavior tests cover 25,000-character message/draft preservation, explicit input limit, migration marker ordering, Web Lock/lease markers, stale-tab clear/No-save merge, explicit No-save exit, verified delete gating and metadata clearing.

## Final data integrity audit 63244fa - A/B/C

- A: Web Locks remain primary. Without Web Locks, history writes use an
  IndexedDB readwrite transaction as the cross-tab mutex; the synchronous
  read-merge-write runs while that transaction is active. If IndexedDB is
  unavailable or errors, persistence fails closed. The former localStorage
  lease fallback is removed and is not treated as an atomic lock.
- B: every queued history write captures historyPartition, session
  generation, history epoch, writer ID, base revision, storage keys and an
  immutable snapshot. Bootstrap/identity change increments session
  generation; stale queued tasks are cancelled before lock acquisition and
  again inside the lock. An epoch advance cancels older normal snapshots,
  while explicit clear/No-save control tasks carry their control intent.
- C: V4 stores carry a canonical snapshot checksum. Read-back verification
  compares the full canonical snapshot, including every conversation,
  branch, message, draft, tombstone and metadata field, not only IDs.
  Migration marker and legacy cleanup run only after that verification.
  If marker/cleanup or post-write verification fails, TRI reconciles UI
  from actual stored data, reports partial completion honestly, keeps
  migration/cleanup pending for retry, and never fake-restores the
  pre-write snapshot as though device storage had rolled back.
- Behavior tests simulate concurrent two-tab IndexedDB-transaction writes,
  identity switch with a queued write, epoch invalidation, full-snapshot
  tampering, post-write reconciliation, long content, No-save and stale-tab
  delete/clear merge.

## Final data integrity re-audit 52cfb79 - acceptance conditions

- IndexedDB is only the cross-tab mutex and cannot roll back localStorage.
  If its transaction errors/aborts after the synchronous history task ran,
  the lock returns a structured partial outcome preserving the task result.
  The write binding records whether localStorage was written and the exact
  expected V4 snapshot; the caller then reconciles UI from actual device
  storage, reports partial completion honestly, and never restores the
  pre-write snapshot as a fake rollback. The same reconciliation applies if
  Web Locks/IndexedDB rejects after a recorded device write.
- Success, failure and restore callbacks for migration, No-save enable/exit,
  delete one, delete all and archive/restore are bound to historyPartition
  plus sessionGeneration. `restoreLocalHistory` itself rejects snapshots
  from another partition/generation. Stale bootstrap responses also cannot
  replace a newer session.
- Behavior tests simulate two-tab IndexedDB fallback writes, transaction
  abort after a 25,000-character store was written, actual-storage
  reconciliation, stale-session callback/restore rejection, current-session
  callback execution, No-save/delete/migration wiring and long-content
  preservation. Features remain frozen; no Phase D.

## Owner identity regression 18:32 - greeting plus TRI vocative

- Tri's iPhone screenshot asked "Chào TRI - Triumph, bạn là ai?" and received
  the friendly provider-unavailable message. Root cause was two-layer:
  deterministic identity matching only accepted a bare identity question or
  "xin chào/hello/hi + bạn là ai", so greeting plus TRI vocative fell through
  to provider routing; provider routing then returned
  `model-not-enabled-or-approved` before Emergency Stop or ANGEL quota checks.
  Live Preview config still declares environment `preview`, provider
  `angel-ai`, a server secret present, default valid caps 50/day and
  1,000/month, and Durable bindings present. The stored Admin control itself
  is authenticated-state only, so this fix does not override an explicit
  Admin provider disable for general questions.
- Identity matching now covers natural greeting/vocative variants including
  the exact screenshot phrase, "Xin chào TRI - Triumph, bạn là ai?",
  "Hello TRI - Triumph, who are you?", "TRI - Triumph là ai?",
  "Bạn là ai vậy TRI?" and "Bạn tên là gì?", while general questions such
  as "FUN Ecosystem là gì?", "Ai là CEO của Apple?" and
  "TRI là công ty gì?" still use the configured provider.
- Deterministic TRI identity is now routed as an internal response before
  Admin/provider selection. It does not depend on ANGEL capability facts or
  consume ANGEL quota, and usage remains `responseSource=tri-identity`,
  `quotaStatus=not-applicable`. Authentication, history partition, policy,
  idempotency, Emergency Stop, concurrency, zero-USD reserve, audit,
  checkpoint and settlement still apply.
- Behavior tests cover the exact phrase with explicit Admin Simulation
  control and ANGEL capability facts unavailable, assert no upstream fetch
  and zero ANGEL quota use, and assert Emergency Stop still blocks identity.

## Owner Acceptance sidebar refinement

- Expanded desktop/tablet and mobile drawer show a consistent 20px SVG icon
  on the left and the full left-aligned label on the right. Brand reads
  "TRI - Triumph" beside the official logo. Primary actions are "Chat mới"
  and "Tìm kiếm cuộc trò chuyện"; Ctrl K is hidden on mobile.
- Workspace labels are the actual existing functions only: Nhiệm vụ,
  Thư viện mẫu, Không gian làm việc, Sáu sứ mệnh, Văn phòng TRI, 12 phòng,
  Dịch vụ, FUN Connector, Đối tác and Khu vực riêng tư. No invented
  Tổng quan/Kế hoạch/Sáng tạo/Các phòng ban labels were added.
- Sidebar width remains 272px expanded and 52px desktop-collapsed. Rows are
  at least 44px, 14px labels, 10px icon-label gap and 12px horizontal
  padding, with light hover/active states. Conversation history and the
  workspace list scroll independently; Minh Trí / Private Preview remains
  pinned at the bottom.
- Desktop collapsed remains icon-only with accessible names and right-side
  tooltips. Mobile drawer explicitly resets collapsed alignment, padding,
  label clipping/position and account layout, so it never inherits
  label-hiding from desktop state.
- Local Chromium evidence was captured at desktop expanded, desktop
  collapsed, tablet expanded and mobile drawer sizes. It is unauthenticated
  local evidence and does not replace Tri's real-device acceptance.
