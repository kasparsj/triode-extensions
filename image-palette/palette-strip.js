export const stripWidth = 512;

export function readSwatchCount(parameters = {}) {
  if (!parameters || typeof parameters !== 'object' || Array.isArray(parameters)) {
    throw new Error('Expected a parameters object.');
  }
  const { swatchCount = 5 } = parameters;
  if (!Number.isInteger(swatchCount) || swatchCount < 2 || swatchCount > 20) {
    throw new Error('Swatch count must be an integer from 2 to 20.');
  }
  return swatchCount;
}

export function paintPalette(context, colors) {
  if (!colors.length) throw new Error('The image has no visible colors.');

  for (const [index, [r, g, b]] of colors.entries()) {
    const start = Math.floor(index * stripWidth / colors.length);
    const end = Math.floor((index + 1) * stripWidth / colors.length);
    context.fillStyle = `rgb(${r}, ${g}, ${b})`;
    context.fillRect(start, 0, end - start, 1);
  }
}
