# TRI Chat Master UI/UX audit fixes - 29/12/2026

Private Preview only. Production HOLD/UI ONLY, quota unchanged 50/day and 1,000/month, no Phase D.

## Implemented from Angel GPT audit 568271e

- TRI-UIUX-002: per-partition V4 migration marker/tombstone. Once V4 is present, migrated, saved, deleted, expired through the V4 store, or No-save removes history, V2/V3 are never read again for that partition.
- TRI-UIUX-003: conversation store revision plus merge by conversation ID and message ID before every write and on storage events, including while a request is active. Deleted conversation tombstones prevent resurrection. In-flight conversation/message object identity is preserved during merge.
- TRI-UIUX-004: request finish updates only the assistant message row. Other rows are not rebuilt; selection, focus inside the row, scroll anchor and near-bottom behavior are preserved.
- TRI-UIUX-005: assistant response details action shows response source, usage, settlement, status and TRI request ID, with honest unknown wording when server metadata is absent.
- Remembered selected child branch per parent, restored when switching back to a sibling.
- Search results carry message ID, switch to the containing branch, scroll to the message and highlight it temporarily.

## TTL

TRI-UIUX-001 policy remains pending Tri choice. This round does not finalize TTL wording or change the existing seven-day behavior. Option B, seven days of conversation inactivity, will be implemented only after Tri chooses it.

## Verification

- npm test --prefix tests: pass.
- npm run build: pass.
- Behavior tests cover remembered branch, multi-tab merge with a new conversation in another tab, message union, deleted tombstone and search message ID.
- Preview deployment and exact SHA are recorded in PR #3 metadata after push.
