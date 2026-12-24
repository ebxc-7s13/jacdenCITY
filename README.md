# jacdenCITY

A walkable sci-fi city that presents the research of **Raja Viveka Vardhan Siluveru**. Visitors choose a man or a woman, walk the streets, talk to people, ride a glass lift and try working models. It runs in a browser on a computer or a phone, with nothing to install.

**Play:** https://ebxc-7s13.github.io/jacdenCITY/

**Walk straight in, without the title screen:** https://ebxc-7s13.github.io/jacdenCITY/?go

## What is in the city

| Place | What it shows |
| --- | --- |
| Timeline Boulevard | 15 milestones, 2018 to 2026. Each lights up as you pass. |
| Cell Plaza | A living cell in its three natural colours, the gold medal, live video walls |
| SRV Tower | One project per floor, with figures, films, charts, an audio guide and an interactive exhibit. Lift, stairs and a rooftop observatory. |
| Science Hall | The science fair: the real microscope and microgravity models, a coal scanner, an ECG, FASCANet, and an anatomy hologram |
| Skill Bazaar | Six shops, one per skill group, plus an arcade of public repositories |
| The Archive | Papers, patents, theses and research notes |
| Lumen Cinema | The four lab films on a big screen |
| Gravity Garden | Jump with the gravity of Earth, Mars, the Moon or open space |
| Signal Tower | Contact |

Extras: an 80-second drone tour, a hoverboard, an autofluorescence "AFI vision" with raw and denoised modes, a live db2 wavelet bench, a passport with 14 stamps and 24 hidden photons. The sun really moves: pick an hour in Settings, press T to step through the day, or let a whole day pass in 20 minutes. Lamps, windows and wet streets follow it. **Everything** opens the same content as plain reading, without walking.

## Controls

| | Computer | Phone |
| --- | --- | --- |
| Walk and look | W A S D and mouse | Left thumb and right thumb |
| Run, jump | Shift, Space | Buttons |
| Interact | E | Tap the prompt |
| Hoverboard, AFI vision | H, V | Buttons |
| Map, passport, time of day, sound | M, P, T, N | Tap the round map, menu |

Gamepads work too.

## Run it

There is no build step. Serve the folder and open it:

```
python3 -m http.server 8000
```

**Host it on Vercel:** import this repository and keep every default. **Host it on GitHub Pages:** Settings, Pages, deploy from the `main` branch, root folder. On a free GitHub plan, Pages needs the repository to be public.

## Change the content

All text, numbers, milestones, dialogue and links are in [`js/content.js`](js/content.js). Pictures are in `assets/img` (a large `.webp` and a small `.s.webp` for each) and films in `assets/video`. To add a figure to a project, put the two files in place, add its width-to-height ratio to `assets/img/aspect.json`, and add one line to that project's `media` list.

`tools/` holds the scripts that prepared the media, models and surface textures.

## How it is built

Plain ES modules on three.js.

| File | Job |
| --- | --- |
| `js/core.js` | Quality tiers, materials, the geometry kit, text atlas, collisions |
| `js/world.js` | Sky, moving sun and its two shadow maps, ground, skyline, trees, monorail, airship, drones |
| `js/details.js` | Shopfronts, balconies, street furniture, café tables, planters, signs |
| `js/interior.js` | Furniture and lab equipment for every room |
| `js/life.js` | Cars, pigeons, kites, grass, flowers, leaves, steam, fountain, flags |
| `js/tower.js`, `js/city.js`, `js/exhibits.js` | The places and the working models |
| `js/people.js`, `js/player.js` | Characters, crowd, movement, camera |
| `js/fx.js` | Contact shading, sun shafts, reflections, bloom, AFI vision |
| `js/ui.js`, `js/audio.js`, `js/main.js` | Interface, synthesised sound, game loop |

To stay fast, thousands of parts are merged per street tile and tiles far from you are switched off, characters are animated on the graphics chip, the gate opens before the crowd and the cars have arrived, tower floors and models load only when you get near, and the game lowers its own resolution and effects when frames get slow. Settings also has a manual quality choice.

## Good to know

- The characters are invented. They do not represent real people. The shop names on the ordinary buildings are invented too.
- The wavelet bench is a classical soft-threshold demo, not the trained FASCANet network.
- The research describes a triage aid. Nothing here is medical advice or a diagnostic tool.

Credits and licences for third-party assets are in [CREDITS.md](CREDITS.md).
