// ============================================================================
// ApexTracker - Login Page (dummy auth)
//
// Two ways in, both fake:
//  1. Click a demo account card for an instant one-click login.
//  2. Type an email/password that matches one of DUMMY_USERS.
// Either way we just store the matched user in the auth store — see
// store/authStore.js for the caveat that this is not real authentication.
// ============================================================================

import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { useAuthStore, DUMMY_USERS } from '../store/authStore';

const AVATAR_COLORS = ['bg-blue-600', 'bg-purple-600'];

export default function LoginPage() {
  const router = useRouter();
  const currentUser = useAuthStore((state) => state.currentUser);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const login = useAuthStore((state) => state.login);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // Already logged in (e.g. came back after a refresh)? Skip straight through.
  useEffect(() => {
    if (hasHydrated && currentUser) {
      router.replace('/');
    }
  }, [hasHydrated, currentUser, router]);

  function handleQuickLogin(user) {
    setError('');
    login({ id: user.id, name: user.name, email: user.email });
    router.replace('/');
  }

  function handleSubmit(event) {
    event.preventDefault();

    const match = DUMMY_USERS.find(
      (user) =>
        user.email.toLowerCase() === email.trim().toLowerCase() && user.password === password
    );

    if (!match) {
      setError('Invalid credentials. Try one of the demo accounts below (password: demo123).');
      return;
    }

    setError('');
    login({ id: match.id, name: match.name, email: match.email });
    router.replace('/');
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-2xl mb-3">
            A
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">ApexTracker</h1>
          <p className="text-gray-500 text-sm mt-1">Sign in to your workspace</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
            Quick demo login
          </h2>
          <div className="grid grid-cols-2 gap-3 mb-6">
            {DUMMY_USERS.map((user, index) => (
              <button
                key={user.id}
                type="button"
                onClick={() => handleQuickLogin(user)}
                className="flex flex-col items-center gap-2 border border-gray-200 rounded-lg p-4 hover:border-blue-500 hover:shadow-md transition-all"
              >
                <div
                  className={`w-10 h-10 rounded-full ${AVATAR_COLORS[index % AVATAR_COLORS.length]} flex items-center justify-center text-white font-bold`}
                >
                  {user.name[0]}
                </div>
                <span className="text-sm font-semibold text-gray-800">{user.name}</span>
                <span className="text-xs text-gray-400">{user.email}</span>
              </button>
            ))}
          </div>

          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200"></div>
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-2 text-gray-400 font-medium">or sign in manually</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col text-xs font-bold text-gray-400 uppercase tracking-wider gap-1">
              Email
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="alice@apex.dev"
                className="border border-gray-200 rounded-lg p-2.5 text-sm font-medium text-gray-800 normal-case focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                required
              />
            </label>

            <label className="flex flex-col text-xs font-bold text-gray-400 uppercase tracking-wider gap-1">
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="demo123"
                className="border border-gray-200 rounded-lg p-2.5 text-sm font-medium text-gray-800 normal-case focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                required
              />
            </label>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg text-sm transition-colors shadow-sm"
            >
              Sign in
            </button>
          </form>

          <p className="text-xs text-gray-400 text-center mt-5">
            Demo accounts only — no real authentication yet. Password for both:{' '}
            <span className="font-mono">demo123</span>
          </p>
        </div>
      </div>
    </div>
  );
}
