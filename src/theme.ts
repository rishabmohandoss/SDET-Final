export const C = {
  canvas: '#FFFFFF', surface: '#F7F6F4', hairline: '#E6E4DF', ink: '#1C1C1E', secondary: '#6B6B70',
  gold: '#B08D57', goldText: '#8A6A32', goldTint: '#F6EFE2', error: '#B3261E', photo: '#EDEBE7',
  glass: 'rgba(255,255,255,0.62)', glassLine: 'rgba(255,255,255,0.9)',
};

export const T = {
  large: { fontSize: 34, lineHeight: 40, fontWeight: '300' as const, color: C.ink },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '600' as const, color: C.ink },
  headline: { fontSize: 17, lineHeight: 24, fontWeight: '600' as const, color: C.ink },
  body: { fontSize: 16, lineHeight: 24, color: C.ink },
  footnote: { fontSize: 13, lineHeight: 18, color: C.secondary },
  caption: { fontSize: 12, lineHeight: 16, color: C.secondary },
};
