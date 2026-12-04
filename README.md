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

## Connect a sketch to Triode

In the Playground, initialize a source slot with the URL of a hosted sketch. Then use that source like any other texture.

```js
await s0.initExtension('https://kasparsj.github.io/triode-extensions/mandelbrot/');
src(s0).out(o0);
render(o0);
```

The Playground runs the page in a sandboxed iframe and sends a `triode-extension-connect` message with a `MessagePort`. The sketch should accept that message from its parent window. On the port, the Playground sends `{ type: 'render', parameters }` with an object of scalar values. The sketch answers with `{ type: 'frame', bitmap }` and transfers the `ImageBitmap`, or sends `{ type: 'error', message }` if rendering fails.

Mandelbrot and Waveform Scope return 640 × 480 frames. Texture Layout and Fluid Blue return 512 × 512 frames. Each sketch answers valid requests in order and uses its defaults for omitted parameters. The Playground requests the first frame when the page loads and requests another when the parameter values change.

## License

This repository is licensed under [Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-nc-sa/4.0/). See [LICENSE](LICENSE).
