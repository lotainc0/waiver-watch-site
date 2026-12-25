# Waiver Watch site

One public page for Waiver Watch: it tells US manufacturers when a federally funded project files a Buy America waiver saying it could not find a US-made version of their product. Plain HTML, CSS and JavaScript; no build step, no packages. Works as a GitHub Pages static site.

Files:
- `index.html` — the page. The alert email address is set once here, in `ALERT_EMAIL` (marked `TODO owner: confirm address`).
- `style.css` — all styles. System fonts only.
- `app.js` — loads `data/waivers.json` and draws the lists. "Days left" is worked out in the visitor's browser from today's date.
- `data/waivers.json` — the waiver list.

## Updating the list

1. Replace `data/waivers.json` with a new file in the same shape:
   `{"generated":"YYYY-MM-DD","source":"...","counts":{...},"waivers":[{"id","title","agency","buyer","items":[{"product","naics"}],"amount_usd","comment_deadline","comment_open","status","comment_link","class","location"}]}`
2. Only "Under Consideration" waivers belong in it. `amount_usd` and `comment_deadline` may be `null`.
3. Commit and push. The page shows the new list on the next load.

The page decides open or closed from `comment_deadline` and today's date, so a file a few days old still shows correct deadlines.

## Look at it locally

    python3 -m http.server 8765

then open http://localhost:8765.
