import React, { useState } from 'react';

const N8N_WEBHOOK_BASE = (
  import.meta.env.VITE_N8N_WEBHOOK_URL || 'https://n8n.scholzgolf.de/webhook'
).replace(/\/+$/, '');

const AUTH_STORAGE_KEY = 'golfbude_auth_session';

function loadStoredSession() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.token || !parsed?.user) return null;

    // Ablaufdatum (exp) aus dem JWT prüfen, falls vorhanden
    const parts = parsed.token.split('.');
    if (parts.length === 3) {
      const payload = JSON.parse(
        atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))
      );
      if (payload?.exp && Date.now() >= payload.exp * 1000) {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        return null;
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveStoredSession(session) {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
}

function clearStoredSession() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

export default function App() {
  const initialSession = loadStoredSession();
  const [token, setToken] = useState(initialSession?.token || '');
  const [currentUser, setCurrentUser] = useState(initialSession?.user || null);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);

    try {
      const res = await fetch(`${N8N_WEBHOOK_BASE}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: loginEmail.trim().toLowerCase(),
          password: loginPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.ok || !data.token) {
        setLoginError(data.error || 'E-Mail oder Passwort ungültig.');
        return;
      }

      const session = {
        token: data.token,
        user: data.user,
      };

      saveStoredSession(session);
      setToken(data.token);
      setCurrentUser(data.user);
      setLoginPassword('');
    } catch {
      setLoginError('Verbindung zum Login-Server fehlgeschlagen.');
    } finally {
      setIsLoggingIn(false);
    }
  }

  function handleLogout() {
    clearStoredSession();
    setToken('');
    setCurrentUser(null);
    setLoginPassword('');
    setLoginError('');
  }

  // Für alle späteren authentifizierten Requests an n8n (Buchung, Storno, Guthaben)
  async function authFetch(path, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const res = await fetch(`${N8N_WEBHOOK_BASE}${path}`, {
      ...options,
      headers,
    });

    if (res.status === 401) {
      handleLogout();
      throw new Error('Sitzung abgelaufen — bitte erneut einloggen.');
    }

    return res;
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Golfbude Login
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Melde dich mit deinem Mitgliedskonto an.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">
                E-Mail
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="max@golfclub-beispiel.de"
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">
                Passwort
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {loginError && (
              <div className="rounded-lg border border-red-800/70 bg-red-950/50 px-3 py-2 text-sm text-red-300">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 font-semibold text-white hover:bg-emerald-500 transition disabled:opacity-50"
            >
              {isLoggingIn ? 'Wird angemeldet...' : 'Anmelden'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div>
            <h1 className="text-xl font-bold text-white">
              Willkommen, {currentUser.name}
            </h1>
            <p className="text-sm text-slate-400">
              {currentUser.email} · {currentUser.membership}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="rounded-xl border border-emerald-800/60 bg-emerald-950/40 px-4 py-2 text-right">
              <div className="text-xs text-emerald-300">Guthaben</div>
              <div className="text-lg font-bold text-emerald-200">
                {Number(currentUser.credits ?? 0).toFixed(2)} €
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700 transition"
            >
              Abmelden
            </button>
          </div>
        </header>

        <main className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-lg font-semibold text-white mb-2">
            Login &amp; Session aktiv
          </h2>
          <p className="text-sm text-slate-400">
            Dein JWT-Token ist gespeichert und wird über{' '}
            <code className="rounded bg-slate-800 px-1.5 py-0.5 text-emerald-300">
              authFetch(...)
            </code>{' '}
            automatisch bei Buchungs- und Shop-Anfragen an{' '}
            <code className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-200">
              {N8N_WEBHOOK_BASE}
            </code>{' '}
            mitgesendet.
          </p>
        </main>
      </div>
    </div>
  );
}
