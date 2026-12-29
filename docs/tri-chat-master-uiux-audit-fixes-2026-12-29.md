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
