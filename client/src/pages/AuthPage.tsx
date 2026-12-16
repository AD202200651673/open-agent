import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client.ts';
import { useAuth } from '../auth/AuthContext.tsx';
import { ThemeToggle } from '../components/ThemeToggle.tsx';

type Props = { mode: 'login' | 'register' };

export function AuthPage({ mode }: Props) {
  const registerMode = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setFieldErrors({});
    setBusy(true);
    try {
      if (registerMode && (name.trim().length < 1 || name.trim().length > 60)) {
        setFieldErrors({ name: 'Name must be 1–60 characters' });
        return;
      }
      if (registerMode && (password.length < 8 || password.length > 72)) {
        setFieldErrors({ password: 'Password must be 8–72 characters' });
        return;
      }
      if (registerMode) await register(name, email, password);
      else await login(email, password);
      navigate('/chats', { replace: true });
    } catch (reason) {
      if (reason instanceof ApiError && reason.errors.length > 0) {
        setFieldErrors(Object.fromEntries(reason.errors.filter((item) => item.field).map((item) => [item.field!, item.message])));
      } else {
        setError(reason instanceof ApiError ? reason.message : 'Unable to connect. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-background px-5 py-8">
      <header className="mx-auto flex max-w-5xl items-center justify-between">
        <Link to="/login" className="text-xl font-semibold tracking-tight">QuietChat</Link>
        <ThemeToggle />
      </header>
      <div className="mx-auto grid min-h-[calc(100vh-7rem)] max-w-5xl place-items-center">
        <section className="w-full max-w-md rounded-card border border-border bg-surface p-8 shadow-sm">
          <div className="mb-8">
            <p className="mb-2 text-sm font-medium text-accent">A calmer space to think</p>
            <h1 className="text-3xl font-semibold">{registerMode ? 'Create your account' : 'Welcome back'}</h1>
            <p className="mt-2 text-sm text-muted">
              {registerMode ? 'Start a thoughtful conversation.' : 'Sign in to continue your conversations.'}
            </p>
          </div>
          <form onSubmit={submit} className="space-y-5">
            {registerMode && (
              <label className="block text-sm font-medium">
                Name
                <input required minLength={1} maxLength={60} autoComplete="name" value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="mt-2 w-full rounded-card border border-border bg-background px-3 py-3" />
                {fieldErrors.name && <span className="mt-1 block text-sm text-danger">{fieldErrors.name}</span>}
              </label>
            )}
            <label className="block text-sm font-medium">
              Email
              <input required type="email" autoComplete="email" value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-2 w-full rounded-card border border-border bg-background px-3 py-3" />
              {fieldErrors.email && <span className="mt-1 block text-sm text-danger">{fieldErrors.email}</span>}
            </label>
            <label className="block text-sm font-medium">
              Password
              <input required type="password" minLength={registerMode ? 8 : 1} maxLength={registerMode ? 72 : undefined}
                autoComplete={registerMode ? 'new-password' : 'current-password'} value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2 w-full rounded-card border border-border bg-background px-3 py-3" />
              {fieldErrors.password && <span className="mt-1 block text-sm text-danger">{fieldErrors.password}</span>}
            </label>
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            <button disabled={busy} className="w-full rounded-card bg-accent px-4 py-3 font-medium text-accent-text disabled:opacity-60">
              {busy ? 'Please wait…' : registerMode ? 'Create account' : 'Sign in'}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-muted">
            {registerMode ? 'Already have an account? ' : 'New to QuietChat? '}
            <Link className="font-medium text-accent hover:underline" to={registerMode ? '/login' : '/register'}>
              {registerMode ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
