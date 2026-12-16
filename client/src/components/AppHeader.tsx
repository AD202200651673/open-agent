import { ThemeToggle } from './ThemeToggle.tsx';

export function AppHeader({ onMenuClick }: { onMenuClick: () => void }) {
  return (
    <header className="flex items-center justify-between border-b border-border bg-surface px-4 py-3">
      <button onClick={onMenuClick} aria-label="Open menu" className="rounded-card px-2 py-1 md:hidden">☰</button>
      <span className="font-medium">Assistant</span>
      <ThemeToggle />
    </header>
  );
}
