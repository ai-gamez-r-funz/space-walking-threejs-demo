# Guide for AI coding tools

A three.js (r188) low-gravity walker. Plain ES modules, no bundler, no npm install, no framework. Keep it that way
unless the user asks: it has to run from any static host.

Run: `python3 -m http.server`, then http://localhost:8000. Edit, refresh.

## Where things are

| File | Job |
|---|---|
| `src/config.js` | Every tunable number and asset path. **Try here first.** |
| `src/level.js` | The world as data: hills, craters, flats, placed models. **Try here second.** |
| `src/main.js` | Loads, wires modules together, runs the loop |
| `src/terrain.js` | Height function, ground mesh, `heightAt(x, z)`, `normalAt(x, z)` |
| `src/kit.js` | Loads Kenney models, fixes materials, places the level, scatters rocks, finds seats |
| `src/physics.js` | Capsule against terrain and solids, step climbing, rays, jump prediction |
| `src/player.js` | State machine (`ground`, `air`, `sit`), movement, which animation plays |
| `src/snaut.js` | Character model and the `CLIPS` table |
| `src/camera.js`, `input.js`, `effects.js`, `ui.js`, `noise.js` | What they say |
| `docs/kit-models.png` | Labelled picture of every model in `Kenney_SpaceKit/` |

Do not edit `vendor/`. For another three.js addon, copy it from the same three.js version into `vendor/three/addons/`
along with its imports.

## Conventions

- 1 unit = 1 metre, +Y up. Snaut is 1.9 m tall and faces +Z at yaw 0. `position` is his feet.
- Base is at x = 0, z = 0. -X nebula, +X rainbow, -Z dark sky, +Z plain blue.
- Config and level angles are degrees. Code uses radians.
- The world is a domed height field, not a sphere, so gravity is always -Y. The skybox has ground painted in it, which
  would swing overhead on a walkable sphere.

## Things that will trip you up

- **Skybox order:** `left` before `right` in `skyboxFaces`, or the walls do not join.
- **Kenney files** are exported off-centre, unlit and fully metallic. Always load them with `loadModel()` from `kit.js`.
- **Solid means static.** Collision is baked once at load from the `solids` group. For something that moves, set
  `solid: false` in the level or handle its collision yourself.
- **Platform tops are recessed.** You stand `0.05 × scale` above `alt`. Put furniture at that height.
- **Animation clips contain travel** (`Leap_of_Faith` climbs 14 m). `prepareClip()` strips it; physics does the moving.
- **Sizes that suit Snaut:** chairs 4, buildings and barrels 5 (the default), rover 9. Kit models are about 1 unit tall,
  so check anything new next to him.
- **Loose textures** for Snaut need `flipY = false`.
- **Highest jump** is `jumpSpeed² / (2 × gravity)`, about 4.4 m. Keep ledges under 3 m apart in height.
- **The ground fades into the skybox** between `fadeStart` and `fadeEnd`, in a shader patch in `terrain.js`.

## Recipes

**Place a model:** add a line to `LEVEL`. Options are listed at the top of `level.js`.

**Add an animation:** put the clip in `CLIPS` (`src/snaut.js`), then call `snaut.play('name')` from `player.js`. For a
one-off action, copy how `call` works: a key in `input.js`, then `startEmote`.

**Add a collectible or trigger:** make `src/yourthing.js` exporting `createYourThing(scene, player, ui)` that returns
`{ update(dt) }`. Call it from `tick()` in `main.js`, and compare distances to `player.position`.

**Add a control:** `KEYS` in `input.js`, a row in the help list and a touch button in `index.html`.

## Checking your work

`window.game` exposes everything. With `game.paused = true` you can step time yourself:

```js
game.paused = true;
game.player.teleport(-41, -21, -90);            // x, z, facing: the diving board
for (let i = 0; i < 60; i++) game.tick(1 / 60); // one second
game.player.position; game.player.state; game.snaut.animation;
```

After changing physics or the level, check that Snaut can still walk through the base, climb every platform, get out of
the craters and sit in each chair. If you add an asset, add its licence to `CREDITS.md`.
