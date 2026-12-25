# Leo Zhou, portfolio

https://leozhou.fyi/

One world and one camera. It starts on a roadside with a question, lifts off to the globe, and travels through a stadium, a drum machine, a silicon wafer and a city at night before coming home. Static HTML, CSS and JavaScript with no build step.

## Run locally

```sh
python3 -m http.server 8080
# open http://localhost:8080
```

## Structure

- `index.html`: markup, styles and the plain list of all work, which is also the page when JavaScript or WebGL is missing
- `trip/stage.js`: the order of the stops, the moves between them, links and history
- `trip/main.js`: the globe, guessing and the roadside view
- `trip/ground.js`: everything seen from above, including the circuit board, the wafer and the city
- `trip/field.js`: the stadium
- `trip/drum.js`: the drum machine and its sound
- `trip/eggs.js`: small things to find
- `lib/`: three.js r181 (MIT, see `lib/three-LICENSE`) and the coastline data for the globe
- `fonts/`: Outfit (SIL Open Font License, see `fonts/OFL.txt`)
- `LeoZhou_resume.pdf`: linked from every stop

Each stop has its own link: `#road`, `#field`, `#drums`, `#chip`, `#city`, `#home`.

## Tests

```sh
PLAYWRIGHT_CHANNEL=chrome node tests/trip.cjs
```

Travels the whole trip at desktop and phone sizes and with reduced motion, and checks the plain list. Needs Playwright.
