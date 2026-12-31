// TRI chat frontend - Private Preview, ChatGPT-class conversation experience.
// Production controls stay disabled in markup; this activates only on
// Preview/localhost. History is browser-local and identity-partitioned.
(function () {
  "use strict";
  var host = location.hostname.toLowerCase();
  var isPreview = /^[a-z0-9-]+\.tri-fun-rich\.pages\.dev$/.test(host) ||
    host === "tri.fun.rich" || host === "tri-fun-rich.pages.dev" ||
    host === "localhost" || host === "127.0.0.1";
  if (!isPreview) return;
  if (window.__triChatInitialized) return;
  window.__triChatInitialized = true;

  var LEGACY_STORAGE_KEY = "tri-chat-conversation-v1";
  var STORAGE_PREFIX = "tri-chat-conversation-v2-";
  var CONVERSATIONS_V3_PREFIX = "tri-chat-conversations-v3-";
  var CONVERSATIONS_PREFIX = "tri-chat-conversations-v4-";
  var PREF_PREFIX = "tri-chat-preferences-v2-";
  var MIGRATION_MARKER_PREFIX = "tri-chat-history-migration-v4-";
  var MAX_CONTEXT_CHARS = 3500;
  var MAX_CONTEXT_MESSAGES = 12;
  var MAX_USER_MESSAGE_CHARS = 4000;
  var storageKey = null, preferenceKey = null, historyPartition = null;
  var bootstrapped = false;

  document.addEventListener("DOMContentLoaded", function () {
    var form = document.querySelector(".tri-chat-box");
    var input = document.getElementById("triChatInput");
    var send = form ? form.querySelector(".tri-chat-send") : null;
    var status = document.getElementById("triChatStatus");
    var thread = document.getElementById("triChatThread");
    var stop = document.getElementById("triChatStop");
    var main = document.querySelector(".tri-chat-main");
    var plusButton = document.getElementById("triChatPlus");
    var chatMenu = document.getElementById("triChatMenu");
    var optionsButton = document.getElementById("triChatOptions");
    var optionsMenu = document.getElementById("triChatOptionsMenu");
    var newButton = document.getElementById("triChatNew");
    var sidebarNew = document.getElementById("triSidebarNew");
    var sidebarSearchButton = document.getElementById("triSidebarSearch");
    var renameButton = document.getElementById("triChatRename");
    var pinButton = document.getElementById("triChatPin");
    var archiveButton = document.getElementById("triChatArchive");
    var deleteButton = document.getElementById("triChatDelete");
    var noSave = document.getElementById("triChatNoSave");
    var scrollButton = document.getElementById("triChatScrollBottom");
    var conversationList = document.getElementById("triConversationList");
    var archivedWrap = document.getElementById("triArchivedWrap");
    var archivedToggle = document.getElementById("triArchivedToggle");
    var archivedList = document.getElementById("triArchivedList");
    var archivedCount = document.getElementById("triArchivedCount");
    var conversationSearch = document.getElementById("triConversationSearch");
    var sidebarToggle = document.getElementById("triSidebarToggle");
    var headerSidebar = document.getElementById("triHeaderSidebar");
    var sidebarClose = document.getElementById("triSidebarClose");
    var sidebarBackdrop = document.getElementById("triSidebarBackdrop");
    var accountButton = document.getElementById("triAccountButton");
    var accountMenu = document.getElementById("triAccountMenu");
    var privacyInfo = document.getElementById("triPrivacyInfo");
    var exportHistoryButton = document.getElementById("triExportHistory");
    var deleteAllHistoryButton = document.getElementById("triDeleteAllHistory");
    var storageInfo = document.getElementById("triStorageInfo");
    var modelSelector = document.getElementById("triModelSelector");
    var chatMode = document.getElementById("triChatMode");
    if (!form || !input || !send || !status || !thread) return;

    var conversations = [], messages = [], activeConversationId = null;
    var selectedModel = "auto";
    try {
      var savedModel = localStorage.getItem("tri-model-selection-v1");
      if (["auto", "angel-ai", "gemini-3.5-flash-lite", "gpt-6-luna", "muse-ember-1.1"].indexOf(savedModel) >= 0) selectedModel = savedModel;
    } catch (e) {}
    function syncModelSelector() {
      if (modelSelector) modelSelector.value = selectedModel;
      if (chatMode && modelSelector) {
        var option = modelSelector.options[modelSelector.selectedIndex];
        chatMode.textContent = option ? option.textContent : "Tự động - Auto";
      }
    }
    if (modelSelector) modelSelector.addEventListener("change", function () {
      selectedModel = modelSelector.value || "auto";
      try { localStorage.setItem("tri-model-selection-v1", selectedModel); } catch (e) {}
      syncModelSelector();
    });
    syncModelSelector();
    var controller = null, loading = false, editingId = null, saveTimer = null;
    var composing = false, activeRequest = null;
    var storeRevision = 0, deletedConversations = {}, writerId = uid();
    var historyEpoch = 0, clearedAt = 0, pendingMigration = false;
    var sessionGeneration = 0, pendingNoSaveExitSync = false;
    var pendingLegacyCleanup = false;
    var highlightMessageId = null, highlightTimer = null;
    var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var mobileQuery = window.matchMedia ? window.matchMedia("(max-width: 820px)") : { matches: false };

    function uid() { return "m-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10); }
    function core() { return window.TriChatCore; }
    function activeConversation() { return conversations.find(function (c) { return c.id === activeConversationId; }) || null; }
    function refreshMessages() {
      var active = activeConversation();
      messages = active ? core().activePath(active) : [];
      return messages;
    }
    function titleFromMessages(all) {
      var first = (all || []).filter(function (m) { return m.role === "user" && m.text.trim(); })
        .sort(function (a, b) { return a.ts - b.ts; })[0];
      var title = first ? first.text.trim().replace(/\s+/g, " ") : "Chat mới";
      return title.length > 48 ? title.slice(0, 48) + "…" : title;
    }
    function normalizeConversation(raw) {
      var migrated = core().migrateConversation(raw, historyPartition, Date.now(), uid);
      if (!migrated) return null;
      if (!migrated.customTitle) migrated.title = titleFromMessages(migrated.messages);
      return migrated;
    }
    function newConversation() {
      return normalizeConversation({ id: uid(), title: "Chat mới", messages: [], createdAt: Date.now(), updatedAt: Date.now() });
    }
    function syncActiveConversation() {
      var active = activeConversation(); if (!active) return;
      active.updatedAt = Math.max(active.updatedAt, active.messages.length ?
        Math.max.apply(null, active.messages.map(function (m) { return m.ts; })) : active.updatedAt);
      if (!active.customTitle) active.title = titleFromMessages(active.messages);
      refreshMessages();
    }
    function migrationMarkerKey(partition) { return MIGRATION_MARKER_PREFIX + (partition || historyPartition); }
    function historyLockName(partition) { return "tri-chat-history-lock-" + (partition || historyPartition); }
    function hasMigrationMarker(partition) {
      try { return !!localStorage.getItem(migrationMarkerKey(partition)); } catch (e) { return false; }
    }
    function writeMigrationMarker(reason, partition) {
      try {
        localStorage.setItem(migrationMarkerKey(partition), JSON.stringify({
          version: 4, migratedAt: Date.now(), reason: reason || "migrated",
        }));
        return hasMigrationMarker(partition);
      } catch (e) { return false; }
    }
    function readStoredStore(partition) {
      try {
        var parsed = JSON.parse(localStorage.getItem(CONVERSATIONS_PREFIX + (partition || historyPartition)) || "null");
        return parsed && Array.isArray(parsed.conversations) ? parsed : null;
      } catch (e) { return null; }
    }
    function localStoreSnapshot() {
      var temporary = !!(noSave && noSave.checked);
      return { version: 4, schemaVersion: 4, revision: storeRevision, writerId: writerId,
        historyEpoch: historyEpoch, clearedAt: clearedAt, noSave: temporary,
        activeId: temporary ? null : activeConversationId,
        conversations: temporary ? [] : JSON.parse(JSON.stringify(conversations)),
        deletedConversations: Object.assign({}, deletedConversations) };
    }
    function verifyStoredStore(expected, partition) {
      return core().verifyFullStoreSnapshot(expected, readStoredStore(partition));
    }
    function currentHistoryBinding() {
      return { historyPartition: historyPartition, sessionGeneration: sessionGeneration,
        historyEpoch: historyEpoch, writerId: writerId, revision: storeRevision };
    }
    function captureHistoryBinding(options, snapshot) {
      options = options || {};
      return { historyPartition: historyPartition, sessionGeneration: sessionGeneration,
        historyEpoch: historyEpoch, writerId: writerId, baseRevision: storeRevision,
        revision: storeRevision, storageKey: storageKey, preferenceKey: preferenceKey,
        control: options.storeControl === true || options.control === true,
        wroteStore: false, expectedStore: null,
        snapshot: snapshot || null };
    }
    function withHistoryLock(binding, task) {
      if (navigator.locks && navigator.locks.request) {
        return navigator.locks.request(historyLockName(binding.historyPartition),
          { mode: "exclusive" }, task);
      }
      // Reliable fallback: an IndexedDB readwrite transaction is the
      // cross-tab mutex. If IndexedDB is unavailable, fail closed; a
      // localStorage lease is never trusted as an atomic lock.
      return core().withIndexedDbHistoryLock(window.indexedDB,
        historyLockName(binding.historyPartition), task);
    }
    var historyWriteQueue = core().createBoundHistoryWriteQueue(
      currentHistoryBinding, withHistoryLock);
    function currentSessionBinding() {
      return { historyPartition: historyPartition, sessionGeneration: sessionGeneration };
    }
    function sessionCallback(binding, callback) {
      return core().createSessionBoundCallback(binding, currentSessionBinding, callback);
    }
    function reconcileLockFailure(binding, outcome) {
      if (binding.wroteStore && binding.expectedStore) {
        var reconciled = reconcileActualStoredStore(binding, binding.expectedStore, "post-write");
        if (core().sessionBindingValid(binding, currentSessionBinding())) {
          setStatus("Khóa lưu lịch sử gặp lỗi sau khi dữ liệu đã ghi trên thiết bị; TRI đã đối chiếu dữ liệu thực tế và không khôi phục giả.", true);
        }
        return { ok: false, partial: true, reconciled: true, lockFailed: true,
          state: reconciled.state, taskResult: outcome && outcome.taskResult };
      }
      if (outcome && outcome.taskRan) {
        return { ok: false, partial: !!(outcome.taskResult && outcome.taskResult.partial),
          lockFailed: true, taskResult: outcome.taskResult };
      }
      return outcome;
    }
    function enqueueHistoryWrite(task, options, snapshot) {
      var binding = captureHistoryBinding(options, snapshot);
      return historyWriteQueue.enqueue(binding, function (bound) {
        return task(bound);
      }).then(function (outcome) {
        if (outcome && outcome.lockFailed) return reconcileLockFailure(binding, outcome);
        return outcome;
      }, function () {
        // Web Locks/IndexedDB can reject after the synchronous task wrote
        // localStorage. That rejection is not a rollback of device data.
        return reconcileLockFailure(binding,
          { lockFailed: true, taskRan: binding.wroteStore, taskResult: null });
      });
    }
    function persistenceOutcomeOk(outcome) {
      return outcome === true || !!(outcome && outcome.ok === true);
    }
    function applyMergedStore(merged, preserveActiveObjects) {
      var oldActive = activeConversation();
      var oldAssistant = null;
      if (preserveActiveObjects && activeRequest && oldActive && oldActive.id === activeRequest.conversationId) {
        oldAssistant = oldActive.messages.find(function (m) { return m.id === activeRequest.messageId; }) || null;
      }
      conversations = (merged.conversations || []).map(normalizeConversation).filter(Boolean);
      deletedConversations = merged.deletedConversations || {};
      storeRevision = Number(merged.revision) || 0;
      historyEpoch = Number(merged.historyEpoch) || 0;
      clearedAt = Number(merged.clearedAt) || 0;
      if (!conversations.some(function (c) { return c.id === activeConversationId; })) {
        activeConversationId = merged.activeId;
      }
      var active = activeConversation();
      if (oldActive && active && oldActive.id === active.id) {
        var mergedMessages = active.messages;
        Object.assign(oldActive, active);
        oldActive.messages = mergedMessages.map(function (m) {
          if (oldAssistant && m.id === oldAssistant.id) { Object.assign(oldAssistant, m); return oldAssistant; }
          return m;
        });
        conversations[conversations.indexOf(active)] = oldActive;
      }
      if (!activeConversation()) ensureActiveAfterRemoval();
      refreshMessages();
    }
    function adoptStoredNoSave(store) {
      historyEpoch = Number(store.historyEpoch) || historyEpoch;
      clearedAt = Number(store.clearedAt) || clearedAt;
      deletedConversations = store.deletedConversations || deletedConversations;
      storeRevision = Number(store.revision) || storeRevision;
      if (noSave) noSave.checked = true;
      savePreference();
      var fresh = newConversation();
      conversations = [fresh]; activeConversationId = fresh.id; editingId = null;
      input.value = ""; refreshMessages(); render(true); updateComposer();
    }
    function loadConversations() {
      var callbackBinding = currentSessionBinding();
      conversations = []; activeConversationId = null; messages = [];
      pendingMigration = false;
      if (!bootstrapped || !storageKey) return;
      var parsed = readStoredStore();
      var marker = hasMigrationMarker();
      if (parsed && parsed.noSave === true) {
        if (noSave) noSave.checked = true;
        savePreference();
        historyEpoch = Number(parsed.historyEpoch) || 0;
        clearedAt = Number(parsed.clearedAt) || 0;
        storeRevision = Number(parsed.revision) || 0;
        deletedConversations = parsed.deletedConversations || {};
        var temporary = newConversation();
        conversations = [temporary]; activeConversationId = temporary.id; refreshMessages(); return;
      }
      if (noSave && noSave.checked) {
        var fresh = newConversation(); conversations = [fresh]; activeConversationId = fresh.id; refreshMessages();
        // Upgrade path: an older stored history must be cleared and
        // verified, not merely hidden behind the No-save preference.
        persistClearedHistory("no-save").then(sessionCallback(callbackBinding, function (outcome) {
          if (!persistenceOutcomeOk(outcome) && !(outcome && outcome.partial)) {
            setStatus("Chưa xóa và xác minh được bản lưu cũ khi bật không lưu lịch sử.", true);
          } else { render(true); updateComposer(); }
        }));
        return;
      }
      if (!parsed && !marker) {
        try { parsed = JSON.parse(localStorage.getItem(CONVERSATIONS_V3_PREFIX + historyPartition) || "null"); } catch (e) {}
        if (parsed && Array.isArray(parsed.conversations)) pendingMigration = true;
      }
      if (parsed && Array.isArray(parsed.conversations)) {
        conversations = parsed.conversations.map(normalizeConversation).filter(Boolean)
          .sort(function (a, b) { return b.updatedAt - a.updatedAt; });
        activeConversationId = parsed.activeId;
        storeRevision = Number(parsed.revision) || 0;
        historyEpoch = Number(parsed.historyEpoch) || 0;
        clearedAt = Number(parsed.clearedAt) || 0;
        deletedConversations = parsed.deletedConversations || {};
        // Marker is written only after the normalized V4 store is
        // persisted and read back successfully in persistStoreLocked().
        if (!marker) pendingMigration = true;
      }
      if (!conversations.length && !marker && !parsed) {
        var legacy = [];
        try { legacy = JSON.parse(localStorage.getItem(storageKey) || "[]"); } catch (e) {}
        if (Array.isArray(legacy) && legacy.length) {
          var migrated = normalizeConversation({ id: uid(), messages: legacy });
          conversations = [migrated || newConversation()]; activeConversationId = conversations[0].id;
          pendingMigration = true;
        }
      }
      if (!conversations.length) {
        var freshEmpty = newConversation(); conversations = [freshEmpty]; activeConversationId = freshEmpty.id;
      }
      var active = activeConversation();
      if (!active || active.archived) {
        active = conversations.find(function (c) { return !c.archived; }) || conversations[0];
        activeConversationId = active.id;
      }
      refreshMessages();
      input.value = active.draft || "";
      if (pendingMigration) {
        saveMessagesNow({ migration: true }).then(sessionCallback(callbackBinding, function (ok) {
          if (!persistenceOutcomeOk(ok) && !(ok && ok.partial)) setStatus("Chưa chuyển đổi xong lịch sử cũ vì chưa lưu được bản mới. Dữ liệu cũ vẫn được giữ để thử lại.", true);
        }));
      }
    }
    function serializedStore() {
      return JSON.stringify(localStoreSnapshot());
    }
    function updateStorageInfo(serialized) {
      var bytes = core().estimateStorageBytes(serialized || serializedStore());
      var mb = (bytes / 1000000).toFixed(bytes >= 1000000 ? 1 : 2);
      if (storageInfo) storageInfo.textContent = "Lịch sử trên thiết bị: khoảng " + mb + " MB";
      return bytes;
    }
    function warnIfStorageNearLimit(serialized) {
      var bytes = updateStorageInfo(serialized);
      var level = core().storageWarningLevel(bytes);
      if (level === "critical") {
        setStatus("Bộ nhớ lịch sử trên trình duyệt gần đầy. Hãy xuất lịch sử hoặc xóa cuộc trò chuyện không cần nữa; TRI không tự xóa lịch sử của bạn.", true);
      } else if (level === "warning") {
        setStatus("Bộ nhớ lịch sử trên trình duyệt đang lớn. Bạn có thể xuất lịch sử để lưu dự phòng; TRI không tự xóa lịch sử của bạn.", true);
      }
      return level;
    }
    function persistenceError(error) {
      var quota = error && (error.name === "QuotaExceededError" || error.name === "NS_ERROR_DOM_QUOTA_REACHED" || error.code === 22 || error.code === 1014);
      setStatus(quota
        ? "Trình duyệt đã hết chỗ lưu lịch sử, nên thay đổi mới chưa được lưu. Hãy xuất lịch sử rồi xóa bớt cuộc trò chuyện; TRI không tự xóa lịch sử của bạn."
        : "Không lưu được lịch sử trên thiết bị này. Hãy xuất lịch sử để giữ bản dự phòng.", true);
    }
    function reconcileActualStoredStore(binding, expected, phase) {
      var actual = readStoredStore(binding.historyPartition);
      var outcome = core().reconcilePersistenceOutcome(expected, actual, phase);
      if (actual && core().historyWriteBindingValid(binding, currentHistoryBinding())) {
        if (actual.noSave === true) adoptStoredNoSave(actual);
        else { applyMergedStore(actual, true); renderConversationList(); }
      }
      return Object.assign({ actual: actual }, outcome);
    }
    function finishMigrationAndCleanup(binding, expected) {
      if (!pendingMigration && !pendingLegacyCleanup) return { ok: true };
      var markerOk = writeMigrationMarker("v4-verified", binding.historyPartition);
      var cleanupOk = true;
      if (markerOk) {
        try {
          localStorage.removeItem(CONVERSATIONS_V3_PREFIX + binding.historyPartition);
          localStorage.removeItem(binding.storageKey);
          if (localStorage.getItem(CONVERSATIONS_V3_PREFIX + binding.historyPartition) !== null ||
              localStorage.getItem(binding.storageKey) !== null) cleanupOk = false;
        } catch (e) { cleanupOk = false; }
      }
      if (markerOk && cleanupOk && verifyStoredStore(expected, binding.historyPartition)) {
        pendingMigration = false; pendingLegacyCleanup = false;
        return { ok: true };
      }
      pendingMigration = !markerOk;
      pendingLegacyCleanup = markerOk && !cleanupOk;
      var reconciled = reconcileActualStoredStore(binding, expected, "post-write");
      setStatus(markerOk
        ? "Lịch sử mới đã lưu và xác minh, nhưng chưa dọn xong dữ liệu cũ. TRI sẽ thử lại và không báo migration hoàn tất."
        : "Lịch sử mới đã lưu và xác minh, nhưng chưa ghi được dấu hoàn tất migration. Dữ liệu cũ vẫn được giữ để thử lại.", true);
      return { ok: false, partial: true, reconciled: true, state: reconciled.state };
    }
    function persistStoreLocked(binding, options) {
      options = options || {};
      var snapshot = binding.snapshot || localStoreSnapshot();
      if (snapshot.noSave && !options.storeControl) return true;
      var expected = null, wrote = false;
      try {
        var remote = readStoredStore(binding.historyPartition);
        var merged = remote ? core().mergeConversationStores(snapshot, remote) : snapshot;
        if (merged.noSave && !options.exitingNoSave) {
          adoptStoredNoSave(merged);
          setStatus("Chế độ không lưu lịch sử đã đồng bộ từ một tab khác.", false);
          return true;
        }
        // Preserve mutations made after this write was queued: merge the
        // current in-memory state as well when it is still the same session.
        if (core().historyWriteBindingValid(binding, currentHistoryBinding()) &&
            !(noSave && noSave.checked && !options.storeControl)) {
          merged = core().mergeConversationStores(merged, localStoreSnapshot());
        }
        applyMergedStore(merged, true);
        storeRevision = Math.max(storeRevision, Number(remote && remote.revision) || 0,
          Number(binding.baseRevision) || 0) + 1;
        expected = core().withSnapshotChecksum(localStoreSnapshot());
        var serialized = JSON.stringify(expected);
        localStorage.setItem(CONVERSATIONS_PREFIX + binding.historyPartition, serialized);
        wrote = true; binding.wroteStore = true; binding.expectedStore = expected;
        if (!verifyStoredStore(expected, binding.historyPartition)) {
          throw new Error("history-write-unverified");
        }
        var migration = finishMigrationAndCleanup(binding, expected);
        if (!migration.ok) return migration;
        warnIfStorageNearLimit(serialized);
        renderConversationList();
        return true;
      } catch (e) {
        if (wrote && expected) {
          var reconciled = reconcileActualStoredStore(binding, expected, "post-write");
          setStatus("Chưa xác minh được toàn bộ lịch sử vừa ghi; TRI đã đối chiếu lại dữ liệu thực tế trên thiết bị và không khôi phục giả.", true);
          return { ok: false, partial: true, reconciled: true, state: reconciled.state };
        }
        persistenceError(e);
        renderConversationList();
        return false;
      }
    }
    function saveMessagesNow(options) {
      if (!bootstrapped || !storageKey) return Promise.resolve(false);
      if (noSave && noSave.checked && !(options && options.storeControl)) return Promise.resolve(true);
      syncActiveConversation();
      var snapshot = localStoreSnapshot();
      return enqueueHistoryWrite(function (binding) {
        return persistStoreLocked(binding, options);
      }, options, snapshot).then(function (outcome) {
        return persistenceOutcomeOk(outcome) ? true : outcome;
      });
    }
    function persistClearedHistory(reason) {
      var capturedIds = conversations.map(function (c) { return c.id; });
      var capturedDeleted = Object.assign({}, deletedConversations);
      var targetNoSave = reason === "no-save";
      return enqueueHistoryWrite(function (binding) {
        var expected = null, wrote = false;
        try {
          var remote = readStoredStore(binding.historyPartition);
          var now = Date.now();
          var tombstones = Object.assign({}, capturedDeleted,
            remote && remote.deletedConversations || {});
          capturedIds.forEach(function (id) { tombstones[id] = now; });
          if (remote && Array.isArray(remote.conversations)) {
            remote.conversations.forEach(function (c) { tombstones[c.id] = now; });
          }
          var fresh = newConversation();
          fresh.createdAt = now + 1; fresh.updatedAt = now + 1;
          expected = core().withSnapshotChecksum({
            version: 4, schemaVersion: 4,
            revision: Math.max(storeRevision, Number(remote && remote.revision) || 0,
              Number(binding.baseRevision) || 0) + 1,
            writerId: writerId,
            historyEpoch: Math.max(historyEpoch, Number(remote && remote.historyEpoch) || 0,
              Number(binding.historyEpoch) || 0) + 1,
            clearedAt: now, noSave: targetNoSave,
            activeId: targetNoSave ? null : fresh.id,
            conversations: targetNoSave ? [] : [fresh],
            deletedConversations: tombstones,
          });
          localStorage.setItem(CONVERSATIONS_PREFIX + binding.historyPartition,
            JSON.stringify(expected));
          wrote = true; binding.wroteStore = true; binding.expectedStore = expected;
          if (!verifyStoredStore(expected, binding.historyPartition)) {
            throw new Error("history-clear-unverified");
          }
          // The clear is authoritative in V4 at this point. Apply actual
          // storage before marker/cleanup so a later failure cannot fake
          // a rollback to the pre-delete UI.
          if (targetNoSave) adoptStoredNoSave(expected);
          else {
            applyMergedStore(expected, false);
            editingId = null; input.value = ""; refreshMessages();
          }
          var markerOk = writeMigrationMarker(reason, binding.historyPartition);
          var cleanupOk = true;
          if (markerOk) {
            try {
              localStorage.removeItem(CONVERSATIONS_V3_PREFIX + binding.historyPartition);
              localStorage.removeItem(binding.storageKey);
              localStorage.removeItem(LEGACY_STORAGE_KEY);
              if (localStorage.getItem(CONVERSATIONS_V3_PREFIX + binding.historyPartition) !== null ||
                  localStorage.getItem(binding.storageKey) !== null) cleanupOk = false;
            } catch (e) { cleanupOk = false; }
          }
          if (!markerOk || !cleanupOk || !verifyStoredStore(expected, binding.historyPartition)) {
            pendingMigration = !markerOk;
            pendingLegacyCleanup = markerOk && !cleanupOk;
            var reconciled = reconcileActualStoredStore(binding, expected, "post-write");
            setStatus("Bản lưu hiện tại đã được xóa và xác minh, nhưng dấu migration hoặc dọn dữ liệu cũ chưa hoàn tất. TRI sẽ thử lại; lịch sử cũ chưa được coi là đã dọn sạch.", true);
            return { ok: false, partial: true, reconciled: true, state: reconciled.state };
          }
          pendingMigration = false; pendingLegacyCleanup = false;
          updateStorageInfo(JSON.stringify(expected));
          renderConversationList();
          return { ok: true };
        } catch (e) {
          if (wrote && expected) {
            var reconciled2 = reconcileActualStoredStore(binding, expected, "post-write");
            setStatus("Chưa xác minh được toàn bộ trạng thái xóa; TRI đã đối chiếu dữ liệu thực tế và không khôi phục giả.", true);
            return { ok: false, partial: true, reconciled: true, state: reconciled2.state };
          }
          persistenceError(e);
          return { ok: false };
        }
      }, { storeControl: true, control: true });
    }
    function saveMessages() {
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(function () { saveMessagesNow(); }, 300);
    }
    function setStatus(text, alert) {
      status.textContent = text || "";
      status.classList.toggle("is-alert", !!alert);
    }

    function closeMenus(except) {
      [[chatMenu, plusButton], [optionsMenu, optionsButton], [accountMenu, accountButton]].forEach(function (pair) {
        if (pair[0] && pair[0] !== except) pair[0].hidden = true;
        if (pair[1] && pair[0] !== except) pair[1].setAttribute("aria-expanded", "false");
      });
      document.querySelectorAll(".tri-conversation-menu").forEach(function (menu) {
        if (menu !== except) menu.hidden = true;
      });
    }
    function toggleMenu(menu, button) {
      if (!menu || !button) return;
      var opening = menu.hidden; closeMenus();
      menu.hidden = !opening; button.setAttribute("aria-expanded", String(opening));
      if (opening) {
        var first = menu.querySelector("button:not(:disabled), input:not(:disabled)");
        if (first) first.focus();
      }
    }
    if (optionsButton) optionsButton.addEventListener("click", function (e) { e.stopPropagation(); toggleMenu(optionsMenu, optionsButton); });
    if (plusButton) plusButton.addEventListener("click", function (e) { e.stopPropagation(); toggleMenu(chatMenu, plusButton); });
    if (accountButton) accountButton.addEventListener("click", function (e) { e.stopPropagation(); toggleMenu(accountMenu, accountButton); });
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".tri-chat-menu,.tri-chat-options-menu,.tri-account-menu,.tri-conversation-menu,#triChatPlus,#triChatOptions,#triAccountButton,.tri-conversation-more")) closeMenus();
    });
    document.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault(); openSidebar(); if (conversationSearch) { conversationSearch.focus(); conversationSearch.select(); }
      }
      if (e.key === "Escape") { closeMenus(); closeMobileSidebar(); }
    });
    if (privacyInfo) privacyInfo.addEventListener("click", function () {
      closeMenus();
      setStatus("Lịch sử chat lưu trên thiết bị này theo phân vùng danh tính và được giữ tới khi bạn xóa. Lưu trữ chỉ ẩn cuộc trò chuyện và có thể khôi phục. Không lưu lịch sử là chế độ tạm thời, xóa bản lưu trên thiết bị; dữ liệu xử lý tại nhà cung cấp và nhật ký kiểm toán tuân theo chính sách riêng. Xóa dữ liệu trình duyệt cũng có thể xóa lịch sử cục bộ.", true);
    });

    function applySidebarState() {
      var hidden = false;
      try { hidden = localStorage.getItem("tri-sidebar-hidden") === "1"; } catch (e) {}
      document.body.classList.toggle("tri-sidebar-hidden", hidden && !mobileQuery.matches);
      document.body.classList.remove("tri-sidebar-open");
      if (sidebarBackdrop) sidebarBackdrop.hidden = true;
      if (sidebarToggle) sidebarToggle.setAttribute("aria-expanded", String(!hidden));
    }
    function openSidebar() {
      if (mobileQuery.matches) {
        document.body.classList.add("tri-sidebar-open");
        if (sidebarBackdrop) sidebarBackdrop.hidden = false;
      } else {
        document.body.classList.remove("tri-sidebar-hidden");
        try { localStorage.setItem("tri-sidebar-hidden", "0"); } catch (e) {}
      }
    }
    function closeMobileSidebar() {
      document.body.classList.remove("tri-sidebar-open");
      if (sidebarBackdrop) sidebarBackdrop.hidden = true;
    }
    function toggleSidebar() {
      if (mobileQuery.matches) {
        if (document.body.classList.contains("tri-sidebar-open")) closeMobileSidebar(); else openSidebar();
        return;
      }
      var hidden = !document.body.classList.contains("tri-sidebar-hidden");
      document.body.classList.toggle("tri-sidebar-hidden", hidden);
      if (sidebarToggle) sidebarToggle.setAttribute("aria-expanded", String(!hidden));
      try { localStorage.setItem("tri-sidebar-hidden", hidden ? "1" : "0"); } catch (e) {}
    }
    [sidebarToggle, headerSidebar, sidebarClose].forEach(function (button) {
      if (button) button.addEventListener("click", toggleSidebar);
    });
    if (sidebarBackdrop) sidebarBackdrop.addEventListener("click", closeMobileSidebar);
    if (mobileQuery.addEventListener) mobileQuery.addEventListener("change", applySidebarState);
    applySidebarState();

    function loadPreference() {
      try {
        var pref = JSON.parse(localStorage.getItem(preferenceKey) || "{}");
        if (noSave) noSave.checked = pref.noSave === true;
      } catch (e) { if (noSave) noSave.checked = false; }
    }
    function savePreference() {
      if (!preferenceKey) return;
      try { localStorage.setItem(preferenceKey, JSON.stringify({ noSave: !!(noSave && noSave.checked), updatedAt: Date.now() })); } catch (e) {}
    }
    function cleanupHistory() {
      try {
        // Only the unsafe pre-auth bucket is cleaned. Partitioned history
        // has no age expiry and stays until the user deletes it.
        core().cleanupLegacyHistoryStorage(localStorage, STORAGE_PREFIX);
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      } catch (e) {}
    }
    function setComposerEnabled(enabled) {
      input.disabled = !enabled;
      [newButton, sidebarNew, sidebarSearchButton, renameButton, pinButton, archiveButton, deleteButton, noSave, conversationSearch, exportHistoryButton, deleteAllHistoryButton]
        .forEach(function (el) { if (el) el.disabled = !enabled; });
      updateComposer(); renderConversationList();
    }
    function bootstrapSession() {
      sessionGeneration += 1;
      var bootstrapGeneration = sessionGeneration;
      bootstrapped = false; conversations = []; messages = []; editingId = null;
      storageKey = null; preferenceKey = null; historyPartition = null;
      setComposerEnabled(false); render(true); cleanupHistory();
      return fetch("/api/chat/session", { method: "GET", headers: { accept: "application/json" } })
        .then(function (response) {
          if (bootstrapGeneration !== sessionGeneration) throw new Error("stale-session-bootstrap");
          var type = response.headers.get("content-type") || "";
          if (!response.ok || type.indexOf("application/json") < 0) throw new Error("session-bootstrap-failed");
          return response.json();
        }).then(function (session) {
          if (bootstrapGeneration !== sessionGeneration) return;
          if (!session.ok || !session.authenticated || !/^[a-f0-9]{16,64}$/.test(session.historyPartition || "")) {
            throw new Error("session-bootstrap-invalid");
          }
          historyPartition = session.historyPartition;
          storageKey = STORAGE_PREFIX + historyPartition;
          preferenceKey = PREF_PREFIX + historyPartition;
          loadPreference(); bootstrapped = true; loadConversations();
          setComposerEnabled(true); render(true); setStatus("", false); warnIfStorageNearLimit();
        }).catch(function () {
          if (bootstrapGeneration !== sessionGeneration) return;
          bootstrapped = false; conversations = []; messages = []; render(true);
          setStatus("Chưa xác thực được phiên riêng tư. Hãy tải lại trang và đăng nhập Cloudflare Access.", true);
        });
    }
    function adoptHistoryPartition(partition) {
      if (!partition || partition === historyPartition) return true;
      setStatus("Danh tính phiên đã thay đổi. TRI sẽ tải lại đúng phân vùng lịch sử.", true);
      bootstrapSession(); return false;
    }
    window.addEventListener("storage", function (event) {
      if (!bootstrapped) return;
      if (event.key === preferenceKey) {
        var wasNoSave = !!(noSave && noSave.checked);
        loadPreference();
        if (noSave && noSave.checked && !wasNoSave) {
          var stored = readStoredStore();
          if (stored && stored.noSave === true) adoptStoredNoSave(stored);
          setStatus("Chế độ không lưu lịch sử đã đồng bộ từ một tab khác.", false);
        } else if (wasNoSave && !(noSave && noSave.checked)) {
          // Exiting No-save in another tab discards this tab's temporary
          // conversation by default; it is never saved implicitly.
          if (loading) pendingNoSaveExitSync = true;
          else { loadConversations(); render(true); updateComposer(); }
        }
        return;
      }
      if (event.key !== CONVERSATIONS_PREFIX + historyPartition) return;
      var remote = null;
      try { remote = JSON.parse(event.newValue || "null"); } catch (e) {}
      if (!remote || !Array.isArray(remote.conversations)) return;
      if ((Number(remote.revision) || 0) <= storeRevision && remote.writerId === writerId) return;
      if (remote.noSave === true && (Number(remote.historyEpoch) || 0) > historyEpoch) {
        adoptStoredNoSave(remote);
        setStatus("Chế độ không lưu lịch sử đã đồng bộ từ một tab khác.", false);
        return;
      }
      if (noSave && noSave.checked) {
        if (remote.noSave === false && (Number(remote.historyEpoch) || 0) > historyEpoch) {
          if (loading) pendingNoSaveExitSync = true;
          else {
            noSave.checked = false; savePreference();
            loadConversations(); render(true); updateComposer();
          }
        }
        return;
      }
      var merged = core().mergeConversationStores(localStoreSnapshot(), remote);
      applyMergedStore(merged, true);
      renderConversationList();
      if (!loading) { editingId = null; render(false); }
      setStatus("Lịch sử đã đồng bộ từ một tab khác trên thiết bị này.", false);
    });
    function snapshotLocalHistory() {
      return {
        historyPartition: historyPartition, sessionGeneration: sessionGeneration,
        conversations: conversations, activeConversationId: activeConversationId,
        deletedConversations: Object.assign({}, deletedConversations),
        historyEpoch: historyEpoch, clearedAt: clearedAt, storeRevision: storeRevision,
        inputValue: input.value,
      };
    }
    function restoreLocalHistory(snapshot) {
      if (!snapshot || !core().sessionBindingValid(snapshot, currentSessionBinding())) return false;
      conversations = snapshot.conversations;
      activeConversationId = snapshot.activeConversationId;
      deletedConversations = snapshot.deletedConversations;
      historyEpoch = snapshot.historyEpoch; clearedAt = snapshot.clearedAt;
      storeRevision = snapshot.storeRevision; input.value = snapshot.inputValue;
      refreshMessages(); render(true); updateComposer();
      return true;
    }
    if (noSave) noSave.addEventListener("change", function () {
      if (!bootstrapped || loading) return;
      if (noSave.checked) {
        var beforeEnable = snapshotLocalHistory();
        var callbackBinding = currentSessionBinding();
        persistClearedHistory("no-save").then(sessionCallback(callbackBinding, function (outcome) {
          if (!persistenceOutcomeOk(outcome)) {
            if (outcome && outcome.partial) {
              savePreference(); render(true); updateComposer(); return;
            }
            noSave.checked = false;
            restoreLocalHistory(beforeEnable);
            setStatus("Chưa bật được không lưu lịch sử vì chưa xóa và xác minh được bản lưu trên thiết bị.", true);
            return;
          }
          savePreference();
          render(true); updateComposer();
          setStatus("Đã bật không lưu lịch sử và xóa bản lưu trên thiết bị này.", false);
        }));
        return;
      }
      var hasTemporary = conversations.some(function (c) {
        return c.messages.length > 0 || (c.draft && c.draft.trim());
      }) || !!input.value.trim();
      var keepTemporary = hasTemporary && window.confirm(
        "Giữ lại cuộc trò chuyện tạm thời này trong lịch sử? Chọn Hủy để bắt đầu cuộc trò chuyện thường mới và không lưu nội dung tạm thời.");
      var beforeExit = snapshotLocalHistory();
      historyEpoch = historyEpoch + 1;
      if (!keepTemporary) {
        var fresh = newConversation();
        conversations = [fresh]; activeConversationId = fresh.id; editingId = null;
        input.value = ""; refreshMessages();
      }
      var exitCallbackBinding = currentSessionBinding();
      saveMessagesNow({ exitingNoSave: true, storeControl: true }).then(sessionCallback(exitCallbackBinding, function (ok) {
        if (!persistenceOutcomeOk(ok)) {
          if (ok && ok.partial) { render(true); updateComposer(); return; }
          noSave.checked = true;
          restoreLocalHistory(beforeExit);
          setStatus("Chưa thoát được không lưu lịch sử vì chưa lưu và xác minh được trạng thái mới.", true);
          return;
        }
        savePreference();
        render(true); updateComposer();
        setStatus(keepTemporary
          ? "Đã giữ lại cuộc trò chuyện tạm thời theo xác nhận của bạn."
          : "Lịch sử sẽ được giữ trên thiết bị này tới khi bạn xóa. Nội dung tạm thời không được lưu lại.", false);
      }));
    });

    function exportHistory() {
      if (!bootstrapped) return;
      closeMenus();
      try {
        var payload = core().historyExportPayload(conversations, Date.now());
        var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
        var url = URL.createObjectURL(blob);
        var link = document.createElement("a");
        link.href = url;
        link.download = "tri-chat-history-" + new Date().toISOString().slice(0, 10) + ".json";
        document.body.appendChild(link); link.click(); link.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        setStatus("Đã xuất lịch sử chat trên thiết bị này.", false);
      } catch (e) { setStatus("Không xuất được lịch sử trên trình duyệt này.", true); }
    }
    function deleteAllHistory() {
      if (!bootstrapped || loading) return;
      closeMenus();
      if (!window.confirm("Xóa toàn bộ lịch sử chat trên thiết bị này? Cuộc trò chuyện đã lưu trữ cũng bị xóa. Việc này không xóa dữ liệu ở nhà cung cấp hoặc nhật ký kiểm toán.")) return;
      var beforeDelete = snapshotLocalHistory();
      var callbackBinding = currentSessionBinding();
      persistClearedHistory("delete-all").then(sessionCallback(callbackBinding, function (outcome) {
        if (!persistenceOutcomeOk(outcome)) {
          if (outcome && outcome.partial) { render(true); updateComposer(); return; }
          restoreLocalHistory(beforeDelete);
          setStatus("Chưa xóa được toàn bộ lịch sử vì chưa lưu và xác minh được trạng thái xóa.", true);
          return;
        }
        render(true); updateComposer();
        setStatus("Đã xóa toàn bộ lịch sử chat trên thiết bị này.", false);
      }));
    }
    if (exportHistoryButton) exportHistoryButton.addEventListener("click", exportHistory);
    if (deleteAllHistoryButton) deleteAllHistoryButton.addEventListener("click", deleteAllHistory);

    function conversationRow(result, archived) {
      var c = result.conversation;
      var row = document.createElement("div");
      row.className = "tri-conversation-row" + (c.id === activeConversationId ? " is-active" : "");
      row.setAttribute("role", "listitem");
      var item = document.createElement("button");
      item.type = "button"; item.className = "tri-conversation-item";
      item.disabled = loading || !bootstrapped;
      var title = document.createElement("span"); title.textContent = (c.pinned ? "📌 " : "") + c.title;
      item.appendChild(title);
      if (result.snippet) {
        var snippet = document.createElement("small"); snippet.textContent = result.snippet; item.appendChild(snippet);
      }
      item.addEventListener("click", function () { switchConversation(c.id, result.messageId); });
      var more = document.createElement("button");
      more.type = "button"; more.className = "tri-conversation-more"; more.textContent = "…";
      more.setAttribute("aria-label", "Tùy chọn " + c.title); more.dataset.tooltip = "Tùy chọn";
      more.setAttribute("aria-haspopup", "menu"); more.setAttribute("aria-expanded", "false");
      more.disabled = loading || !bootstrapped;
      var menu = document.createElement("div");
      menu.className = "tri-conversation-menu"; menu.setAttribute("role", "menu"); menu.hidden = true;
      function menuButton(label, action) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = label; b.setAttribute("role", "menuitem");
        b.addEventListener("click", function (e) { e.stopPropagation(); closeMenus(); action(c); });
        menu.appendChild(b);
      }
      menuButton("Đổi tên", renameConversation);
      menuButton(c.pinned ? "Bỏ ghim" : "Ghim", function () { c.pinned = !c.pinned; saveMessagesNow(); });
      menuButton(archived ? "Khôi phục" : "Lưu trữ", function () { setArchived(c, !archived); });
      menuButton("Xóa", deleteConversation);
      more.addEventListener("click", function (e) {
        e.stopPropagation(); var opening = menu.hidden; closeMenus();
        menu.hidden = !opening; more.setAttribute("aria-expanded", String(opening));
      });
      row.appendChild(item); row.appendChild(more); row.appendChild(menu);
      return row;
    }
    function renderConversationList() {
      if (!conversationList) return;
      conversationList.textContent = "";
      if (archivedList) archivedList.textContent = "";
      var query = conversationSearch ? conversationSearch.value.trim() : "";
      var visible = conversations.filter(function (c) { return !c.archived; })
        .sort(function (a, b) { return Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt; });
      var results = core().searchConversations(visible, query);
      if (query) {
        var heading = document.createElement("p"); heading.className = "tri-conversation-group"; heading.textContent = "Kết quả tìm kiếm";
        conversationList.appendChild(heading);
        if (!results.length) {
          var empty = document.createElement("p"); empty.className = "tri-conversation-empty"; empty.textContent = "Không tìm thấy cuộc trò chuyện.";
          conversationList.appendChild(empty);
        }
        results.forEach(function (result) { conversationList.appendChild(conversationRow(result, false)); });
      } else {
        var pinned = results.filter(function (r) { return r.conversation.pinned; });
        var rest = results.filter(function (r) { return !r.conversation.pinned; });
        if (pinned.length) {
          var ph = document.createElement("p"); ph.className = "tri-conversation-group"; ph.textContent = "Đã ghim";
          conversationList.appendChild(ph);
          pinned.forEach(function (r) { conversationList.appendChild(conversationRow(r, false)); });
        }
        var lastGroup = "";
        rest.forEach(function (result) {
          var group = core().conversationGroup(result.conversation.updatedAt, Date.now());
          if (group !== lastGroup) {
            lastGroup = group;
            var h = document.createElement("p"); h.className = "tri-conversation-group"; h.textContent = group;
            conversationList.appendChild(h);
          }
          conversationList.appendChild(conversationRow(result, false));
        });
      }
      var archived = conversations.filter(function (c) { return c.archived; })
        .sort(function (a, b) { return b.updatedAt - a.updatedAt; });
      if (archivedWrap) archivedWrap.hidden = !archived.length;
      if (archivedCount) archivedCount.textContent = archived.length ? "(" + archived.length + ")" : "";
      if (archivedList) core().searchConversations(archived, query)
        .forEach(function (r) { archivedList.appendChild(conversationRow(r, true)); });
      var active = activeConversation();
      if (pinButton) pinButton.textContent = active && active.pinned ? "📌 Bỏ ghim" : "📌 Ghim";
      if (archiveButton) archiveButton.textContent = active && active.archived ? "▣ Khôi phục" : "▣ Lưu trữ";
    }
    if (archivedToggle) archivedToggle.addEventListener("click", function () {
      var opening = archivedList.hidden; archivedList.hidden = !opening;
      archivedToggle.setAttribute("aria-expanded", String(opening));
    });
    if (conversationSearch) conversationSearch.addEventListener("input", renderConversationList);
    if (sidebarSearchButton) sidebarSearchButton.addEventListener("click", function () {
      openSidebar(); if (conversationSearch) conversationSearch.focus();
    });

    function persistDraft() {
      var active = activeConversation(); if (!active) return;
      active.draft = input.value; active.draftUpdatedAt = Date.now(); active.revision = (Number(active.revision) || 0) + 1; saveMessages();
    }
    function switchConversation(id, messageId) {
      if (loading || !bootstrapped) { closeMobileSidebar(); return; }
      var target = conversations.find(function (c) { return c.id === id; });
      if (!target) return;
      if (id !== activeConversationId) {
        persistDraft(); syncActiveConversation();
        activeConversationId = id; editingId = null; refreshMessages();
        input.value = target.draft || "";
      }
      if (messageId && target.messages.some(function (m) { return m.id === messageId; })) {
        core().switchBranch(target, messageId); refreshMessages();
        highlightMessageId = messageId;
      }
      saveMessagesNow(); render(!messageId); updateComposer(); closeMobileSidebar();
      if (messageId) {
        var row = thread.querySelector('[data-id="' + messageId + '"]');
        if (row) {
          row.scrollIntoView({ block: "center", behavior: reducedMotion ? "auto" : "smooth" });
          row.classList.add("is-search-highlight");
          if (highlightTimer) clearTimeout(highlightTimer);
          highlightTimer = setTimeout(function () { row.classList.remove("is-search-highlight"); highlightMessageId = null; }, 2400);
        }
      } else input.focus();
    }
    function createNewConversation() {
      if (loading || !bootstrapped) return;
      persistDraft(); syncActiveConversation();
      var fresh = newConversation();
      conversations.unshift(fresh); activeConversationId = fresh.id; editingId = null;
      input.value = ""; refreshMessages(); saveMessagesNow(); render(true); updateComposer();
      closeMobileSidebar(); input.focus();
    }
    function renameConversation(c) {
      if (loading || !c) return;
      var title = window.prompt("Tên cuộc trò chuyện", c.title);
      if (title === null) return;
      title = title.trim().slice(0, 80); if (!title) return;
      c.title = title; c.customTitle = true; saveMessagesNow();
    }
    function ensureActiveAfterRemoval() {
      var active = activeConversation();
      if (active && !active.archived) { refreshMessages(); return; }
      var next = conversations.find(function (c) { return !c.archived; });
      if (!next) { next = newConversation(); conversations.unshift(next); }
      activeConversationId = next.id; input.value = next.draft || ""; refreshMessages();
    }
    function setArchived(c, archived) {
      if (loading || !c) return;
      c.archived = archived; ensureActiveAfterRemoval(); render(true); updateComposer();
      var callbackBinding = currentSessionBinding();
      saveMessagesNow().then(sessionCallback(callbackBinding, function (ok) {
        if (persistenceOutcomeOk(ok)) setStatus(archived ? "Đã lưu trữ cuộc trò chuyện." : "Đã khôi phục cuộc trò chuyện.", false);
      }));
    }
    function deleteConversation(c) {
      if (loading || !c) return;
      if (!window.confirm("Xóa cuộc trò chuyện này trên thiết bị? Việc này không xóa dữ liệu ở nhà cung cấp hoặc nhật ký kiểm toán.")) return;
      var beforeDelete = snapshotLocalHistory();
      deletedConversations[c.id] = Date.now(); conversations = conversations.filter(function (item) { return item.id !== c.id; });
      ensureActiveAfterRemoval(); editingId = null; render(true); updateComposer();
      var callbackBinding = currentSessionBinding();
      saveMessagesNow().then(sessionCallback(callbackBinding, function (ok) {
        if (!persistenceOutcomeOk(ok)) {
          if (ok && ok.partial) { render(true); updateComposer(); return; }
          restoreLocalHistory(beforeDelete);
          setStatus("Chưa xóa được cuộc trò chuyện vì chưa lưu và xác minh được trạng thái xóa.", true);
          return;
        }
        setStatus("Đã xóa cuộc trò chuyện trên thiết bị này.", false);
      }));
    }
    if (newButton) newButton.addEventListener("click", function () { closeMenus(); createNewConversation(); });
    if (sidebarNew) sidebarNew.addEventListener("click", createNewConversation);
    if (renameButton) renameButton.addEventListener("click", function () { closeMenus(); renameConversation(activeConversation()); });
    if (pinButton) pinButton.addEventListener("click", function () {
      closeMenus(); var active = activeConversation(); if (!active || loading) return;
      active.pinned = !active.pinned; saveMessagesNow();
    });
    if (archiveButton) archiveButton.addEventListener("click", function () {
      closeMenus(); var active = activeConversation(); if (active) setArchived(active, !active.archived);
    });
    if (deleteButton) deleteButton.addEventListener("click", function () { closeMenus(); deleteConversation(activeConversation()); });

    function nearBottom() { return thread.scrollHeight - thread.scrollTop - thread.clientHeight < 80; }
    function scrollToBottom(smooth) {
      thread.scrollTo({ top: thread.scrollHeight, behavior: smooth && !reducedMotion ? "smooth" : "auto" });
      if (scrollButton) scrollButton.hidden = true;
    }
    var scrollTimer = null;
    thread.addEventListener("scroll", function () {
      thread.classList.add("is-scrolling");
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function () { thread.classList.remove("is-scrolling"); }, 700);
      if (scrollButton) scrollButton.hidden = nearBottom();
    });
    if (scrollButton) scrollButton.addEventListener("click", function () { scrollToBottom(true); });

    function appendInline(parent, text) {
      var pattern = /(\*\*[^*]+\*\*|\*[^*\n]+\*|_[^_\n]+_|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
      var last = 0, match;
      while ((match = pattern.exec(text)) !== null) {
        if (match.index > last) parent.appendChild(document.createTextNode(text.slice(last, match.index)));
        var token = match[0];
        if (token.indexOf("**") === 0) {
          var strong = document.createElement("strong"); strong.textContent = token.slice(2, -2); parent.appendChild(strong);
        } else if ((token.charAt(0) === "*" || token.charAt(0) === "_") && token.length > 2) {
          var em = document.createElement("em"); em.textContent = token.slice(1, -1); parent.appendChild(em);
        } else if (token.charAt(0) === "`") {
          var code = document.createElement("code"); code.textContent = token.slice(1, -1); parent.appendChild(code);
        } else {
          var split = token.indexOf("]("); var href = token.slice(split + 2, -1);
          var safeUrl = core().validExternalUrl(href);
          if (!safeUrl) parent.appendChild(document.createTextNode(token.slice(1, split)));
          else {
            var link = document.createElement("a"); link.href = safeUrl.href; link.target = "_blank"; link.rel = "noopener noreferrer";
            link.textContent = token.slice(1, split) + " (" + safeUrl.hostname + ")";
            parent.appendChild(link);
          }
        }
        last = match.index + token.length;
      }
      if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
    }
    function renderMarkdown(container, text) {
      container.textContent = "";
      var lines = String(text || "").split("\n"), list = null, listType = "";
      function closeList() { list = null; listType = ""; }
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i];
        var fence = line.trim().match(/^```([A-Za-z0-9_+-]{0,24})\s*$/);
        if (fence) {
          closeList(); var codeLines = []; i++;
          while (i < lines.length && !/^```/.test(lines[i].trim())) { codeLines.push(lines[i]); i++; }
          var wrap = document.createElement("div"); wrap.className = "tri-code-block";
          var head = document.createElement("div"); head.className = "tri-code-head";
          var lang = document.createElement("span"); lang.textContent = fence[1] || "code"; head.appendChild(lang);
          var copy = document.createElement("button"); copy.type = "button"; copy.textContent = "❐";
          copy.dataset.tooltip = "Sao chép code"; copy.setAttribute("aria-label", "Sao chép code");
          copy.dataset.copyCode = codeLines.join("\n"); head.appendChild(copy); wrap.appendChild(head);
          var pre = document.createElement("pre"); var code = document.createElement("code");
          code.textContent = codeLines.join("\n"); pre.appendChild(code); wrap.appendChild(pre);
          container.appendChild(wrap); continue;
        }
        if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1])) {
          closeList(); var tableWrap = document.createElement("div"); tableWrap.className = "tri-table-wrap";
          var table = document.createElement("table"); var rows = [line]; i += 2;
          while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { rows.push(lines[i]); i++; } i--;
          rows.forEach(function (rowText, rowIndex) {
            var tr = document.createElement("tr");
            rowText.trim().replace(/^\||\|$/g, "").split("|").forEach(function (cell) {
              var td = document.createElement(rowIndex === 0 ? "th" : "td"); appendInline(td, cell.trim()); tr.appendChild(td);
            }); table.appendChild(tr);
          }); tableWrap.appendChild(table); container.appendChild(tableWrap); continue;
        }
        var check = line.match(/^\s*[-*]\s+\[( |x|X)\]\s+(.+)$/);
        var bullet = line.match(/^\s*[-*]\s+(.+)$/);
        var numbered = line.match(/^\s*\d+[.)]\s+(.+)$/);
        if (check || bullet || numbered) {
          var type = numbered ? "ol" : "ul";
          if (!list || listType !== type) { list = document.createElement(type); listType = type; container.appendChild(list); }
          var item = document.createElement("li");
          if (check) {
            item.className = "tri-checklist-item";
            var box = document.createElement("input"); box.type = "checkbox"; box.disabled = true;
            box.checked = check[1].toLowerCase() === "x"; box.setAttribute("aria-label", check[2]);
            item.appendChild(box); appendInline(item, check[2]);
          } else appendInline(item, (bullet || numbered)[1]);
          list.appendChild(item); continue;
        }
        closeList(); if (!line.trim()) continue;
        if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { container.appendChild(document.createElement("hr")); continue; }
        var heading = line.match(/^(#{1,6})\s+(.+)$/); var quote = line.match(/^>\s?(.*)$/);
        var node = document.createElement(heading ? "h" + heading[1].length : (quote ? "blockquote" : "p"));
        appendInline(node, heading ? heading[2] : (quote ? quote[1] : line)); container.appendChild(node);
      }
      if (!container.childNodes.length) container.textContent = text || "";
    }

    var ACTION_ICONS = { copy: "❐", edit: "✎", regenerate: "⟳", retry: "↩", continue: "→", "save-edit": "✓", "cancel-edit": "×", "feedback-up": "👍", "feedback-down": "👎", details: "…" };
    function actionButton(label, action, id, pressed) {
      var button = document.createElement("button");
      button.type = "button"; button.textContent = ACTION_ICONS[action] || label;
      button.dataset.tooltip = label; button.setAttribute("aria-label", label);
      button.dataset.action = action; button.dataset.id = id; button.disabled = loading;
      if (pressed !== undefined) button.setAttribute("aria-pressed", String(pressed));
      if (action === "details") button.setAttribute("aria-expanded", "false");
      if (pressed) button.classList.add("is-selected");
      return button;
    }
    function branchNavigator(message) {
      var active = activeConversation(); if (!active) return null;
      var siblings = core().siblingsOf(active, message.id);
      if (siblings.length < 2) return null;
      var index = siblings.findIndex(function (m) { return m.id === message.id; });
      var nav = document.createElement("span"); nav.className = "tri-branch-nav";
      nav.setAttribute("aria-label", "Phiên bản " + (index + 1) + " trên " + siblings.length);
      [["‹", index - 1, "Phiên bản trước"], ["›", index + 1, "Phiên bản tiếp"]].forEach(function (spec, order) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = spec[0];
        b.dataset.tooltip = spec[2]; b.setAttribute("aria-label", spec[2]);
        b.dataset.action = "branch"; b.dataset.id = siblings[spec[1]] ? siblings[spec[1]].id : "";
        b.disabled = loading || spec[1] < 0 || spec[1] >= siblings.length;
        nav.appendChild(b);
        if (order === 0) {
          var count = document.createElement("span"); count.textContent = (index + 1) + "/" + siblings.length; nav.appendChild(count);
        }
      });
      return nav;
    }
    function responseDetails(message) {
      var panel = document.createElement("div");
      panel.className = "tri-response-details"; panel.hidden = true;
      panel.setAttribute("role", "region"); panel.setAttribute("aria-label", "Chi tiết phản hồi");
      var routing = message.routing || {};
      var source = routing.label || (message.responseSource === "tri-identity" ? "Danh tính TRI, không gọi ANGEL AI" :
        (message.responseSource ? message.responseSource : "Chưa có dữ liệu nguồn từ máy chủ"));
      var model = routing.model || "Chưa có dữ liệu model từ máy chủ";
      var routingReason = routing.reasonVi || "Chưa có lý do chọn nguồn từ máy chủ";
      var usage = message.usageLabel || (message.usageKind === "estimated" ? "Token ước tính, quota ANGEL AI chưa đối soát" :
        (message.usageKind ? message.usageKind : "Chưa có dữ liệu usage từ máy chủ"));
      var settlementRaw = message.settlementStatus || message.settlement || "";
      var settlement = settlementRaw === "SETTLED" ? "SETTLED - Đã ghi nhận vào sổ ngân sách nội bộ TRI" :
        settlementRaw === "PENDING_RECONCILIATION" ? "PENDING_RECONCILIATION - Đang giữ reservation để đối soát" :
        "Chưa được xác nhận";
      var billing = message.billingReconciliation === "pending-provider-billing" ?
        "Chưa đối soát với hóa đơn nhà cung cấp" :
        message.billingReconciliation === "not-applicable" ? "Không áp dụng" : "Chưa có dữ liệu đối soát";
      [["Nguồn phản hồi", source], ["Model", model], ["Lý do chọn nguồn", routingReason], ["Usage", usage], ["Quyết toán nội bộ TRI", settlement], ["Đối soát hóa đơn nhà cung cấp", billing],
       ["Lý do kết thúc", message.finishReason || "Chưa có dữ liệu từ máy chủ"],
       ["Trạng thái", message.status || "Chưa rõ"],
       ["Mã yêu cầu TRI", message.requestId || "Chưa có"]].forEach(function (pair) {
        var row = document.createElement("p");
        var label = document.createElement("strong"); label.textContent = pair[0] + ": ";
        row.appendChild(label); row.appendChild(document.createTextNode(pair[1]));
        panel.appendChild(row);
      });
      return panel;
    }
    function captureAnchor() {
      if (nearBottom()) return null;
      var threadRect = thread.getBoundingClientRect();
      var rows = thread.querySelectorAll(".tri-message");
      for (var i = 0; i < rows.length; i++) {
        var rect = rows[i].getBoundingClientRect();
        if (rect.bottom > threadRect.top) return { id: rows[i].dataset.id, offset: rect.top - threadRect.top };
      }
      return null;
    }
    function restoreAnchor(anchor) {
      if (!anchor) return;
      var row = thread.querySelector('[data-id="' + anchor.id + '"]'); if (!row) return;
      var delta = row.getBoundingClientRect().top - thread.getBoundingClientRect().top - anchor.offset;
      thread.scrollTop += delta;
    }
    function buildMessageRow(message) {
        var row = document.createElement("article");
        row.className = "tri-message tri-message-" + message.role; row.dataset.id = message.id;
        if (editingId === message.id) {
          var editor = document.createElement("textarea");
          editor.className = "tri-message-editor"; editor.value = message.text;
          editor.rows = Math.min(8, Math.max(2, message.text.split("\n").length + 1));
          editor.setAttribute("aria-label", "Sửa câu hỏi đã gửi"); row.appendChild(editor);
          var editActions = document.createElement("div"); editActions.className = "tri-message-actions";
          var save = document.createElement("button"); save.type = "button"; save.textContent = "Gửi";
          save.dataset.action = "save-edit"; save.dataset.id = message.id; save.className = "tri-edit-send";
          var cancel = document.createElement("button"); cancel.type = "button"; cancel.textContent = "Hủy";
          cancel.dataset.action = "cancel-edit"; cancel.dataset.id = message.id; cancel.className = "tri-edit-cancel";
          editActions.appendChild(cancel); editActions.appendChild(save); row.appendChild(editActions);
          setTimeout(function () { editor.focus(); editor.setSelectionRange(editor.value.length, editor.value.length); }, 0);
        } else {
          var bubble = document.createElement("div");
          bubble.className = message.role === "user" ? "tri-message-bubble" : "tri-assistant-content";
          if (message.role === "assistant" && !message.text && loading && activeRequest && activeRequest.messageId === message.id) {
            var waiting = document.createElement("span"); waiting.className = "tri-waiting"; waiting.textContent = "TRI đang trả lời...";
            bubble.appendChild(waiting);
          } else renderMarkdown(bubble, message.text);
          if (message.error) {
            var error = document.createElement("p"); error.className = "tri-message-error"; error.textContent = message.error;
            bubble.appendChild(error);
          }
          if (message.role === "assistant" && (message.status === "truncated" || message.status === "incomplete")) {
            var warning = document.createElement("p");
            warning.className = "tri-message-error";
            warning.textContent = message.status === "truncated"
              ? "Phản hồi đã bị cắt vì chạm giới hạn độ dài. Nội dung phía trên chưa hoàn chỉnh."
              : "Phản hồi chưa hoàn chỉnh hoặc lý do kết thúc chưa xác minh. TRI không tự tiếp tục lượt này.";
            bubble.appendChild(warning);
          }
          row.appendChild(bubble);
          var actions = document.createElement("div"); actions.className = "tri-message-actions";
          var nav = branchNavigator(message); if (nav) actions.appendChild(nav);
          actions.appendChild(actionButton("Sao chép", "copy", message.id));
          if (message.role === "user") actions.appendChild(actionButton("Sửa", "edit", message.id));
          if (message.role === "assistant" && message.status === "completed") {
            actions.appendChild(actionButton("Đánh giá tốt", "feedback-up", message.id, message.feedback === "up"));
            actions.appendChild(actionButton("Đánh giá chưa tốt", "feedback-down", message.id, message.feedback === "down"));
            actions.appendChild(actionButton("Tạo lại", "regenerate", message.id));
          }
          if (message.status === "failed" || message.status === "cancelled" || message.status === "interrupted") {
            actions.appendChild(actionButton("Thử lại", "retry", message.id));
          }
          if (message.role === "assistant" && message.status === "truncated" &&
              ["length", "max_tokens", "max_output_tokens"].indexOf(message.finishReason) >= 0) {
            actions.appendChild(actionButton("Tiếp tục", "continue", message.id));
          }
          if (message.role === "assistant") actions.appendChild(actionButton("Chi tiết phản hồi", "details", message.id));
          row.appendChild(actions);
          if (message.role === "assistant") row.appendChild(responseDetails(message));
        }
      return row;
    }
    function render(forceBottom) {
      var wasNearBottom = nearBottom(), anchor = forceBottom ? null : captureAnchor();
      refreshMessages();
      thread.textContent = "";
      if (main) {
        main.classList.toggle("has-conversation", messages.length > 0);
        main.classList.toggle("is-empty", messages.length === 0);
      }
      messages.forEach(function (message) { thread.appendChild(buildMessageRow(message)); });
      renderConversationList(); saveMessages();
      if (forceBottom || wasNearBottom) scrollToBottom(false);
      else { restoreAnchor(anchor); if (scrollButton) scrollButton.hidden = false; }
    }
    function updateMessageRow(message) {
      // Targeted finish update: replace only this row, preserving other
      // rows, text selection, focus and reading position.
      var row = thread.querySelector('[data-id="' + message.id + '"]');
      if (!row) return false;
      var wasNearBottom = nearBottom(), anchor = wasNearBottom ? null : captureAnchor();
      var selection = window.getSelection ? String(window.getSelection()) : "";
      var focused = document.activeElement;
      var focusInsideRow = focused && row.contains(focused);
      var next = buildMessageRow(message);
      row.replaceWith(next);
      if (focusInsideRow) {
        var replacement = next.querySelector('[data-action="' + (focused.dataset.action || "") + '"]') ||
          next.querySelector("button:not(:disabled)");
        if (replacement && !selection) replacement.focus();
      }
      if (wasNearBottom) scrollToBottom(false);
      else { restoreAnchor(anchor); if (scrollButton) scrollButton.hidden = false; }
      return true;
    }
    function updateAssistantBubble(message) {
      if (!activeRequest || activeRequest.conversationId !== activeConversationId) return;
      var row = thread.querySelector('[data-id="' + message.id + '"]');
      if (!row) { render(false); return; }
      var wasNearBottom = nearBottom();
      var bubble = row.querySelector(".tri-assistant-content");
      if (bubble) {
        if (!message.text && loading) {
          bubble.textContent = "";
          var waiting = document.createElement("span"); waiting.className = "tri-waiting"; waiting.textContent = "TRI đang trả lời...";
          bubble.appendChild(waiting);
        } else renderMarkdown(bubble, message.text);
        if (message.error) {
          var error = document.createElement("p"); error.className = "tri-message-error"; error.textContent = message.error;
          bubble.appendChild(error);
        }
      }
      saveMessages();
      if (wasNearBottom) scrollToBottom(false); else if (scrollButton) scrollButton.hidden = false;
    }
    function updateComposer() {
      input.style.height = "auto";
      input.style.height = Math.min(200, Math.max(28, input.scrollHeight)) + "px";
      send.disabled = !bootstrapped || loading || !input.value.trim() || input.value.trim().length > MAX_USER_MESSAGE_CHARS;
      send.hidden = loading;
      if (stop) stop.hidden = !loading;
    }
    input.addEventListener("compositionstart", function () { composing = true; });
    input.addEventListener("compositionend", function () { composing = false; updateComposer(); });
    input.addEventListener("input", function () {
      persistDraft(); updateComposer();
      if (input.value.trim().length > MAX_USER_MESSAGE_CHARS) {
        setStatus("Câu hỏi dài " + input.value.trim().length + " ký tự, vượt giới hạn gửi " + MAX_USER_MESSAGE_CHARS + " ký tự. Nội dung vẫn được giữ nguyên, hãy rút ngắn trước khi gửi.", true);
      }
    });
    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing && !composing && event.keyCode !== 229) {
        event.preventDefault(); if (!send.disabled) form.requestSubmit();
      }
    });
    if (stop) stop.addEventListener("click", function () {
      setStatus("Đang yêu cầu dừng...", false); if (controller) controller.abort();
    });
    window.addEventListener("beforeunload", function () { if (bootstrapped && !(noSave && noSave.checked)) saveMessagesNow(); });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden" && bootstrapped && !(noSave && noSave.checked)) saveMessagesNow();
    });

    function contextBefore(user) {
      var active = activeConversation(); if (!active) return "";
      var byId = {}; active.messages.forEach(function (m) { byId[m.id] = m; });
      var ancestors = [], cursor = byId[user.parentMessageId], seen = {};
      while (cursor && !seen[cursor.id]) { seen[cursor.id] = true; ancestors.unshift(cursor); cursor = byId[cursor.parentMessageId]; }
      return core().buildContext(ancestors, MAX_CONTEXT_CHARS, MAX_CONTEXT_MESSAGES);
    }
    function safeError(reason, httpStatus) {
      if (httpStatus === 401) return "Phiên đăng nhập đã hết hạn. Hãy tải lại trang và đăng nhập lại.";
      if (reason === "model-not-enabled-or-approved") return "Nguồn trí tuệ đã chọn đang tắt hoặc chưa được phê duyệt. TRI không tự chuyển sang nguồn khác.";
      if (reason === "budget-exceeded") return "Nguồn trí tuệ đã chọn đã chạm trần ngân sách. TRI không tự chuyển sang nguồn khác.";
      if (reason === "angel-ai-quota-exceeded") return "ANGEL AI đã chạm hạn mức pilot. TRI không tự chuyển sang nguồn khác.";
      if (reason === "concurrency-limit-1") return "TRI đang xử lý một lượt khác. Hãy chờ lượt hiện tại hoàn thành.";
      if (reason === "emergency-stop") return "Emergency Stop đang bật: lượt gọi mới đã bị chặn, chưa gọi nhà cung cấp.";
      if (reason === "integrated-gateway-not-configured") return "Cổng tích hợp chưa cấu hình trên Preview này.";
      if (/angel-ai-http-40[13]/.test(reason)) return "Nguồn trí tuệ chưa chấp nhận quyền truy cập.";
      if (/angel-ai-http-429/.test(reason)) return "TRI đã đạt giới hạn sử dụng hiện tại. Bạn có thể thử lại sau.";
      if (/angel-ai-http-5\d\d/.test(reason)) return "Nguồn trí tuệ đang gặp lỗi. Bạn có thể thử lại.";
      if (reason === "angel-ai-empty-response") return "Nguồn trí tuệ trả về phản hồi rỗng. Bạn có thể thử lại.";
      if (reason === "angel-ai-request-failed") return "Kết nối bị gián đoạn. Bạn có thể thử lại.";
      return "Lượt gọi chưa hoàn thành. Bạn có thể thử lại.";
    }
    function addMessage(role, text, parentMessageId, statusValue) {
      var active = activeConversation(); if (!active) return null;
      var message = {
        id: uid(), conversationId: active.id, parentMessageId: parentMessageId || null,
        role: role, text: text, ts: Date.now(), createdAt: Date.now(), updatedAt: Date.now(),
        status: statusValue || "completed", settlement: "", settlementStatus: "", error: "",
        usageLabel: "", usageKind: "", responseSource: "", billingReconciliation: "", requestId: "", finishReason: "", feedback: "", routing: null,
      };
      active.messages.push(message); active.activeLeafId = message.id; active.updatedAt = Date.now();
      active.revision = (Number(active.revision) || 0) + 1;
      active.selectedChildByParent = active.selectedChildByParent || {};
      if (message.parentMessageId) active.selectedChildByParent[message.parentMessageId] = message.id;
      if (!active.customTitle) active.title = titleFromMessages(active.messages);
      refreshMessages(); return message;
    }
    function previousRouteBefore(user) {
      var active = activeConversation(); if (!active) return "";
      var byId = {}; active.messages.forEach(function (m) { byId[m.id] = m; });
      var cursor = byId[user.parentMessageId], seen = {};
      while (cursor && !seen[cursor.id]) {
        seen[cursor.id] = true;
        if (cursor.role === "assistant" && cursor.routing && cursor.routing.provider &&
            cursor.routing.provider !== "tri-identity") return cursor.routing.provider;
        cursor = byId[cursor.parentMessageId];
      }
      return "";
    }
    function sendTurn(user, modelOverride) {
      var active = activeConversation();
      if (!bootstrapped || !active || !user || loading) return Promise.resolve();
      var context = contextBefore(user);
      var previousRoute = previousRouteBefore(user);
      var assistant = addMessage("assistant", "", user.id, "streaming");
      loading = true; controller = new AbortController();
      activeRequest = { conversationId: active.id, messageId: assistant.id, userMessageId: user.id };
      var activeSse = null;
      setStatus("TRI đang trả lời...", false); render(true); updateComposer(); renderConversationList();
      var idempotencyKey = "chat-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
      return fetch("/api/chat", {
        method: "POST", signal: controller.signal,
        headers: { "content-type": "application/json", "idempotency-key": idempotencyKey },
        body: JSON.stringify({ message: user.text, context: context, historyPartition: historyPartition, model: modelOverride || selectedModel, previousRoute: previousRoute }),
      }).then(function (response) {
        var contentType = response.headers.get("content-type") || "";
        if (response.ok && contentType.indexOf("text/event-stream") < 0) {
          assistant.status = "failed";
          assistant.error = "Phiên đăng nhập có thể đã hết hạn hoặc cổng TRI trả về định dạng không hợp lệ. Hãy tải lại trang và đăng nhập lại.";
          updateAssistantBubble(assistant); return;
        }
        if (!response.ok || !response.body) {
          return response.text().then(function (text) {
            var reason = "";
            try {
              var errorPayload = JSON.parse(text || "{}");
              reason = errorPayload.reason || "";
              if (errorPayload.routing) assistant.routing = errorPayload.routing;
            } catch (e) {}
            if (reason === "history-partition-mismatch") {
              conversations = []; messages = []; editingId = null;
              setStatus("Danh tính phiên đã thay đổi. TRI đang xác thực lại và tải đúng lịch sử.", true);
              bootstrapSession(); return;
            }
            assistant.status = "failed"; assistant.error = safeError(reason, response.status);
          });
        }
        var reader = response.body.getReader(), decoder = new TextDecoder(), buffer = "";
        var sse = core().createSseState(); activeSse = sse;
        function handleBlock(block) {
          var eventName = "message", dataLines = [];
          block.split("\n").forEach(function (line) {
            if (line.indexOf("event:") === 0) eventName = line.slice(6).trim();
            if (line.indexOf("data:") === 0) dataLines.push(line.slice(5).trim());
          });
          var beforeText = sse.text;
          try {
            var eventPayload = JSON.parse(dataLines.join("\n") || "{}");
            if (eventPayload.routing) assistant.routing = eventPayload.routing;
          } catch (e) {}
          core().applySseEvent(sse, eventName, dataLines.join("\n"));
          if (sse.requestId) assistant.requestId = sse.requestId;
          if (eventName === "meta" && sse.historyPartition && !adoptHistoryPartition(sse.historyPartition)) {
            assistant.status = "interrupted";
            assistant.error = "Danh tính phiên đã thay đổi nên lượt gọi bị gián đoạn để bảo vệ lịch sử.";
            if (controller) controller.abort();
          }
          if (eventName === "delta" && !sse.invalid) assistant.text += sse.text.slice(beforeText.length);
          if (eventName === "settlement" && !sse.invalid) {
            assistant.settlement = sse.settlement;
            assistant.settlementStatus = sse.settlement;
            var usage = sse.settlementPayload && sse.settlementPayload.usage;
            if (usage) {
              assistant.finishReason = usage.finishReason || assistant.finishReason || "";
              assistant.usageKind = usage.usageKind || ""; assistant.responseSource = usage.responseSource || "";
              assistant.billingReconciliation = usage.billingReconciliation || "";
              if (usage.responseSource === "tri-identity") {
                assistant.usageLabel = "Danh tính TRI, không gọi ANGEL AI";
              } else if (usage.usageVerification === "unverified" || usage.settlement === "PENDING_RECONCILIATION") {
                assistant.usageLabel = "Chưa xác minh - nhà cung cấp chưa trả usage đầy đủ; reservation đang được giữ để đối soát";
              } else if (usage.usageKind === "provider-reported") {
                assistant.usageLabel = "Nhà cung cấp báo cáo: input " + usage.inputTokens +
                  ", output " + usage.outputTokens +
                  (usage.reasoningTokens ? ", reasoning " + usage.reasoningTokens : "") +
                  (usage.cachedInputTokens ? ", cached input " + usage.cachedInputTokens : "") +
                  (usage.cacheWriteTokens ? ", cache write " + usage.cacheWriteTokens : "") +
                  ", billable " + usage.billableTokens + " token";
              } else if (usage.usageKind === "estimated") {
                assistant.usageLabel = "Token ước tính, quota ANGEL AI chưa đối soát";
              } else assistant.usageLabel = "";
            }
          }
          assistant.updatedAt = Date.now(); updateAssistantBubble(assistant);
        }
        function finishStream() {
          var outcome = core().finishSse(sse);
          assistant.status = outcome.status;
          if (outcome.finishReason) assistant.finishReason = outcome.finishReason;
          if (outcome.status === "truncated" || outcome.status === "incomplete") {
            assistant.settlement = outcome.settlement || "PENDING_RECONCILIATION";
            assistant.settlementStatus = assistant.settlement;
            assistant.error = "";
            setStatus(outcome.status === "truncated"
              ? "Phản hồi bị cắt vì giới hạn độ dài. Bạn có thể bấm Tiếp tục."
              : "Phản hồi chưa hoàn chỉnh hoặc lý do kết thúc chưa xác minh.", true);
          } else if (outcome.status === "completed") {
            assistant.settlement = outcome.settlement || "PENDING_RECONCILIATION";
            assistant.settlementStatus = assistant.settlement;
            setStatus(outcome.settlementMissing ? "Hoàn thành, nhưng quyết toán chưa được xác nhận." : "Hoàn thành.", false);
          } else if (outcome.status === "cancelled") {
            setStatus("Đã yêu cầu dừng. Nguồn tri thức có thể đã xử lý và tiêu hao hạn mức.", false);
          } else if (outcome.status === "failed") assistant.error = safeError(outcome.reason, 0);
          else {
            core().clearUnverifiedResponseMetadata(assistant);
            assistant.error = "Kết nối bị gián đoạn hoặc sự kiện kết thúc không hợp lệ. Bạn có thể thử lại.";
          }
          updateAssistantBubble(assistant);
        }
        function pump() {
          return reader.read().then(function (result) {
            if (result.done) { if (buffer.trim()) handleBlock(buffer); finishStream(); return; }
            buffer += decoder.decode(result.value, { stream: true });
            var parts = buffer.split("\n\n"); buffer = parts.pop() || "";
            parts.forEach(handleBlock); return pump();
          });
        }
        return pump();
      }).catch(function (err) {
        if (err && err.name === "AbortError") {
          assistant.status = "cancelled";
          setStatus("Đã yêu cầu dừng. Nguồn tri thức có thể đã xử lý và tiêu hao hạn mức.", false);
        } else if (activeSse && activeSse.terminal === "done" && !activeSse.invalid) {
          var terminalOutcome = core().finishSse(activeSse);
          assistant.status = terminalOutcome.status;
          if (terminalOutcome.finishReason) assistant.finishReason = terminalOutcome.finishReason;
          assistant.settlement = activeSse.settlement || "PENDING_RECONCILIATION";
          assistant.settlementStatus = assistant.settlement;
          setStatus(activeSse.settlement ? "Hoàn thành." : "Hoàn thành, nhưng quyết toán chưa được xác nhận.", false);
        } else {
          assistant.status = activeSse ? "interrupted" : "failed";
          core().clearUnverifiedResponseMetadata(assistant);
          assistant.error = "Không kết nối được cổng TRI trên Preview. Bạn có thể thử lại.";
        }
      }).then(function () {
        loading = false; controller = null;
        var finishedConversationId = activeRequest && activeRequest.conversationId;
        activeRequest = null;
        if (finishedConversationId === activeConversationId) {
          updateMessageRow(assistant);
          var activeElement = document.activeElement;
          if ((!activeElement || activeElement === document.body || activeElement === send || activeElement === stop) &&
              (!window.getSelection || !String(window.getSelection()))) input.focus();
        }
        updateComposer(); renderConversationList();
        if (pendingNoSaveExitSync) {
          pendingNoSaveExitSync = false;
          if (noSave) noSave.checked = false;
          savePreference(); loadConversations(); render(true); updateComposer();
        } else saveMessagesNow();
      });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault(); event.stopPropagation();
      var text = input.value.trim(), active = activeConversation();
      if (!bootstrapped || !active || !text || loading) return;
      if (text.length > MAX_USER_MESSAGE_CHARS) {
        setStatus("Câu hỏi dài " + text.length + " ký tự, vượt giới hạn gửi " + MAX_USER_MESSAGE_CHARS + " ký tự. Nội dung vẫn được giữ nguyên, hãy rút ngắn trước khi gửi.", true);
        return;
      }
      var parent = messages.length ? messages[messages.length - 1].id : null;
      var user = addMessage("user", text, parent, "completed");
      active.draft = ""; input.value = ""; updateComposer();
      sendTurn(user);
    }, true);

    function copyText(text, button) {
      if (!navigator.clipboard || !navigator.clipboard.writeText) {
        setStatus("Trình duyệt chưa cho phép sao chép tự động.", true); return;
      }
      navigator.clipboard.writeText(text).then(function () {
        if (button) {
          var old = button.textContent; button.textContent = "✓"; button.classList.add("is-copied");
          setTimeout(function () { button.textContent = old; button.classList.remove("is-copied"); }, 1200);
        }
        setStatus("Đã sao chép nội dung.", false);
      }).catch(function () { setStatus("Trình duyệt chưa cho phép sao chép tự động.", true); });
    }
    thread.addEventListener("click", function (event) {
      var codeButton = event.target.closest("button[data-copy-code]");
      if (codeButton) { copyText(codeButton.dataset.copyCode || "", codeButton); return; }
      var button = event.target.closest("button[data-action]");
      if (!button || loading) return;
      var active = activeConversation(); if (!active) return;
      if (button.dataset.action === "branch") {
        core().switchBranch(active, button.dataset.id); editingId = null;
        saveMessagesNow(); render(false); setStatus("Đã chuyển phiên bản, không gọi AI.", false); return;
      }
      var message = active.messages.find(function (m) { return m.id === button.dataset.id; });
      if (!message) return;
      if (button.dataset.action === "details") {
        var detailsPanel = button.closest(".tri-message").querySelector(".tri-response-details");
        if (detailsPanel) {
          detailsPanel.hidden = !detailsPanel.hidden;
          button.setAttribute("aria-expanded", String(!detailsPanel.hidden));
        }
      }
      else if (button.dataset.action === "copy") copyText(message.text, button);
      else if (button.dataset.action === "feedback-up" || button.dataset.action === "feedback-down") {
        var value = button.dataset.action === "feedback-up" ? "up" : "down";
        message.feedback = message.feedback === value ? "" : value;
        message.updatedAt = Date.now();
        saveMessagesNow(); updateMessageRow(message);
        setStatus("Đã lưu đánh giá trên thiết bị này.", false);
      } else if (button.dataset.action === "edit") { editingId = message.id; render(false); }
      else if (button.dataset.action === "cancel-edit") { editingId = null; render(false); }
      else if (button.dataset.action === "save-edit") {
        var row = button.closest(".tri-message");
        var editor = row ? row.querySelector(".tri-message-editor") : null;
        var revised = editor ? editor.value.trim() : "";
        if (!revised) return;
        if (revised.length > MAX_USER_MESSAGE_CHARS) {
          setStatus("Câu hỏi đã sửa dài " + revised.length + " ký tự, vượt giới hạn gửi " + MAX_USER_MESSAGE_CHARS + " ký tự. Nội dung vẫn được giữ nguyên, hãy rút ngắn trước khi gửi.", true);
          return;
        }
        if (!window.confirm("Gửi câu hỏi đã sửa là một lượt gọi ANGEL AI mới và có thể tiêu hao hạn mức. Phiên bản cũ vẫn được giữ. Tri có chắc không?")) return;
        editingId = null;
        var revisedUser = addMessage("user", revised, message.parentMessageId, "completed");
        setStatus("Đã tạo nhánh mới từ câu hỏi đã sửa.", false);
        sendTurn(revisedUser);
      } else if (button.dataset.action === "continue") {
        if (message.role !== "assistant" || message.status !== "truncated" || ["length", "max_tokens", "max_output_tokens"].indexOf(message.finishReason) < 0) return;
        if (!window.confirm("Tiếp tục là một lượt gọi mới và có thể tiêu hao hạn mức. Nội dung đã bị cắt vẫn được giữ. Tri có chắc không?")) return;
        var continuation = addMessage("user",
          "Hãy tiếp tục đúng phần còn lại của phản hồi vừa bị cắt, không lặp lại phần đã viết.",
          message.id, "completed");
        var continuationModel = message.routing && message.routing.model ? message.routing.model : selectedModel;
        sendTurn(continuation, continuationModel);
      } else if (button.dataset.action === "regenerate" || button.dataset.action === "retry") {
        var user = active.messages.find(function (m) { return m.id === message.parentMessageId && m.role === "user"; });
        if (!user && message.role === "user") user = message;
        if (!user) return;
        var verb = button.dataset.action === "regenerate" ? "Tạo lại" : "Thử lại";
        if (!window.confirm(verb + " là một lượt gọi ANGEL AI mới và có thể tiêu hao hạn mức. Câu trả lời cũ vẫn được giữ. Tri có chắc không?")) return;
        active.activeLeafId = user.id; refreshMessages();
        sendTurn(user);
      }
    });

    status.textContent = ""; render(true); updateComposer(); bootstrapSession();
  });
})();
