import { useState } from 'react';
import { ContrastIcon } from './Icons';

type Theme = 'dark' | 'light';

function current(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export function ThemeToggle({ onChange }: { onChange?: (theme: string) => void }) {
  const [theme, setTheme] = useState<Theme>(current);

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('4dxo-theme', next);
    } catch {
      /* storage unavailable: theme just won't persist */
    }
    setTheme(next);
    onChange?.(next);
  };

  return (
    <button
      type="button"
      className="corner-btn"
      onClick={toggle}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
    >
      <ContrastIcon />
    </button>
  );
}
