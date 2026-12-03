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

## Connect a sketch to Triode

In the Playground, initialize a source slot with the URL of a hosted sketch. Then use that source like any other texture.

```js
await s0.initExtension('https://kasparsj.github.io/triode-extensions/mandelbrot/');
src(s0).out(o0);
render(o0);
```

The Playground runs the page in a sandboxed iframe and sends a `triode-extension-connect` message with a `MessagePort`. The sketch should accept that message from its parent window. On the port, the Playground sends `{ type: 'render', parameters }` with an object of scalar values. The sketch answers with `{ type: 'frame', bitmap }` and transfers the `ImageBitmap`, or sends `{ type: 'error', message }` if rendering fails.

Mandelbrot returns one 640 × 480 frame per valid request, in request order. Omitted parameters use the defaults above. The Playground requests the first frame when the page loads and requests another when the parameter values change.

## License

This repository is licensed under [Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-nc-sa/4.0/). See [LICENSE](LICENSE).
