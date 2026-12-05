import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

export type TextSize = 'normal' | 'large';
const KEY = 'gradbridge.prefs';

export interface PreferencesValue {
  textSize: TextSize;
  highContrast: boolean;
  setTextSize: (s: TextSize) => void;
  setHighContrast: (on: boolean) => void;
}
export const PreferencesContext = createContext<PreferencesValue | null>(null);

function read(): { textSize: TextSize; highContrast: boolean } {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<{ textSize: TextSize; highContrast: boolean }>;
      return {
        textSize: p.textSize === 'large' ? 'large' : 'normal',
        highContrast: !!p.highContrast,
      };
    }
  } catch {
    /* storage unavailable: fall back to defaults */
  }
  return { textSize: 'normal', highContrast: false };
}

/** Text size and high contrast. Applied to <html> as data attributes; persisted in localStorage. */
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(read);

  useEffect(() => {
    const root = document.documentElement;
    if (state.textSize === 'large') root.setAttribute('data-text', 'large');
    else root.removeAttribute('data-text');
    if (state.highContrast) root.setAttribute('data-contrast', 'high');
    else root.removeAttribute('data-contrast');
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state]);

  const setTextSize = useCallback(
    (textSize: TextSize) => setState((s) => ({ ...s, textSize })),
    [],
  );
  const setHighContrast = useCallback(
    (highContrast: boolean) => setState((s) => ({ ...s, highContrast })),
    [],
  );
  const value = useMemo(
    () => ({ ...state, setTextSize, setHighContrast }),
    [state, setTextSize, setHighContrast],
  );
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}
