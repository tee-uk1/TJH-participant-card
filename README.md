# Agile MBA™ Participant Card Generator

**Live:** https://tee-uk1.github.io/TJH-participant-card/

A small web page where people enrolled in The Job Hackers' Agile MBA™ can make a branded card to share on LinkedIn, before their course starts or while it's running. It also gives them a starting point for their LinkedIn post.

It's a prototype that will be refined through the Kaizen process.

## What it does

- **Form:** full name and a quote (both required), role and organization (both optional, so nobody has to share their employment status), cohort and an optional photo. Names typed entirely in lowercase get capitalized ("edward gordon" → "Edward Gordon"); anything with a capital is left exactly as typed.
- **Card:** The Job Hackers' own participant-card design, filled in live as people type. It comes in four colors (**Lapis**, **Lime**, **Saffron** and **Sunglow**) and is square, saved at 2000×2000 to match the artwork, which suits the LinkedIn feed.
- **Photo:** zoom with a slider. To reposition it, use the bright yellow **Move photo** button, drag the photo (mouse or touch), then press **Done** or tap anywhere off the card. Dragging only works in this mode, so the page scrolls normally on phones the rest of the time.
  - The button next to the photo field is always there, and stays as **Done** while moving.
  - The one on the card only appears when it's useful: when the mouse is over the photo, for a few seconds after tapping the photo on a phone, and for 3 seconds (with a pulse) after a photo is added. In Move mode its **Done** shows for 1 second, then fades so it doesn't cover the photo while dragging.
  - Without a photo, the circle shows the person's initials (e.g. "EG"), and a tip suggests adding a photo. Before a name is typed, it shows "YOUR PHOTO HERE".
- **Getting the card out:**
  - **Download PNG** on any device.
  - **Copy image**, to paste straight into a LinkedIn post.
  - **Share…**, only on phones and tablets that support it, which opens the share sheet to send it to the LinkedIn app.
- **LinkedIn post:** a skeleton with `[bracketed]` prompts for people to fill in themselves.
  - Opening lines vary, so posts from the same cohort don't read like copies.
  - A counter shows how many brackets are left.
- **Alt text:** a ready-to-paste image description for screen-reader users.
- **"How to post on LinkedIn" guide:** five steps, including tagging The Job Hackers' page.
- **Phones:** the page works on phones as well as desktop.
- **Privacy:** everything runs in the browser. Nothing people type or upload is sent anywhere. The only outside request is for Google Fonts (Lato for the page, Montserrat for the card).

## The card

Each color is a blank piece of the designer's artwork (`assets/cards/`). It already contains the logo band, "I'm taking part in the AGILE MBA™", the white loop arrows, the brush-stroke photo ring, the empty quote circle and www.thejobhackers.org. The tool draws the rest on top, in Montserrat:

- **Photo:** inside the brush-stroke ring on the left.
- **Name** and **Role, Organization** at the bottom left, in exactly the designer's position. Long names shrink to fit and wrap onto two lines only when they're very long (the block then moves up slightly). Long roles shrink so they never run into the quote circle.
- **Quote circle:** the participant's own quote: why they're taking the Agile MBA™ and what they hope to achieve. It's **required** (at least 40 characters, about one real sentence, and up to 120 so it stays big in the circle), because the course is about thinking things through rather than taking the easy option. Download, Copy image and Share stay locked until it's written, and the page says what's missing. The preview shows "YOUR QUOTE HERE" until then. The card adds its own “ ” marks, so any quote marks people wrap their quote in are removed.
- **Cohort:** in big type at the bottom, e.g. "Q1 • 2027".

Text colors are the same on every card: the name, role and cohort are always Lapis (`#333399`), and everything inside the quote circle is always white. Only the background artwork changes between colors.

The positions of the photo, quote circle, name block and cohort are in `CONFIG.card` in `app.js`, measured from the blank artwork. If the designer changes the layout, update those numbers.

## Editing wording, links and lists (no coding needed)

