# Mohammed Shoman, portfolio

Each face of the die holds one part of the CV. The same die moves from the
welcome page to the centre of the screen. Its pips gather into the corner
of each face as the text appears.

The site uses Next.js 16 (App Router), React 19 and TypeScript. A quaternion
engine rotates the CSS 3D die, the nebula and a canvas of stars together.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static export into out/
npm run preview  # build, then serve out/ the way Cloudflare will
npm run lint
```

## Editing the content

Everything the site says lives in [`src/content/profile.ts`](src/content/profile.ts).
Roles have a one-line `gist` for the outside of the die and full `points` for
the inside. Give a role a `url` and its company name links to that website,
opening in a new tab.

The products on the Portfolio face live in
[`src/content/projects.ts`](src/content/projects.ts), with their images in
`src/content/projects/<name>/`. Images with a light and dark version use the light version under Ivory.
Website projects such as Slash Solution can use a single preview and no phone gallery. The first three phone screenshots go on the face; all of them, and
the website screenshot, go inside. Keep images small WebP files (phone
screenshots about 400px wide): with a static site there is no server to resize
them.

Which section sits on which face is set in [`src/app/page.tsx`](src/app/page.tsx).
Like a real die, opposite faces add up to 7:

| Face | Section       | Opposite |
| ---- | ------------- | -------- |
| 1    | Intro         | 6        |
| 2    | Experience    | 5        |
| 3    | Portfolio     | 4        |
| 4    | Teaching      | 3        |
| 5    | Skills        | 2        |
| 6    | Contact       | 1        |

## Moving around

On the welcome page, select **Enter portfolio** or the crystal die to open
the introduction. Choose **Get in touch** for contact details. Select the
Shomans logo to fly back. A direct link such as `/#portfolio` skips the welcome
page. Inside the portfolio, turn the die using any of these controls.

- Arrow buttons around the die, or the arrow keys
- Drag or swipe the die
- Scroll: one gesture moves one face, in order
- The dock of six die faces, or keys 1 to 6
- Links: `/#skills`, `/#portfolio`, and so on

## Looking inside

Click a face or choose **Look inside**. The lid swings forward and the camera
moves through the opening into a room with fixed walls and ceiling lights.
Portrait screens reveal a taller back wall as the camera passes the rim. A line under the heading tracks reading progress as you scroll.
Choose **Step out** or press Escape to fly back out and close the lid.

The far wall lands exactly on the screen plane, so its text is drawn at true
size and stays sharp. With reduced motion turned on, the fly-in is skipped and
turns, opening and closing are instant.

## Colour themes

Five palettes, each a set of CSS tokens in [`src/app/globals.css`](src/app/globals.css):

| Theme    | Faces (front/back, sides, top/bottom) | Accent      |
| -------- | ------------------------------------- | ----------- |
| Teal     | lagoon, pacific, deep teal            | sea foam    |
| Ember    | mulberry, plum, copper                | apricot       |
| Aurora   | amethyst, violet, night blue          | lilac       |
| Midnight | indigo, violet, deep blue             | ice blue    |
| Ivory    | opal, lavender, pearl (light theme)   | garnet     |

A theme can also set `--sky` to replace the background behind the stars;
Midnight layers a blue glow under the nebula.

Each keeps text, accent and muted text at 4.5:1 or better on every face.
Visitors pick one with the circular swatches, and the choice is
remembered. In [`src/lib/themes.ts`](src/lib/themes.ts), `DEFAULT_THEME` sets
what first-time visitors see, and `SHOW_THEME_PICKER = false` removes the picker
and locks the site to the default.

## Search engines and sharing

What's in place:

- Title, description, canonical URL, Open Graph profile and Twitter card
  ([`src/app/layout.tsx`](src/app/layout.tsx), wording in [`src/lib/site.ts`](src/lib/site.ts))
- Structured data (`ProfilePage` + `Person` + `WebSite`) for Google's profile
  results ([`src/app/page.tsx`](src/app/page.tsx))
- `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`
- `/opengraph-image`: the card shown when the link is shared
- `/icon/*` and `/apple-icon`: favicons and home-screen icons
- `/llms.txt`: the whole CV as plain text for AI search tools
- `rel="me"` links tying the site to LinkedIn and GitHub
- Every word of the CV, including what's inside each face, is in the HTML

Lighthouse (local, production build): desktop 100 / 100 / 100 / 100;
mobile 98 / 100 / 100 / 100 (performance / accessibility / best practices / SEO).

### After you deploy

