export const THEME_KEY = 'theme';

export function applyStoredTheme() {
  document.documentElement.setAttribute('data-theme', localStorage.getItem(THEME_KEY) || 'light');
}
