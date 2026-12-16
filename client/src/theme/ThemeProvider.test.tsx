import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeToggle } from '../components/ThemeToggle.tsx';
import { ThemeProvider } from './ThemeProvider.tsx';

function setSystemTheme(dark: boolean) {
  vi.stubGlobal('matchMedia', () => ({ matches: dark }));
}

describe('theme preference', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('defaults to the system preference', () => {
    setSystemTheme(true);
    render(<ThemeProvider><ThemeToggle /></ThemeProvider>);
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('saves the toggled preference', () => {
    setSystemTheme(false);
    render(<ThemeProvider><ThemeToggle /></ThemeProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem('theme')).toBe('dark');
  });

  it('prefers a saved choice over the system preference', () => {
    window.localStorage.setItem('theme', 'light');
    setSystemTheme(true);
    render(<ThemeProvider><ThemeToggle /></ThemeProvider>);
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});
