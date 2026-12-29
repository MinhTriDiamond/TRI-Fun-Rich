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
