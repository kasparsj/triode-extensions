# Triode Extensions

Standalone browser sketches that can send rendered frames to the [Triode Playground](https://kasparsj.github.io/triode/playground/).

## Mandelbrot

Open the [Mandelbrot viewer](mandelbrot/) from the static site. You can also serve the repository locally with `python3 -m http.server 8000` and open `http://localhost:8000/`. There is no build step.

The canvas iterates `z = z² + c` from `z = 0` until the magnitude exceeds 2 or the iteration limit is reached. Escaping points appear in grayscale. Points that reach the limit without escaping appear white.

| Parameter | Default | Effect |
| --- | ---: | --- |
| `iterations` | `100` | Escape test limit, from 0 to 1000 inclusive |
| `zoom` | `2` | Positive half-width of the view. Smaller values show a closer view. |
| `centerX` | `-1` | Real coordinate at the center |
| `centerY` | `0` | Imaginary coordinate at the center, with positive values up |
| `palette` | omitted | Send `"smooth"` for indigo, teal, and gold with a dark interior. |

The smooth palette uses a [fractional escape count](https://linas.org/art-gallery/escape/smooth.html).
Increasing the iteration limit reveals more points without recoloring points that already escaped.

## Texture Layout

Open the [Texture Layout viewer](texture-layout/) to build a repeatable mosaic. The seed generates 128 small two-color tiles, mirrors each tile in both directions, and packs them into an atlas. Each cell of a mirrored grid picks one tile from the atlas.

| Parameter | Default | Effect |
| --- | ---: | --- |
| `seed` | `42` | Integer from 0 to 65535 that selects the tile patterns and layout |
| `density` | `12` | Number of cells per side, from 4 to 32 inclusive |

The technique comes from the [hy spinning box](https://github.com/kasparsj/hy/blob/a9f40c7af4563f07f337dada044c599a543d7c89/examples/three/tx-layout.js) and its [cell-to-atlas shader](https://github.com/kasparsj/hy/blob/a9f40c7af4563f07f337dada044c599a543d7c89/src/shaders/tex/texlayout.frag). This version draws with Canvas 2D and uses a seeded color palette and an adjustable grid. The standalone viewer shows the flat texture. The Triode preset wraps it around a rotating box.

In the Playground, try the default mosaic with:

```js
await s0.initExtension('https://kasparsj.github.io/triode-extensions/texture-layout/', () => ({
  seed: 42, density: 12,
}));
src(s0).out(o0);
render(o0);
```

## Waveform Scope

Open the [Waveform Scope viewer](waveform-scope/) to blend two sine waves. The horizontal axis spans one cycle of the base sine. The default trace averages that wave with a second sine at twice its frequency. Reset defaults restores the same trace.

| Parameter | Default | Effect |
| --- | ---: | --- |
| `frequencyRatio` | `2` | Frequency of the second sine relative to the base sine, from 0.5 to 8 |
| `mix` | `0.5` | Weight of the second sine, from 0 for only the base sine to 1 for only the second sine |
| `phase` | `0` | Phase offset of the second sine, from 0 to 360 degrees |

This Canvas 2D version follows the two-sine demonstration in `kasparsj/hy`, commit `a9f40c7af4563f07f337dada044c599a543d7c89`, [`examples/scope.js` lines 20–27](https://github.com/kasparsj/hy/blob/a9f40c7af4563f07f337dada044c599a543d7c89/examples/scope.js#L20-L27). It draws the trace over opaque black so the texture can be added to feedback in Triode.

In the Playground, reproduce the default trace with the same texture the feedback preset uses.

```js
await s0.initExtension('https://kasparsj.github.io/triode-extensions/waveform-scope/', () => ({
  frequencyRatio: 2, mix: 0.5, phase: 0,
}));
src(s0).out(o0);
render(o0);
```

## Fluid Blue

Open the [Fluid Blue viewer](fluid-blue/) to watch blue and cyan dye curl through a moving flow. This Canvas 2D simulation carries dye across a grid with a periodic flow and adds a small amount of fresh dye to keep the pattern visible. Viscosity damps the smaller currents faster.

The visual reference is `examples/fluid/fluid-blue.js` in `kasparsj/hy` at commit `a9f40c7af4563f07f337dada044c599a543d7c89`. [Pinned reference (requires repository access)](https://github.com/kasparsj/hy/blob/a9f40c7af4563f07f337dada044c599a543d7c89/examples/fluid/fluid-blue.js).

The viewer starts with the same dye and flow every time. **Reset flow** returns to that start and keeps the selected speed and viscosity. Set Speed to 0 to pause and inspect the starting pattern after reset.

| Parameter | Default | Effect |
| --- | ---: | --- |
| `speed` | `1` | Simulation speed from 0 to 2. At 0, the flow pauses. |
| `viscosity` | `0.35` | Damping from 0 to 1. Higher values smooth the flow and weaken smaller currents as the simulation advances. |
| `reset` | `0` | Set to 0 or 1. A change in either direction restores the same starting frame. |
| `elapsed` | `0` | Elapsed seconds. Send increasing values at up to 30 Hz to animate the sketch. |

Use the following cue in the Playground to reproduce the standalone defaults. Each connection starts from the same state and advances independently. The simulation drops elapsed time beyond four 30 Hz intervals in a single request to bound catch-up work after a stall.

```js
const start = performance.now();
await s0.initExtension('https://kasparsj.github.io/triode-extensions/fluid-blue/', () => ({
  speed: 1, viscosity: 0.35, reset: 0,
  elapsed: Math.floor((performance.now() - start) * 0.03) / 30,
}));
src(s0).out(o0);
render(o0);
```

## Image Palette

Open the [Image Palette viewer](image-palette/) to extract colors from the included sunset illustration or a local image. The browser reads the selected file on your device. **Use sample** returns to the included image.

| Parameter | Default | Effect |
| --- | ---: | --- |
| `swatchCount` | `5` | Requested number of swatches, from 2 to 20 inclusive. |

Images are sampled in sRGB at up to 512 pixels on the longest side. Color Thief clusters the sampled colors in RGB and skips near-white pixels when other visible colors are available. Swatches run left to right from highest to lowest sampled population, with ties sorted by red, green, then blue. The same decoded image and count produce the same strip. Cluster averages can change when the count changes.

Small images are sampled at their original size. Images with fewer colors can produce fewer swatches, including a single swatch for a solid image. If every cluster is empty, the first visible sampled pixel fills the strip. Files the browser cannot decode and images with no sampled pixel whose alpha is at least 125 out of 255 show a message and keep the last valid image and palette. To check a known input, pick [known-colors.png](image-palette/known-colors.png) at a count of 4 or higher. Its swatches are red `#df434c`, green `#309e75`, blue `#4966d3`, and gold `#e6ad3b`.

Both the standalone viewer and the hosted sketch use the same extraction and draw an opaque 512 × 1 strip. Swatches divide the width at whole pixels. The hosted sketch extracts from the input bitmap when supplied and uses the included sample otherwise. The standalone viewer opens at the same URL with its upload and sample controls.

For local review, check out the candidate Playground and Extensions branches side by side. From Playground, run `git submodule update --init` and `npm ci`. Start the Playground with `npm run dev -- --port 8772` and serve the Extensions checkout from a second terminal.

```sh
./node_modules/.bin/vite ../triode-extensions --host 127.0.0.1 --port 8773 --strictPort --cors
```

The iframe has an opaque origin, so the Extensions server must allow cross-origin requests for its scripts and sample. Open [Image Palette standalone](http://127.0.0.1:8773/image-palette/) or paste this cue into the [local Playground](http://127.0.0.1:8772/) and run the whole editor buffer with Ctrl+Shift+Enter.

```js
await s0.initExtension('http://127.0.0.1:8773/image-palette/', () => ({ swatchCount: 2 }), { input: o1 });
const split = () => gradient(0).r().thresh(0.4, 0);
solid(1, 0, 0).mask(split()).add(solid(0, 1, 0).mask(split().invert())).out(o1);
src(s0).out(o0);
render(o0);
```

Run another cue that writes a different pattern to `o1`. The open connection updates the strip with the same swatch-count setting. Remove the third argument and run the initialization again to see the bundled sample.

The technique follows the [hy example](https://github.com/kasparsj/hy/blob/a9f40c7af4563f07f337dada044c599a543d7c89/examples/three/tx-colorThief.js) and its [texture helper](https://github.com/kasparsj/hy/blob/a9f40c7af4563f07f337dada044c599a543d7c89/src/three/tx.js) (requires repository access). The sunset illustration and the test image are original to this sketch and use the repository license.

The browser loads the [Color Thief 3.5.0 browser module](https://www.npmjs.com/package/colorthief/v/3.5.0) from this site. It uses its own [MIT license](image-palette/vendor/colorthief-3.5.0/LICENSE). The file is the package's `dist/index.browser.js` with the source map reference removed.

## Connect a sketch to Triode

In the Playground, initialize a source slot with the URL of a hosted sketch. Then use that source like any other texture.

```js
await s0.initExtension('https://kasparsj.github.io/triode-extensions/mandelbrot/');
src(s0).out(o0);
render(o0);
```

The Playground runs the page in a sandboxed iframe and sends a `triode-extension-connect` message with a `MessagePort`. The sketch should accept that message from its parent window. On the port, the Playground sends `{ type: 'render', parameters }` with an object of scalar values. The sketch answers with `{ type: 'frame', bitmap }` and transfers the `ImageBitmap`, or sends `{ type: 'error', message }` if rendering fails.

Mandelbrot and Waveform Scope return 640 × 480 frames. Texture Layout and Fluid Blue return 512 × 512 frames. Image Palette returns a 512 × 1 frame. Each sketch answers valid requests in order and uses its defaults for omitted parameters. With scalar parameters alone, the Playground requests the first frame when the page loads and requests another when the values change.

For a bound output, the connection message includes `input: true`. Reply with `{ type: 'ready' }` on the port so the cue can publish. Each render request includes an `input` ImageBitmap and a `requestId`. Close the input bitmap after use and echo `requestId` in the frame or error reply. The host samples only the bound output after cue publication. It limits input to a 256-pixel longest side and makes at most 10 requests per second, with one request in flight.

## Follow-up

Fluid Mandala is the next extension. Continuous input needs separate qualification at 256² and 512² pixels. The reference implementation is [fluid-mandala.js](https://github.com/kasparsj/hy/blob/a9f40c7af4563f07f337dada044c599a543d7c89/examples/fluid/fluid-mandala.js) with its [fluid pass shader](https://github.com/kasparsj/hy/blob/a9f40c7af4563f07f337dada044c599a543d7c89/src/shaders/fluid/fluidPass.frag).

## License

This repository is licensed under [Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-nc-sa/4.0/). See [LICENSE](LICENSE).
