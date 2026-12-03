(() => {
  'use strict';

  const canvas = document.querySelector('#waveform');
  const controls = document.querySelector('#controls');
  const inputs = Array.from(controls.querySelectorAll('input'));
  const defaults = Object.fromEntries(inputs.map(input => [input.id, Number(input.defaultValue)]));
  const turn = 2 * Math.PI;

  function drawWaveform(context, { frequencyRatio, mix, phase }) {
    const { width, height } = context.canvas;
    const inset = 24;
    const span = width - 2 * inset;
    const phaseRadians = turn * phase / 360;

    context.fillStyle = '#000';
    context.fillRect(0, 0, width, height);
    context.strokeStyle = '#72f5da';
    context.lineWidth = 6;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.beginPath();
    for (let x = 0; x <= span; x += 1) {
      const angle = turn * x / span;
      const sample = (1 - mix) * Math.sin(angle) + mix * Math.sin(frequencyRatio * angle + phaseRadians);
      const y = height * (0.5 - 0.4 * sample);
      if (x === 0) context.moveTo(inset, y);
      else context.lineTo(inset + x, y);
    }
    context.stroke();
  }

  const view = canvas.getContext('2d');
  drawWaveform(view, defaults);

  function isInRange(input, value) {
    return Number.isFinite(value) && value >= Number(input.min) && value <= Number(input.max);
  }

  function updateView() {
    const parameters = Object.fromEntries(inputs.map(input => [input.id, input.valueAsNumber]));
    let valid = true;
    for (const input of inputs) {
      const inRange = isInRange(input, parameters[input.id]);
      input.setAttribute('aria-invalid', String(!inRange));
      valid = valid && inRange;
    }
    if (valid) drawWaveform(view, parameters);
  }

  controls.addEventListener('input', updateView);
  document.querySelector('#reset').addEventListener('click', () => {
    for (const input of inputs) input.value = input.defaultValue;
    updateView();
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
            if (!isInRange(input, values[input.id])) {
              throw new Error(`Invalid value for ${input.id}.`);
            }
          }
          drawWaveform(frameContext, values);
          const bitmap = await createImageBitmap(frameCanvas);
          port.postMessage({ type: 'frame', bitmap }, [bitmap]);
        } catch (error) {
          port.postMessage({ type: 'error', message: error.message });
        }
      });
    };
  });
})();
