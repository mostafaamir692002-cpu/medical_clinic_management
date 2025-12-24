export const themeTokens = {
  colors: {
    primary: 'text-blue-600',
    muted: 'text-muted-foreground',
    bg: 'bg-white',
  },
  spacing: {
    page: 'p-6',
    card: 'p-4',
  },
};

export function applyRTL(dir: 'ltr' | 'rtl') {
  document.documentElement.setAttribute('dir', dir);
}

export function setDarkMode(enabled: boolean) {
  document.documentElement.classList.toggle('dark', enabled);
}
