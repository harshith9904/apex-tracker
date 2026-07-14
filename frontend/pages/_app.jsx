import '../styles/globals.css';
import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuthStore } from '../store/authStore';

export default function App({ Component, pageProps }) {
  const router = useRouter();
  const currentUser = useAuthStore((state) => state.currentUser);
  const logout = useAuthStore((state) => state.logout);

  const isAuthPage = router.pathname === '/login' || router.pathname === '/signup';

  // Route guard: no in-memory session (e.g. a fresh page load) means
  // bounce straight to /login.
  useEffect(() => {
    if (!currentUser && !isAuthPage) {
      router.replace('/login');
    }
  }, [currentUser, isAuthPage, router]);

  function handleLogout() {
    logout();
    router.replace('/login');
  }

  // The login/signup pages render on their own, without the app shell/nav.
  if (isAuthPage) {
    return (
      <div className="min-h-screen bg-gray-50 text-gray-900">
        <Component {...pageProps} />
      </div>
    );
  }

  // No session yet — about to redirect to /login. Show a blank loading
  // state instead of flashing protected content.
  if (!currentUser) {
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
