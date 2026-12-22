import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/useTheme';

export default function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button type="button" onClick={toggleTheme} aria-label={`Switch to ${next} mode`} className={`icon-btn ${className}`}>
      <span key={theme} className="theme-icon">{theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}</span>
    </button>
  );
}
