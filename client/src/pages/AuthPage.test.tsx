import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { AuthPage } from './AuthPage.tsx';
import { ThemeProvider } from '../theme/ThemeProvider.tsx';

const { googleLogin } = vi.hoisted(() => ({ googleLogin: vi.fn() }));

vi.mock('../auth/AuthContext.tsx', () => ({
  useAuth: () => ({
    user: null,
    loading: false,
    login: vi.fn(),
    register: vi.fn(),
    googleLogin,
    logout: vi.fn(),
  }),
}));

vi.mock('@react-oauth/google', async () => {
  const React = await import('react');
  return {
    GoogleOAuthProvider: ({ children }: { children: ReactNode }) =>
      React.createElement(React.Fragment, null, children),
    GoogleLogin: ({ onSuccess }: { onSuccess: (response: { credential: string }) => void }) =>
      React.createElement(
        'button',
        { type: 'button', onClick: () => onSuccess({ credential: 'google-id-token' }) },
        'Continue with Google',
      ),
  };
});

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <ThemeProvider>
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/chats" element={<p>Chat workspace</p>} />
        </Routes>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('Google sign-in', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id');
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    googleLogin.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('sends the Google credential to auth and navigates to chats', async () => {
    renderLogin();

    fireEvent.click(screen.getByRole('button', { name: 'Continue with Google' }));

    expect(await screen.findByText('Chat workspace')).toBeInTheDocument();
    expect(googleLogin).toHaveBeenCalledWith('google-id-token');
  });

  it('does not render the Google button until a client ID is configured', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
    renderLogin();

    expect(screen.queryByRole('button', { name: 'Continue with Google' })).not.toBeInTheDocument();
  });
});
