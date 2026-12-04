import { getPaletteSync } from './vendor/colorthief-3.5.0/index.browser.js';

export function extractPalette(image, count) {
  const scale = Math.min(1, 512 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  const firstVisible = pixels.data.findIndex((value, index) => index % 4 === 3 && value >= 125);
  if (firstVisible === -1) return [];

  const colors = getPaletteSync(pixels, { colorCount: count, colorSpace: 'rgb', quality: 1 }) ?? [];
  const sorted = colors.filter(color => color.population > 0)
    .map(color => ({ ...color.rgb(), population: color.population }))
    .sort((a, b) => b.population - a.population || a.r - b.r || a.g - b.g || a.b - b.b);
  // Color Thief can return only empty clusters for very small images.
  if (!sorted.length) return [Array.from(pixels.data.slice(firstVisible - 3, firstVisible))];
  return sorted.map(({ r, g, b }) => [r, g, b]);
}
