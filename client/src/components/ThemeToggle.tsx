import { useTheme } from '../theme/ThemeProvider.tsx';
import { Icon } from './Icon.tsx';
import { IconButton } from './IconButton.tsx';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <IconButton label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} onClick={toggleTheme}>
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
    </IconButton>
  );
}
