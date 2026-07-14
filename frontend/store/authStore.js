// ============================================================================
// ApexTracker - Auth Store
//
// Credentials are verified server-side via POST /api/login (see api.js and
// backend/server.js) — this store just holds whichever user that call
// returned.
//
// Intentionally NOT persisted to localStorage: the session lives only in
// memory, so every fresh page load (new tab, refresh, reopening the site)
// starts logged out and lands on /login. Navigating between pages within
// the same load stays logged in, since the store isn't recreated.
// ============================================================================

import { create } from 'zustand';

export const useAuthStore = create((set) => ({
  currentUser: null, // { id, name, email } once logged in

  login: (user) => set({ currentUser: user }),
  logout: () => set({ currentUser: null }),
}));