Everything non-technical is in **`config.js`**, with instructions at the top of the file:

| Setting | What it controls |
|---|---|
| `org`, `program` | The names used in the image description (alt text) |
| `quoteMinLength`, `quoteMaxLength` | How long the quote must be (40) and can be (120). If you change the maximum, change `maxlength` on the quote box in `index.html` too |
| `courseUrl` | The course link at the end of the suggested post |
| `linkedinPage` | The Job Hackers LinkedIn page, linked from the "How to post" guide |
| `postOpeners`, `postQuote`, `postQuoteMissing`, `postParagraphs` | The suggested LinkedIn post. `{cohort}`, `{quote}` and `{courseUrl}` are filled in automatically; `[brackets]` are prompts for the participant |
| `postHashtags` | Hashtags at the end of the post |
| `cohorts` | Rules for the cohort dropdown (see below) |

Commit the change to `main` and the live site updates in about 2 minutes.

## Cohort dropdown

`cohorts.js` works out which quarters to offer from today's date, in Pacific Time. There's no server and nothing to update by hand.

- **Default:** the current calendar quarter (Jan–Mar is Q1, Apr–Jun is Q2, Jul–Sep is Q3, Oct–Dec is Q4), except in a quarter's **last month** (March, June, September, December), when it starts on the **next** quarter, since that's who's signing up then. There's one cohort per quarter.
- **Range:** the list starts at the previous quarter (but never before Q4 2026) and shows 4 quarters, so people who enrolled early can pick a future cohort.
- **Rolling forward:** when a quarter ends, the oldest option drops off and the next one is added. For example, on April 1, 2027, Q4 2026 is removed and Q4 2027 is added. Cards already made are unaffected, since they're just images.
- **Testing a future date:** add `?today=YYYY-MM-DD` to the URL, e.g. `…/?today=2027-04-01`.

## Files

| File | What it is | Who edits it |
|---|---|---|
| `config.js` | Wording, links, quote length, post text, hashtags, cohort rules | Anyone |
| `index.html` | The page and form | Developers |
| `style.css` | Page styling, including the phone layout | Developers |
| `app.js` | Card themes, layout positions and drawing, the post and alt text, download/copy/share, Move photo mode | Developers |
| `cohorts.js` | Works out the quarters in the cohort dropdown | Developers |
| `assets/cards/` | The blank card artwork, one image per color (2000×2000) | Designer |
| `assets/logo-lapis.png` | The Job Hackers logo in the page's top bar | Rarely |

To add or replace a color, put the new blank in `assets/cards/` and add it to `CONFIG.themes` in `app.js`. It needs to use the same layout as the others.

## Run locally

```powershell
python -m http.server 5173
```

Then open http://localhost:5173. Use a local server rather than opening `index.html` straight from disk: the page will display, but browsers treat images opened from disk as untrusted, so Download, Copy image and Share won't work.

## Deploy

The site is plain HTML, CSS and JavaScript with no build step. It's hosted on GitHub Pages from the `main` branch, and every push to `main` redeploys it within a couple of minutes. It will also run on Netlify, Cloudflare Pages or any static host.

## Known limits

- **Copy image** has been tested in a desktop browser, but not yet on a real phone.
- **Share…** hasn't been tested at all yet: the button only appears in browsers that can share files (mainly phones), and none was available during development. It needs a first test on a real iPhone and Android phone.

## Handing over to The Job Hackers

When the repository moves to a Job Hackers GitHub account:

- **New address:** the live site moves to `https://<new-owner>.github.io/TJH-participant-card/`, or a custom domain if one is set up (e.g. `card.thejobhackers.org`). GitHub redirects the old repo URL, but **not** the old GitHub Pages address, so update any links you've shared.
- **Pages setting:** check GitHub Pages is still switched on (Settings → Pages → deploy from `main`, folder `/`).

## License and credits

Released under the [MIT License](LICENSE). Copyright (c) 2026 The Job Hackers.

Created by [tee-uk1](https://github.com/tee-uk1) for The Job Hackers.
