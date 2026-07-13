// ============================================================================
// ApexTracker - Auth Store (dummy login, no backend auth yet)
//
// This is a client-only, demo-grade auth layer: there's no /api/login route,
// no sessions, no password hashing check on the server. We just validate
// against a hardcoded user list in the browser and remember who's "logged
// in" in localStorage (via zustand's persist middleware) so a refresh
// doesn't kick you back to the login screen.
//
// The two demo accounts map 1:1 to the Users seeded in the database
// (see backend/prisma/seed.js), so currentUser.id is a real, valid
// reporter_id / assignee_id / user_id you can use against the API.
// ============================================================================

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const DUMMY_USERS = [
  { id: 1, name: 'Alice', email: 'alice@apex.dev', password: 'demo123' },
  { id: 2, name: 'Bob', email: 'bob@apex.dev', password: 'demo123' },
];

export const useAuthStore = create(
  persist(
    (set) => ({
      currentUser: null, // { id, name, email } once logged in
      hasHydrated: false, // true once localStorage has been read on the client

      login: (user) => set({ currentUser: user }),
      logout: () => set({ currentUser: null }),
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: 'apex-tracker-auth',
      // Lets consumers (see _app.jsx) know when it's safe to trust
      // `currentUser`, avoiding a flash-redirect to /login on page load.
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
