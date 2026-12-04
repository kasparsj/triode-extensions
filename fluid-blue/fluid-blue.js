(() => {
  'use strict';

  const size = 128;
  const mask = size - 1;
  const frameSize = 512;
  const stepsPerSecond = 30;
  const maxElapsed = 4 / stepsPerSecond;
  const turn = 2 * Math.PI;
  const defaults = { speed: 1, viscosity: 0.35, reset: 0, elapsed: 0 };

  function createFluid(context) {
    if (!context) throw new Error('Unable to create the fluid canvas.');
    const grid = new OffscreenCanvas(size, size);
    const gridContext = grid.getContext('2d');
    if (!gridContext) throw new Error('Unable to create the dye grid.');
    const image = gridContext.createImageData(size, size);
    const seed = new Float32Array(size * size);
    let dye = new Float32Array(seed.length);
    let nextDye = new Float32Array(seed.length);
    const velocityX = new Float32Array(seed.length);
    const velocityY = new Float32Array(seed.length);

    // Curl of four periodic stream-function waves. Each amplitude has its own
    // forcing and viscous decay, with faster decay at shorter wavelengths.
    const modes = [
      { x: 1, y: 1, strength: 1.4, rhythm: 0.58, phase: 0.21 },
      { x: 2, y: -1, strength: 1.2, rhythm: -0.75, phase: 2.73 },
      { x: 1, y: -3, strength: 0.72, rhythm: 0.90, phase: 4.12 },
      { x: 0, y: 2, strength: 0.62, rhythm: -0.42, phase: 5.34 },
    ].map(mode => {
      const waveNumber = Math.hypot(mode.x, mode.y);
      return {
        ...mode,
        curlX: mode.y / waveNumber,
        curlY: -mode.x / waveNumber,
        decay: waveNumber * waveNumber,
        sin: new Float32Array(seed.length),
        cos: new Float32Array(seed.length),
        amplitude: mode.strength,
      };
    });

    for (let y = 0; y < size; y++) {
      const v = y * turn / size;
      for (let x = 0; x < size; x++) {
        const u = x * turn / size;
        const i = y * size + x;
        const warp = 1.8 * Math.sin(u + v) + 1.1 * Math.cos(2 * v - u);
        const bands = Math.sin(3 * u + 2 * v + warp);
        const detail = Math.sin(7 * u - 5 * v + 2 * warp);
        const envelope = 0.68 + 0.32 * Math.sin(2 * v + Math.cos(u));
        seed[i] = envelope * (0.48 + 0.34 * bands + 0.13 * detail);
        for (const mode of modes) {
          const angle = mode.x * u + mode.y * v;
          mode.sin[i] = Math.sin(angle);
          mode.cos[i] = Math.cos(angle);
        }
      }
    }

    let elapsed;
    let reset;
    let step = 0;
    let remainder = 0;

    function advance(viscosity) {
      step++;
      const time = step / stepsPerSecond;
      velocityX.fill(0);
      velocityY.fill(0);
      for (const mode of modes) {
        const phase = mode.phase + time * mode.rhythm;
        const forcing = 0.045 * mode.strength * (0.75 + 0.25 * Math.sin(phase));
        mode.amplitude += forcing - (0.025 + 0.027 * viscosity * mode.decay) * mode.amplitude;
        const sin = Math.sin(phase) * mode.amplitude;
        const cos = Math.cos(phase) * mode.amplitude;
        for (let i = 0; i < seed.length; i++) {
          const wave = mode.sin[i] * cos + mode.cos[i] * sin;
          velocityX[i] += wave * mode.curlX;
          velocityY[i] += wave * mode.curlY;
        }
      }

      // Follow each cell back along the flow, sampling the previous dye field
      // between cells. A small input of fresh dye keeps the flow visible.
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const i = y * size + x;
          const previousX = x - velocityX[i];
          const previousY = y - velocityY[i];
          const left = Math.floor(previousX);
          const top = Math.floor(previousY);
          const fx = previousX - left;
          const fy = previousY - top;
          const x0 = left & mask;
          const x1 = (left + 1) & mask;
          const y0 = (top & mask) * size;
          const y1 = ((top + 1) & mask) * size;
          const a = dye[y0 + x0] * (1 - fx) + dye[y0 + x1] * fx;
          const b = dye[y1 + x0] * (1 - fx) + dye[y1 + x1] * fx;
          nextDye[i] = 0.991 * (a * (1 - fy) + b * fy) + 0.009 * seed[i];
        }
      }
      [dye, nextDye] = [nextDye, dye];
    }

    function colorDye() {
      const pixels = image.data;
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const i = y * size + x;
          const edge = Math.abs(dye[y * size + ((x + 1) & mask)] - dye[i])
            + Math.abs(dye[((y + 1) & mask) * size + x] - dye[i]);
          const density = Math.max(0, Math.min(1, (dye[i] - 0.13) * 2.2));
          const light = Math.min(1, density * density + edge * 0.85);
          const p = i * 4;
          pixels[p] = 4 + 39 * light * light;
          pixels[p + 1] = 10 + 191 * light;
          pixels[p + 2] = 27 + 102 * density + 123 * light;
          pixels[p + 3] = 255;
        }
      }
      gridContext.putImageData(image, 0, 0);
    }

    return (parameters) => {
      const restart = elapsed === undefined || parameters.reset !== reset;
      const delta = restart ? 0 : Math.max(0, Math.min(maxElapsed, parameters.elapsed - elapsed));
      elapsed = parameters.elapsed;
      reset = parameters.reset;
      if (restart) {
        dye.set(seed);
        for (const mode of modes) mode.amplitude = mode.strength;
        step = 0;
        remainder = 0;
      }

      remainder += delta * stepsPerSecond * parameters.speed;
      const count = Math.floor(remainder + 1e-8);
      remainder = Math.max(0, remainder - count);
      for (let i = 0; i < count; i++) advance(parameters.viscosity);
      if (restart || count > 0) colorDye();
      context.drawImage(grid, 0, 0, frameSize, frameSize);
    };
  }

  function readParameters(parameters = {}) {
    if (!parameters || typeof parameters !== 'object' || Array.isArray(parameters)) {
      throw new Error('Expected a parameters object.');
    }
    const { speed, viscosity, reset, elapsed } = { ...defaults, ...parameters };
    if (!Number.isFinite(speed) || speed < 0 || speed > 2) throw new Error('Speed must be between 0 and 2.');
    if (!Number.isFinite(viscosity) || viscosity < 0 || viscosity > 1) {
      throw new Error('Viscosity must be between 0 and 1.');
    }
    if (reset !== 0 && reset !== 1) throw new Error('Reset must be 0 or 1.');
    if (!Number.isFinite(elapsed) || elapsed < 0) throw new Error('Elapsed time must be a nonnegative number.');
    return { speed, viscosity, reset, elapsed };
  }

  if (window.parent === window) {
    const canvas = document.querySelector('#fluid');
    const render = createFluid(canvas.getContext('2d'));
    const speed = document.querySelector('#speed');
    const viscosity = document.querySelector('#viscosity');
    const started = performance.now();
    let reset = defaults.reset;
    let previousElapsed;
    function draw(now) {
      const elapsed = Math.floor((now - started) * stepsPerSecond / 1000) / stepsPerSecond;
      if (elapsed !== previousElapsed) {
        render({ speed: speed.valueAsNumber, viscosity: viscosity.valueAsNumber, reset, elapsed });
        previousElapsed = elapsed;
      }
      requestAnimationFrame(draw);
    }
    document.querySelector('#reset').addEventListener('click', () => {
      reset = 1 - reset;
      previousElapsed = undefined;
    });
    draw(started);
    return;
  }

  window.addEventListener('message', event => {
    const port = event.ports[0];
    if (event.source !== window.parent || event.data?.type !== 'triode-extension-connect' || !port) return;

    let canvas;
    let render;
    port.onmessage = ({ data }) => {
      if (data?.type !== 'render') return;
      let bitmap;
      try {
        const parameters = readParameters(data.parameters);
        canvas ??= new OffscreenCanvas(frameSize, frameSize);
        render ??= createFluid(canvas.getContext('2d'));
        render(parameters);
        bitmap = canvas.transferToImageBitmap();
        port.postMessage({ type: 'frame', bitmap }, [bitmap]);
      } catch (error) {
        bitmap?.close();
        port.postMessage({ type: 'error', message: error.message });
      }
    };
  });
})();
