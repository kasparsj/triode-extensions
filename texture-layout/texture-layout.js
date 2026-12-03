(() => {
  'use strict';

  const canvas = document.querySelector('#mosaic');
  const controls = document.querySelector('#controls');
  const inputs = Array.from(controls.querySelectorAll('input'));
  const readControls = () => Object.fromEntries(inputs.map(input => [input.id, input.valueAsNumber]));
  const defaults = readControls();
  const tileCount = 128;
  const tileSize = 11;
  const halfTile = (tileSize + 1) / 2;
  const palette = ['#e7dcbf', '#dfaf54', '#d97556', '#71a9a2'];

  function seededRandom(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 2 ** 32;
    };
  }

  function buildAtlas(random) {
    const atlas = document.createElement('canvas');
    atlas.width = tileCount * tileSize;
    atlas.height = tileSize;
    const context = atlas.getContext('2d');
    for (let tile = 0; tile < tileCount; tile += 1) {
      const ink = palette[Math.floor(random() * palette.length)];
      const mask = Array.from({ length: halfTile ** 2 }, () => random() < 0.5);
      for (let y = 0; y < tileSize; y += 1) {
        for (let x = 0; x < tileSize; x += 1) {
          const index = Math.min(y, tileSize - 1 - y) * halfTile + Math.min(x, tileSize - 1 - x);
          context.fillStyle = mask[index] ? ink : '#182b30';
          context.fillRect(tile * tileSize + x, y, 1, 1);
        }
      }
    }
    return atlas;
  }

  function drawMosaic(context, { seed, density }) {
    const random = seededRandom(seed);
    const atlas = buildAtlas(random);
    const { width, height } = context.canvas;
    const halfGrid = Math.ceil(density / 2);
    const map = Array.from({ length: halfGrid ** 2 }, () => Math.floor(random() * tileCount));

    context.imageSmoothingEnabled = false;
    for (let row = 0; row < density; row += 1) {
      const top = Math.round(row * height / density);
      const bottom = Math.round((row + 1) * height / density);
      for (let column = 0; column < density; column += 1) {
        const left = Math.round(column * width / density);
        const right = Math.round((column + 1) * width / density);
        const index = Math.min(row, density - 1 - row) * halfGrid + Math.min(column, density - 1 - column);
        context.drawImage(atlas, map[index] * tileSize, 0, tileSize, tileSize,
          left, top, right - left, bottom - top);
      }
    }
  }

  function isValid(input, value) {
    return Number.isInteger(value) && value >= Number(input.min) && value <= Number(input.max);
  }

  const view = canvas.getContext('2d');
  drawMosaic(view, defaults);
  let pendingView = 0;
  controls.addEventListener('input', () => {
    const parameters = readControls();
    let valid = true;
    for (const input of inputs) {
      const invalid = !isValid(input, parameters[input.id]);
      input.setAttribute('aria-invalid', String(invalid));
      if (invalid) valid = false;
    }
    cancelAnimationFrame(pendingView);
    if (valid) pendingView = requestAnimationFrame(() => drawMosaic(view, parameters));
  });

  window.addEventListener('message', event => {
    const port = event.ports[0];
    if (window.parent === window || event.source !== window.parent
      || event.data?.type !== 'triode-extension-connect' || !port) return;

    const frameCanvas = document.createElement('canvas');
    frameCanvas.width = canvas.width;
    frameCanvas.height = canvas.height;
    const frameContext = frameCanvas.getContext('2d');
    let queue = Promise.resolve();

    port.onmessage = ({ data }) => {
      if (data?.type !== 'render') return;
      queue = queue.then(async () => {
        try {
          const { parameters = {} } = data;
          if (!parameters || typeof parameters !== 'object' || Array.isArray(parameters)) {
            throw new Error('Expected a parameters object.');
          }
          const values = { ...defaults, ...parameters };
          for (const input of inputs) {
            if (!isValid(input, values[input.id])) throw new Error(`Invalid value for ${input.id}.`);
          }
          drawMosaic(frameContext, values);
          const bitmap = await createImageBitmap(frameCanvas);
          port.postMessage({ type: 'frame', bitmap }, [bitmap]);
        } catch (error) {
          port.postMessage({ type: 'error', message: error.message });
        }
      });
    };
  });
})();
