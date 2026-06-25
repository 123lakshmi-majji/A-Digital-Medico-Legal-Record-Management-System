// src/services/eventDispatcher.js

// ---- Existing exports (unchanged) ----
export const emitDataChange = (eventName, detail = {}) => {
  // 1. Dispatch locally (same tab)
  window.dispatchEvent(new CustomEvent(eventName, { detail }));

  // 2. Broadcast to other tabs via localStorage
  try {
    const payload = { timestamp: Date.now(), detail };
    localStorage.setItem(`_event_${eventName}`, JSON.stringify(payload));
    // Optional: clean up immediately to avoid clutter
    // localStorage.removeItem(`_event_${eventName}`);
  } catch (e) {
    // Ignore storage errors (e.g., quota exceeded)
  }
};

// ---- Enhanced: getLocalData with logging ----
export const getLocalData = (key, defaultValue = []) => {
  try {
    const raw = localStorage.getItem(key);
    console.log(`🔍 getLocalData: key="${key}"`, raw ? `found (${raw.length} chars)` : 'not found');
    return raw ? JSON.parse(raw) : defaultValue;
  } catch (e) {
    console.error(`❌ getLocalData error for key "${key}":`, e);
    return defaultValue;
  }
};

// ---- Enhanced: setLocalData with logging & safety check ----
export const setLocalData = (key, data) => {
  try {
    // 🛡️ SAFETY: If data is an empty array, check if we already have non-empty data
    if (Array.isArray(data) && data.length === 0) {
      const existing = localStorage.getItem(key);
      if (existing) {
        try {
          const parsed = JSON.parse(existing);
          if (Array.isArray(parsed) && parsed.length > 0) {
            console.warn(`⚠️ setLocalData: prevented overwriting non-empty "${key}" with empty array.`);
            return; // Do NOT overwrite existing data
          }
        } catch (e) { /* ignore parse error */ }
      }
    }

    const stringified = JSON.stringify(data);
    localStorage.setItem(key, stringified);
    console.log(`✅ setLocalData: key="${key}" saved, length=${stringified.length}`);
  } catch (e) {
    console.error(`❌ setLocalData error for key "${key}":`, e);
  }
};

// ---- Listen for data-change events (local) ----
export const onDataChange = (eventName, handler) => {
  window.addEventListener(eventName, handler);
};

// ---- Remove a listener ----
export const offDataChange = (eventName, handler) => {
  window.removeEventListener(eventName, handler);
};

// ---- CROSS‑TAB SUPPORT: Listen to storage events from other tabs ----
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    // Only react to our special event keys
    if (e.key && e.key.startsWith('_event_')) {
      try {
        const eventName = e.key.replace('_event_', '');
        const data = JSON.parse(e.newValue);
        // Re‑dispatch the event in this tab so local listeners fire
        window.dispatchEvent(new CustomEvent(eventName, { detail: data.detail }));
      } catch (err) {
        // Ignore malformed data
      }
    }
  });
}