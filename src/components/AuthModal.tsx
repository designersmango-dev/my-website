import { useState } from 'react';
import { Lock, X } from 'lucide-react';
import { loginAdmin, setupFirstRunAdmin } from '../services/api';
import type { AuthStatus } from '../types/travel';

interface AuthModalProps {
  authStatus: AuthStatus;
  onAuthenticated: (token: string, nextStatus: AuthStatus) => void;
  onClose: () => void;
}

export function AuthModal({ authStatus, onAuthenticated, onClose }: AuthModalProps) {
  const isFirstRunSetup = !authStatus.isConfigured;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isFirstRunSetup && !authStatus.isEnvManaged && !email.trim()) {
      setError('Enter your client admin email address.');
      return;
    }

    if (isFirstRunSetup) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError('Enter a valid email address for the client admin account.');
        return;
      }
      if (password.length < 8) {
        setError('Choose a password with at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    } else if (!password) {
      setError('Enter your password to sign in.');
      return;
    }

    setSubmitting(true);
    try {
      const response = isFirstRunSetup
        ? await setupFirstRunAdmin({ email: email.trim(), password })
        : await loginAdmin({ email: email.trim() || 'admin@company.local', password });

      onAuthenticated(response.token, {
        isConfigured: response.isConfigured,
        isEnvManaged: response.isEnvManaged,
        isAuthenticated: true,
        adminEmail: response.adminEmail,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#0F5C5C]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="auth-modal-title"
                className="font-display text-xl font-semibold text-slate-950"
              >
                {isFirstRunSetup ? 'Set Up Client Admin Login' : 'Client Admin Login'}
              </h2>
              <p className="text-xs text-slate-500">
                {isFirstRunSetup
                  ? 'First-time setup to claim online editing access'
                  : 'Sign in to edit destinations, 3-month trips, and brand details'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close login dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
            >
              {error}
            </div>
          )}

          {(!authStatus.isEnvManaged || isFirstRunSetup) && (
            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 mb-1">
                Admin Email
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@company.com"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none focus:ring-2 focus:ring-[#0F5C5C]/20"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 mb-1">
              {isFirstRunSetup ? 'Create Password (min. 8 characters)' : 'Password'}
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={isFirstRunSetup ? 'new-password' : 'current-password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isFirstRunSetup ? 'Minimum 8 characters' : 'Enter password'}
              className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none focus:ring-2 focus:ring-[#0F5C5C]/20"
            />
          </div>

          {isFirstRunSetup && (
            <div>
              <label
                htmlFor="auth-confirm-password"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Confirm Password
              </label>
              <input
                id="auth-confirm-password"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0F5C5C] focus:outline-none focus:ring-2 focus:ring-[#0F5C5C]/20"
              />
            </div>
          )}

          <p className="text-xs leading-relaxed text-slate-500">
            {isFirstRunSetup
              ? 'This one-time setup locks automatically once claimed. You can also configure ADMIN_PASSWORD in server environment secrets.'
              : 'All edits save directly to the hosted server and update the public website immediately.'}
          </p>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#0F5C5C] px-4 py-2 text-sm font-medium text-white hover:bg-[#0B4646] disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : isFirstRunSetup
                  ? 'Create Admin Account'
                  : 'Sign In'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
