# Franklin Tripole, portfolio

A one-page portfolio in plain HTML, CSS and JavaScript, with no build step. Open `index.html`, or run `python -m http.server` in this folder.

## Editing

All content is in `index.html`. The lists are in the script at the bottom:

- `works`: projects, used by the strip, the work cards, the project viewer and the footer
- `services`, `flow`, `layers`, `plans`, `faq`, `jobs`: the sections of the same name

## Contact form

Every contact button opens the form (`data-start` sets the preselected kind, `data-title` the heading). It posts to the Cloudflare Worker in `visitor-worker/`, which passes the message to Telegram. After changing the Worker, run `npx wrangler deploy` in that folder. The bot token and chat id are Worker secrets, so they are never in the repo.

## Images

Each project has an original 3D artwork: `img/<name>-art.jpg` (cards) and `img/<name>-tall.jpg` (strip). Its real screens are `img/<name>.jpg` and `img/<name>-1.jpg` onwards (set how many with `g` in `works`).

`img/island.jpg`, `img/banner.jpg` and `img/layer-*.jpg` belong to the same series.

`og.jpg` is the preview image for shared links.

## Avatar

`img/reel.webp` holds the eight frames that play inside the footer "Franklin" on hover, stacked top to bottom.

`avatar/avatar.js` runs the 3D avatar in the Meet me section, using three.js from a CDN. It loads only when the section is close. The avatar uses `avatar/avatar.glb` for its standing pose. The script adds the laptop and subtle idle movement. `avatar/screens.js` animates the six monitors and draws the website for the "Make me a website" button. `avatar/build.js` moves him to the desk (on phones he starts there, already working), and `avatar/chair.js` makes the chair.

The six-monitor desk loads from `avatar/workstation.glb` and the two server racks load from `avatar/servers.glb`. The local Blender source is `3d/Franklin-workstation.blend`. Both web models use the origin with no rotation so the script can position them independently for desktop and mobile.

`avatar/robots.js` runs the three robots that come and go while he idles: Bolt (rover), Mast (rack technician) and Pip (drone). Their routes are in `wide.jobs` and `phone.jobs`. They leave when he starts working, and are off under reduced motion.

`avatar/activity.js` schedules idle gestures and animates the cooling fans and simulated activity lights on the server racks. “Make me a website” and “Automate my work” are drawn on the monitors by `site()` and `flow()` in `avatar/screens.js`. “Hire me” presents a rolled résumé in `avatar/handoff.js`. Clicking it opens the résumé in a window on the page. When replacing the résumé, refresh both images of its page: `resume/FranklinTripole-page.webp` (1800 px wide, shown in the résumé window) and the smaller `resume/FranklinTripole-preview.webp`.
