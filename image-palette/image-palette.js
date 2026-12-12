import { extractPalette } from './extract-palette.js';
import { paintPalette, readSwatchCount, stripWidth } from './palette-strip.js';

let sample;
function loadSample() {
  sample ??= fetch('./sample.png').then(response => {
    if (!response.ok) throw new Error('The sample image could not be loaded.');
    return response.blob();
  }).then(blob => createImageBitmap(blob)).catch(error => {
    sample = undefined;
    throw error;
  });
  return sample;
}

function renderPalette(context, image, count) {
  const colors = extractPalette(image, count);
  paintPalette(context, colors);
  return colors.length;
}

function connectViewer() {
  const file = document.querySelector('#file');
  const count = document.querySelector('#swatchCount');
  const countLabel = document.querySelector('#count');
  const useSample = document.querySelector('#useSample');
  const preview = document.querySelector('#source');
  const strip = document.querySelector('#palette');
  const status = document.querySelector('#status');
  const previewContext = preview.getContext('2d');
  const stripContext = strip.getContext('2d');
  let current;
  let local = false;
  let request = 0;

  function updatePalette(image) {
    const value = count.valueAsNumber;
    countLabel.value = value;
    if (!image) return;
    const length = renderPalette(stripContext, image, value);
    status.textContent = `${length} ${length === 1 ? 'color' : 'colors'}`;
  }

  async function showImage(selectedFile) {
    const id = ++request;
    let image;
    try {
      image = await (selectedFile ? createImageBitmap(selectedFile) : loadSample());
      if (id !== request) {
        if (selectedFile) image.close();
        return;
      }

      updatePalette(image);
      const scale = Math.min(1, 640 / Math.max(image.width, image.height));
      preview.width = Math.max(1, Math.round(image.width * scale));
      preview.height = Math.max(1, Math.round(image.height * scale));
      previewContext.drawImage(image, 0, 0, preview.width, preview.height);
      preview.hidden = false;
      strip.hidden = false;
      if (local) current.close();
      current = image;
      local = Boolean(selectedFile);
    } catch (error) {
      if (selectedFile) image?.close();
      if (id === request) {
        if (selectedFile) file.value = '';
        status.textContent = image ? error.message : selectedFile
          ? 'This file could not be opened as an image.'
          : 'The sample image could not be loaded.';
      }
    }
  }

  file.addEventListener('change', () => {
    if (file.files.length) showImage(file.files[0]);
  });
  count.addEventListener('input', () => updatePalette(current));
  useSample.addEventListener('click', () => {
    file.value = '';
    showImage();
  });
  showImage();
}

if (window.parent === window) connectViewer();

window.addEventListener('message', event => {
  const port = event.ports[0];
  if (window.parent === window || event.source !== window.parent
    || event.data?.type !== 'triode-extension-connect' || !port) return;

  const canvas = document.createElement('canvas');
  canvas.width = stripWidth;
  canvas.height = 1;
  const context = canvas.getContext('2d');
  let queue = Promise.resolve();

  port.onmessage = ({ data }) => {
    if (data?.type !== 'render') return;
    queue = queue.then(async () => {
      const { input, requestId } = data;
      const reply = requestId === undefined ? {} : { requestId };
      let bitmap;
      try {
        const count = readSwatchCount(data.parameters);
        if (input !== undefined && !(input instanceof ImageBitmap)) {
          throw new TypeError('Expected an input ImageBitmap.');
        }
        renderPalette(context, input === undefined ? await loadSample() : input, count);
        bitmap = await createImageBitmap(canvas);
        port.postMessage({ ...reply, type: 'frame', bitmap }, [bitmap]);
        bitmap = undefined;
      } catch (error) {
        port.postMessage({ ...reply, type: 'error', message: error.message });
      } finally {
        if (input instanceof ImageBitmap) input.close();
        bitmap?.close();
      }
    });
  };
  if (event.data.input === true) port.postMessage({ type: 'ready' });
});
