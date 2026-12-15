// Design tokens from the spec (section 5). styles.css uses the same values as CSS variables.
export const theme = {
  canvas: '#FFFFFF',
  surface: '#F7F6F4',
  hairline: '#E6E4DF',
  ink: '#1C1C1E',
  secondary: '#6B6B70',
  gold: '#B08D57',
  goldText: '#8A6A32',
  goldTint: '#F6EFE2',
  error: '#B3261E',
  photo: '#EDEBE7',
};

export const applyTheme = () => {
  const root = document.documentElement;
  Object.entries(theme).forEach(([k, v]) => root.style.setProperty(`--${k}`, v));
};
