// Warna lama (biru, ungu, oren, cyan) dipetakan ke palet baru supaya tetap terbaca.
const legacyColors = {
  '#16d8f2': '#0e8f7e',
  '#027dfd': '#0e8f7e',
  '#8b5cf6': '#d6336c',
  '#f59e0b': '#b8860b',
  '#059669': '#2b8a57',
  '#ef4444': '#cf4a5e',
  '#148a47': '#2b8a57',
  '#d62839': '#cf4a5e',
};

export function categoryColor(color = '#5c6b61') {
  return legacyColors[color.toLowerCase()] ?? color;
}
