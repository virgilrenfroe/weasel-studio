# Weasel Studio

A browser-only three.js studio where a colony of procedural weasels stands in for a field of instances. Each body has crush, regrowth, jitter and blink, and a written life covering destroyers, regeneration, and creators tinkering with mist, blink, wobble and jitter. There is no backend and no build step.

## Open locally

Serve this folder with any static server and open the address it prints. Do not open index.html with file://.

```sh
cd weasel-studio
python3 -m http.server 8000
```

Or:

```sh
npx serve
```

The import map loads three.js 0.170.0 and its addons from jsDelivr, so the first load needs internet access. The weasel mesh is built in the browser from `weasel-mesh.js` and a vertex-animation texture is baked on first load; no GLB or PNG assets are shipped.

## Use

- **Colony.** Drag to orbit, scroll to move closer, and click a body to read its life. The tools panel changes colony size, starts a new arrangement, or resets to the original seed.
- **Destroyers.** Place a rolling ball, mower, meteor or tornado on the ground. Bodies under it are crushed (the height scale goes to zero, so the matrix is singular). After the danger passes, a body starts a fresh scale; regrowth is not an inverse of the crush.
- **Tinker brush.** Paint scurry, sniff, wiggle, shiver, flinch, blink or mist. Blink hides the eye glints. Mist and dust are particles at the muzzle or underfoot. Each paint is logged as You.
- **Move.** Choose a biography, then click the ground to relocate that body. The same ID keeps its story.
- **Biography.** The panel shows identity, vitals, the current 4×4 matrix, its determinant, and a readable log of births, crushes, moves, tinkers and regrowths.
- **Clock.** Play, pause or scrub the colony clock. Editing the past starts a new branch from that moment.
- **Share and export.** Copy share link stores the seed, population, clock and recorded events in the URL. Export PNG captures the current view. The biography stays in the studio.
- **Known-answer check.** Runs matrix-order, zero-determinant, stable-ID, scar, generation and log-replay assertions in the live reducer.

On phones the tools and biography are a bottom sheet. Open tools from the header button. The title fades while the sheet is open.

## Limits

- Tested with headless Chrome using software rendering (SwiftShader). Real GPU speed, touch gestures on a device, and very large colonies (up to 20,000) have not been measured on hardware.
- Reduced-motion settings pause the colony on load. Use the clock or press play when ready.
- The pixel ratio is capped at 2.
- Share links can grow large as the history lengthens. Very long stories may be too big for a practical URL.

## License

Project code is MIT licensed. See LICENSE. three.js is also MIT and is loaded from jsDelivr.
