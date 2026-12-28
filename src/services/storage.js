// ---------------------------------------------------------------------------
// Local DEMO storage helper.
// IMPORTANT: localStorage is NOT secure customer storage and is NOT synced to
// any server. Data exists only in the current browser until cleared.
// In Stage 3, replace the implementations in src/services/*Service.js with
// Supabase queries without changing the UI components.
// ---------------------------------------------------------------------------

export function readDemo(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function writeDemo(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* best-effort in demo mode */
  }
}
