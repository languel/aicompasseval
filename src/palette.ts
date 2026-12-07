export const MODEL_COLORS = [
  '#00c800', // Paradigm green (darkened slightly for white bg legibility)
  '#2563eb', // Cobalt
  '#dc2626', // Vermilion
  '#9333ea', // Violet
  '#ea580c', // Amber-orange
  '#0891b2', // Teal
  '#db2777', // Magenta
  '#ca8a04', // Ochre
  '#4f46e5', // Indigo
  '#059669', // Emerald
  '#be123c', // Crimson
  '#64748b', // Slate
];

export function getModelColor(index: number): string {
  return MODEL_COLORS[index % MODEL_COLORS.length];
}

export function shortModelName(model: string): string {
  return model.replace(/:latest$/, '');
}

export function formatBytes(bytes?: number): string {
  if (!bytes) return '';
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(1)} GB`;
  const mb = bytes / (1024 * 1024);
  return `${Math.round(mb)} MB`;
}
