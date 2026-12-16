import { Icon } from './Icon.tsx';
import { IconButton } from './IconButton.tsx';
import { ThemeToggle } from './ThemeToggle.tsx';

type Props = { title: string; sidebarCollapsed: boolean; onMenuClick: () => void };

export function AppHeader({ title, sidebarCollapsed, onMenuClick }: Props) {
  return (
    <header className="flex h-18 shrink-0 items-center gap-2 px-4 sm:px-6 lg:px-10">
      <IconButton label="Open sidebar" onClick={onMenuClick} className={sidebarCollapsed ? '' : 'md:hidden'}>
        <Icon name="panel" />
      </IconButton>
      <p className="min-w-0 flex-1 truncate px-2 text-[15px] font-medium">{title}</p>
      <ThemeToggle />
    </header>
  );
}
