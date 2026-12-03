(() => {
  'use strict';

  const canvas = document.querySelector('#fractal');
  const controls = document.querySelector('#controls');
  const inputs = Array.from(controls.querySelectorAll('input'));
  const readControls = () => Object.fromEntries(inputs.map(input => [input.id, input.valueAsNumber]));
  const defaults = readControls();
  const validators = {
    iterations: value => Number.isInteger(value) && value >= 0 && value <= 1000,
    zoom: value => Number.isFinite(value) && value > 0,
    centerX: Number.isFinite,
    centerY: Number.isFinite,
  };

  function draw(context, { iterations, zoom, centerX, centerY }) {
    const { width, height } = context.canvas;
    const image = context.createImageData(width, height);
    const pixels = image.data;
    const step = zoom / (width / 2);
    const shades = new Uint8Array(iterations + 1);
    for (let count = 1; count <= iterations; count += 1) {
      shades[count] = Math.round(12 + 218 * Math.sqrt(count / iterations));
    }

    let offset = 0;
    for (let row = 0; row < height; row += 1) {
      const imaginary = centerY + (height / 2 - row - 0.5) * step;
      const imaginarySquared = imaginary * imaginary;
      for (let column = 0; column < width; column += 1) {
        const real = centerX + (column + 0.5 - width / 2) * step;
        let shade = 255;

        // The main cardioid and the period-two bulb are inside the set.
        const fromCusp = real - 0.25;
        const distance = fromCusp * fromCusp + imaginarySquared;
        const fromBulbCenter = real + 1;
        const inside = (distance < 1 && distance * (distance + fromCusp) <= imaginarySquared / 4)
          || fromBulbCenter * fromBulbCenter + imaginarySquared <= 1 / 16;

        if (!inside) {
          let x = 0;
          let y = 0;
          let xSquared = 0;
          let ySquared = 0;
          for (let count = 1; count <= iterations; count += 1) {
            y = 2 * x * y + imaginary;
            x = xSquared - ySquared + real;
            xSquared = x * x;
            ySquared = y * y;
            if (xSquared + ySquared > 4) {
              shade = shades[count];
              break;
            }
          }
        }

        pixels[offset] = shade;
        pixels[offset + 1] = shade;
        pixels[offset + 2] = shade;
        pixels[offset + 3] = 255;
        offset += 4;
      }
    }
    context.putImageData(image, 0, 0);
  }

  const view = canvas.getContext('2d');
  draw(view, defaults);
  let pendingView = 0;
  controls.addEventListener('input', () => {
    const values = readControls();
    let valid = true;
    for (const input of inputs) {
      const invalid = !validators[input.id](values[input.id]);
      input.setAttribute('aria-invalid', String(invalid));
      if (invalid) valid = false;
    }
    cancelAnimationFrame(pendingView);
    if (valid) pendingView = requestAnimationFrame(() => draw(view, values));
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
          const parameters = { ...defaults, ...data.parameters };
          for (const [key, validate] of Object.entries(validators)) {
            if (!validate(parameters[key])) throw new Error(`Invalid value for ${key}.`);
          }
          draw(frameContext, parameters);
          const bitmap = await createImageBitmap(frameCanvas);
          port.postMessage({ type: 'frame', bitmap }, [bitmap]);
        } catch (error) {
          port.postMessage({ type: 'error', message: error.message });
        }
      });
    };
  });
})();
