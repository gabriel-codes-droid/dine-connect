import { useEffect, useState, type ReactNode } from 'react';
import { preferences } from '../services/preferences';
import { auth } from '../services/auth';
import { behindCurtain } from '../lib/curtain';
import { ThemeContext } from './useTheme';
import type { Theme } from '../types/theme';

function getOsTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(getOsTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    let cancelled = false;

    async function loadThemeFromDb() {
      const session = auth.getSession();
      if (!session?.authenticated) return;

      const dbTheme = await preferences.getTheme();
      if (!cancelled && dbTheme) {
        setThemeState(dbTheme);
      }
    }

    loadThemeFromDb();
    return () => {
      cancelled = true;
    };
  }, []);

  const setTheme = (t: Theme) => {
    setThemeState(t);
    if (auth.getSession()?.authenticated) {
      preferences.setTheme(t).catch(() => {});
    }
  };

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    void behindCurtain(() => setTheme(next));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
