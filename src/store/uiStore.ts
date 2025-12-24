import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

interface UIState {
  theme: 'light' | 'dark';
  dir: 'ltr' | 'rtl';
  setTheme: (t: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setDir: (d: 'ltr' | 'rtl') => void;
}

export const useUIStore = create<UIState>()(
  devtools((set, get) => ({
    theme: 'light',
    dir: 'rtl',
    setTheme: (t) => {
      set({ theme: t });
      document.documentElement.classList.toggle('dark', t === 'dark');
    },
    toggleTheme: () => {
      const t = get().theme === 'light' ? 'dark' : 'light';
      get().setTheme(t);
    },
    setDir: (d) => {
      set({ dir: d });
      document.documentElement.setAttribute('dir', d);
    },
  }), { name: 'ui-store' })
);
