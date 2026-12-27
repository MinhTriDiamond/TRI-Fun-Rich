// TRI-AUD-003 (GATE 2, 27/12/2026): UI ONLY release carries no backend
// configuration on any hostname. Historical backend values stay in Git
// history only; a future backend round reintroduces config under its own
// approval, keys and rollback plan.
window.LUMIEL_CONFIG = null;
window.TRI_UI_ONLY = true;