1. Add the site to [Google Search Console](https://search.google.com/search-console) and submit `/sitemap.xml`.
2. Check the structured data with the [Rich Results Test](https://search.google.com/test/rich-results).
3. Put the site's link on your LinkedIn and GitHub profiles. Links from them
   are the strongest signal that this site is you.

## Deploying to Cloudflare

The site is a static export (`output: "export"` in
[`next.config.ts`](next.config.ts)): `npm run build` writes plain HTML, CSS, JS
and images to `out/`, and Cloudflare serves those files from its edge with no
server code. [`wrangler.jsonc`](wrangler.jsonc) sets this up as a Worker with
static assets, and [`public/_headers`](public/_headers) sets long caching for
hashed files and the right types for the generated images.

1. In the Cloudflare dashboard, go to **Workers & Pages > Create > Import a
   repository** and pick this repository.
2. Name the Worker `shoman-portifolio`. It must match `name` in `wrangler.jsonc`.
3. Build command: `npm run build`. Deploy command: `npx wrangler deploy` (the default).
4. Add these build variables (in the import screen's advanced settings, or
   later under **Settings > Build > Variables and secrets**):

   | Variable | What it is |
   | -------- | ---------- |
   | `NEXT_PUBLIC_SITE_URL` | Required. The site's address, e.g. `https://shoman-portifolio.<your-subdomain>.workers.dev` or your own domain. Used for canonical URLs, the sitemap and share previews. The build log warns if it's missing. |
   | `GOOGLE_SITE_VERIFICATION` | Optional. The token Google Search Console gives you when you verify the site with an HTML tag. |

5. To use your own domain, add it under **Settings > Domains & Routes**, then
   change `NEXT_PUBLIC_SITE_URL` to it and redeploy.

Every push to the production branch deploys again. Cloudflare Pages works too:
choose the "Next.js (Static HTML Export)" preset, with build command
`npm run build`, output directory `out`, and the same variables.

You can also deploy from your machine with `npm run deploy` (after
`npx wrangler login`).

## Sound

Turning the die whooshes and it lands with a soft knock; opening a face hums
as you fly in; changing colour winds up, booms, and rings a chord that is
different for each theme. The sounds are made in the browser with the Web
Audio API (no audio files), in [`src/lib/sound.ts`](src/lib/sound.ts).

The welcome page has a sound switch. The speaker button beside the theme
picker controls the same setting. The browser remembers the choice for later
visits. In `src/lib/sound.ts`, `SOUND_BY_DEFAULT` sets the initial preference
and `WAIT_FOR_ENTER = false` skips the welcome page. Visitors who prefer
reduced motion can use every section without the flight or rotation effects.

## How it is put together

| Path | What it does |
| ---- | ------------ |
| `src/content/profile.ts` | Everything the site says: roles, skills, education and contact details |
| `src/content/projects.ts` | The products on the Portfolio face, with their screenshots |
| `src/app/page.tsx` | Which section sits on which face |
| `src/app/layout.tsx` | Page metadata, fonts and the theme script that runs before first paint |
| `src/app/opengraph-image.tsx`, `icon.tsx`, `apple-icon.tsx` | The share card and icons, drawn at build time |
| `src/app/sitemap.ts`, `robots.ts`, `manifest.ts`, `llms.txt/` | Files for search engines, browsers and AI tools |
| `src/lib/quaternion.ts` | Rotation maths that maps 1:1 onto CSS `matrix3d()` |
| `src/lib/die.ts` | Where each face sits and which face is next in each direction |
| `src/lib/themes.ts` | The colour themes and how the choice is remembered |
| `src/lib/sound.ts` | The sounds, made in the browser with the Web Audio API, and the sound on/off setting |
| `src/lib/site.ts`, `structuredData.ts` | The site address, search wording and schema.org data |
| `src/components/Die/Die.tsx` | The die itself: state, the frame loop, turning, dragging and the flight inside |
| `src/components/Die/moves.ts` | Turning, the fly-in, the camera flying inside and the lean toward the mouse, as pure functions of time |
| `src/components/Die/colourChange.ts` | Changing colour: the spin, the flash and the sweep |
| `src/components/Die/paint.ts` | Writes a pose to every face, edge and corner, with its lighting |
| `src/components/Die/DieFace.tsx` | One face: its heading, summary and buttons under the light layers |
| `src/components/Die/Interior.tsx` | The room inside, with the far wall and its "more below" arrow |
| `src/components/Die/Welcome.tsx` | Welcome page, sound switch, social links and the initial position of the live die |
| `public/shomans.svg`, `public/shomans-mark.svg` | Shomans wordmark and compact symbol used in the header, share card and icons |
| `public/nebula.webp`, `src/assets/crystal-share.png` | Nebula texture for the rotating sky and glass, and crystal illustration for the share card |
| `src/components/Die/Controls.tsx` | The home button, colour picker, arrows and dock around the die |
| `src/components/Die/Conjure.tsx` | Splits headings into letters so they can conjure themselves out of a glow |
| `src/components/Die/Starfield.tsx` | The sky: Milky Way, nebulae, stars and dust that streams past as the camera moves |
| `src/components/Die/geometry.ts` | The rounded edges and corners that make the die solid, and the hinge of an open lid |
| `src/components/Die/lighting.ts` | Key light, accent rim light and gloss, per surface per frame |
| `src/components/Die/motion.ts` | Easing and the springy settle when the die lands on a face |
| `src/components/faces/` | What each face shows (server components) |
| `wrangler.jsonc`, `public/_headers` | Hosting on Cloudflare |

Each face is transformed on its own rather than rotating a shared parent:
Chrome cannot hit-test the children of a preserve-3d parent that is edge-on to
the screen, which made buttons on four of the faces unclickable.
