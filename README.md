# In the Skin of a Lion — 1917 Toronto

A third-person 3D browser game in the spirit of a GTA-style open city, based on Michael Ondaatje’s novel *In the Skin of a Lion*. On a howling October night in 1917, Macedonian bridge worker **Nicholas Temelcoff** hangs on a rope beneath the unfinished Bloor Viaduct while five lost nuns wander onto the deck above the Don Valley.

Play the four-act mission, then stay in the city for free roam across Parliament Street, Cabbagetown, Rosedale, Eastern Avenue, and the viaduct.

The playable game is a single standalone file: [`index.html`](index.html). Three.js is bundled in, so it runs in a modern desktop or mobile browser with WebGL.

## The Mission

### Act I — The Incomplete Bloor Viaduct
A cinematic panoramic opening sweeps over 1917 Toronto: concrete piers, steel arches, and the unfinished Prince Edward Viaduct above the Don Valley. Five lost nuns, lanterns in hand, wander onto the deck looking for Bloor Street. There are no railings ahead.

### Act II — Mid-Air Rescue
One nun falls into the wind. Swing Nicholas on his rope beneath the arch and catch her. The catch tears his shoulder out of its socket. Hold on, then haul her west onto the lit scaffolding.

### Act III — Parliament Street
Walk south through Cabbagetown and toward Rosedale with a dislocated shoulder. Street bystanders turn, stare, and speak as you pass. An eight-beat conversation unfolds between Nicholas and the nun as you make your way to Eastern Avenue.

### Act IV — Ohrida Lake Restaurant
Enter the dark Macedonian nighttime patio interior of the Ohrida Lake Restaurant on Eastern Avenue. Share a drink, listen, and finish the mission.

### Free Roam
After **Mission Passed**, choose **Free Roam 1917 Toronto** and explore Parliament Street, Cabbagetown, Rosedale, Eastern Avenue, and the Bloor Viaduct.

## Controls

### Desktop
| Action | Input |
| --- | --- |
| Swing on the rope / walk | `W` `A` `S` `D` or arrow keys |
| Orbit the third-person camera | Mouse drag, or `Q` / `J` and `L` |
| Lunge on the rope / hurry / sprint | `Space` or `Shift` |
| Catch, haul, interact, drink | `E`, `F`, or `Enter` (or click the on-screen prompt) |
| Skip the Act I intro | `Space` after the opening beat, or **Skip Intro** |
| Retry Act II | `R` |
| Pause / controls | `P` or `Esc` |
| Mute audio | `M` |

### Mobile
| Action | Input |
| --- | --- |
| Move / swing | Left thumbstick |
| Look around | Drag the right side of the screen |
| Catch, interact, drink | **Action** |
| Swing / hurry / sprint | **Swing**, **Hurry**, or **Sprint** (label changes by act) |

Touch controls appear on phones and tablets after the cinematic opening.

## How to Play

Open [`index.html`](index.html) directly in a browser, or serve the repository locally:

```bash
python3 -m http.server 8080
```

Then visit [http://localhost:8080](http://localhost:8080). The same root `index.html` is what GitHub Pages would serve.

Click **Begin Mission** on the title screen. Audio starts after the first click or tap.

## Rebuild

Source lives in `src/` (`main.js`, `world.js`, `characters.js`, `minimap.js`, `audio.js`, `index.html`). To bundle a fresh single-file build:

```bash
npm install
node build.mjs
```

The build writes `dist/index.html`. Copy that file over the root `index.html` if you want the standalone playable game and GitHub Pages to pick up the new bundle.

`verify.mjs` is an optional Playwright screenshot pass against a local Chrome install.

## Screenshots

**Act I — panoramic opening over the unfinished Bloor Viaduct**

![Panoramic opening over the unfinished Bloor Viaduct](screenshots/01-panoramic-opening.png)

**Act I — five lost nuns on the unfinished deck**

![Lost nuns walking onto the unfinished viaduct](screenshots/02-lost-nuns-bridge.png)

**Act III — Parliament Street bystanders and dialogue**

![Parliament Street walk with reacting bystanders](screenshots/03-parliament-bystanders.png)

**Act IV — Ohrida Lake Restaurant on Eastern Avenue**

![Dark Macedonian patio interior at Ohrida Lake Restaurant](screenshots/04-macedonian-restaurant.png)

**Mobile portrait play**

![Mobile portrait view of Act III on Parliament Street](screenshots/05-mobile-portrait.png)

## Project Layout

```
index.html          Standalone playable game
src/                Game source (Three.js)
build.mjs           Bundles src/ into a single HTML file
verify.mjs          Optional desktop + mobile screenshot check
screenshots/        Captures from the four acts and mobile play
package.json        Build dependencies (esbuild, three)
```

## Note

This is an unofficial interactive homage inspired by Michael Ondaatje’s novel. It is a fan-made browser game.
