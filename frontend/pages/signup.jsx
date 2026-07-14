// ============================================================================
// ApexTracker - Sign Up Page
//
// Creates a new user via POST /api/users (see api.js / backend/server.js),
// then logs them in immediately using the user object the API returns —
// no separate login call needed, since signup already confirms the account
// exists with a hashed password server-side.
// ============================================================================

import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { useAuthStore } from '../store/authStore';
import { signup as signupRequest } from '../api';

export default function SignupPage() {
  const router = useRouter();
  const currentUser = useAuthStore((state) => state.currentUser);
  const login = useAuthStore((state) => state.login);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Already logged in this session? Skip straight through.
  useEffect(() => {
    if (currentUser) {
      router.replace('/');
    }
  }, [currentUser, router]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const user = await signupRequest(name.trim(), email.trim(), password);
      login(user);
      router.replace('/');
    } catch (err) {
      setError(err.message || 'Could not create your account.');
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-2xl mb-3">
            A
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">ApexTracker</h1>
          <p className="text-gray-500 text-sm mt-1">Create your workspace account</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col text-xs font-bold text-gray-400 uppercase tracking-wider gap-1">
              Name
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Dave"
                className="border border-gray-200 rounded-lg p-2.5 text-sm font-medium text-gray-800 normal-case focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                required
              />
            </label>

            <label className="flex flex-col text-xs font-bold text-gray-400 uppercase tracking-wider gap-1">
              Email
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="dave@apex.dev"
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
                className="border border-gray-200 rounded-lg p-2.5 text-sm font-medium text-gray-800 normal-case focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                required
                minLength={6}
              />
            </label>

            <label className="flex flex-col text-xs font-bold text-gray-400 uppercase tracking-wider gap-1">
              Confirm Password
              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="border border-gray-200 rounded-lg p-2.5 text-sm font-medium text-gray-800 normal-case focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                required
                minLength={6}
              />
            </label>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg text-sm transition-colors shadow-sm"
            >
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="text-sm text-gray-500 text-center mt-5">
            Already have an account?{' '}
            <Link href="/login" className="font-semibold text-blue-600 hover:text-blue-800">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
