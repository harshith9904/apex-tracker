import '../styles/globals.css';
import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuthStore } from '../store/authStore';

export default function App({ Component, pageProps }) {
  const router = useRouter();
  const currentUser = useAuthStore((state) => state.currentUser);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const logout = useAuthStore((state) => state.logout);

  const isLoginPage = router.pathname === '/login';

  // Route guard: once we know whether a user is logged in (hasHydrated),
  // bounce anyone without a session to /login.
  useEffect(() => {
    if (hasHydrated && !currentUser && !isLoginPage) {
      router.replace('/login');
    }
  }, [hasHydrated, currentUser, isLoginPage, router]);

  function handleLogout() {
    logout();
    router.replace('/login');
  }

  // The login page renders on its own, without the app shell/nav.
  if (isLoginPage) {
    return (
      <div className="min-h-screen bg-gray-50 text-gray-900">
        <Component {...pageProps} />
      </div>
    );
  }

  // Waiting on localStorage rehydration or about to redirect to /login —
  // show a blank loading state instead of flashing protected content.
  if (!hasHydrated || !currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <nav className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shadow-sm">
        <div
          className="flex items-center gap-2 cursor-pointer"
          onClick={() => router.push('/')}
        >
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-lg">
            A
          </div>
          <span className="text-xl font-bold tracking-tight text-gray-900">
            ApexTracker
          </span>
        </div>
        <div className="flex items-center gap-4 text-sm text-gray-500">
          <span>Signed in as <strong>{currentUser.name}</strong></span>
          <button
            onClick={handleLogout}
            className="font-semibold text-gray-500 hover:text-red-600 transition-colors"
          >
            Log out
          </button>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <Component {...pageProps} />
      </main>
    </div>
  );
}
