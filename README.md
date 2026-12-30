# Snaut: a little moon walk

![Snaut leaping from the top platform into a crater](docs/screenshot.jpg)

A small, low-gravity walker made with [three.js](https://threejs.org), built to be remixed. Climb the platforms, take a
leap of faith into the big crater, hike up a hill, then sit down and cheer at a nebula.

There is no build step and nothing to install. It is plain JavaScript that the browser runs as it is.

## Play it

Serve the folder with any web server, for example:

```bash
python3 -m http.server
```

Then open http://localhost:8000. (Opening `index.html` by double-click will not work, because browsers block modules on
`file://` pages.)

To put it online with GitHub Pages: **Settings → Pages → Deploy from a branch → `main`, `/ (root)`**.

| Key | |
|---|---|
| W A S D or arrows | Walk |
| Shift | Run |
| Space | Jump. Hold for higher, tap for a hop |
| F | Cheer, standing or sitting |
| E | Sit down, stand up |
| C | Call home |
| Drag, wheel | Look, zoom |
| R | Back to base |

Phones and tablets get an on-screen stick and buttons.

## Remix it

Two files cover most ideas:

- **`src/config.js`**: how it feels. Gravity, jump, speed, camera, sun, planet curve, terrain seed.
- **`src/level.js`**: what is in it. Hills, craters, buildings, platforms, chairs.

Add this line to `LEVEL` in `src/level.js` and refresh. The model appears and is already solid:

```js
{ model: 'craft_speederA', at: [-4, 6], rot: 45 },
```

All 153 Kenney models are included. Pick one from the picture:

![Every model in the kit, with names](docs/kit-models.png)

### With an AI tool

Open the folder in your AI coding tool and ask. [`AGENTS.md`](AGENTS.md) explains the project to it. Some starters:

- "Set real Earth gravity and see how sad the jumps get."
- "Add a second platform route that ends on the rocket's nose."
- "Scatter ten glowing crystals and count the ones Snaut collects."
- "Let Snaut drive the rover."
- "Swap the skybox for my own six images."
- "Make the planet smaller and curvier, with twice as many craters."

### Bring your own

- **Skybox:** make a panorama, convert it at [panoramagenerator.com](https://panoramagenerator.com/cubemap-generator) and
  replace the six files in `Skybox_Cubemap/`.
- **Character:** change the path in `config.js` and the clip names at the top of `src/snaut.js`.

## Licences

Code is MIT, the Kenney kit is CC0, and Snaut is CC BY 4.0, so remixes need a short credit line. There is one ready to
paste in [`CREDITS.md`](CREDITS.md).
