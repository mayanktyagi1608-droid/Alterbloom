# Alterbloom

Events planning & decor business site. Built with **Eleventy** (static site
generator) and edited through **Decap CMS** at `/admin/`, hosted on
**Netlify** (build command `npm run build`, publish dir `_site`, config in
`netlify.toml`). GitHub Pages is no longer used — GitHub is still where the
code and its history live, but Netlify builds and serves the actual site.

## CMS architecture — read before touching anything in `src/`

The client's husband edits the site through the Decap CMS admin panel
(`/admin/`, config in `admin/config.yml`), which commits directly to `main`
via Netlify Identity + Git Gateway. This imposes one hard constraint:

**Never put editable content in a `.njk` template's own front matter.**
Decap's file-based collections rewrite the *entire target file* on save. If
`admin/config.yml` pointed at `src/index.njk` directly, saving a text edit
in the CMS would delete all the Nunjucks/HTML markup below the front-matter
fence. This is why editable content lives in plain data files instead:

- `src/_data/home.json`, `about_page.json`, `contact_page.json`,
  `blog_page.json`, `enquiry_form.json`, `site.json` — pure JSON, no markup. Templates
  (`src/index.njk`, `about.njk`, `contact.njk`, `blog.njk`, `_includes/
  base.njk`) read from these as global data (e.g. `{{ home.hero_lead }}`,
  `{{ about_page.story_heading }}`, `{{ site.email }}`). `site.json` is
  shared site-wide (footer + contact page) so a phone/email edit updates
  everywhere at once.
- `src/posts/*.md` — one file per blog post, front matter (title, date,
  category, excerpt, cover_image) + a markdown body. This one's safe to
  point Decap at directly because the front matter + markdown body *is*
  the entire editable content — there's no template code in the file
  itself (that lives in `_includes/post.njk`). `src/posts/posts.11tydata.js` is an
  Eleventy directory-data file (sets `layout`/`permalink`/`tags` for every
  post) — it is not a post; the CMS collections are restricted to
  `extension: "md"` specifically so it never shows up as one.
  A post has a `kind`: `long` (the default; gets its own page), `short` or
  `instagram` (both appear on the Journal page only, `permalink: false`).
  The CMS shows each kind as its own list ("Journal: Long reads", "Short
  notes", "Instagram posts"), all saving into `src/posts/`, each filtered on
  `kind` with a hidden `kind` field. An Instagram post is a picture, a
  caption and a pasted link; nothing is fetched from Instagram.
- `src/privacy.md`, `src/terms.md` — same safe pattern: front matter +
  markdown body, layout lives separately in `_includes/legal.njk`.

**Adding a new editable field is a three-file change, always together:**
add the key to the relevant `_data/*.json` (or post front matter), add the
matching field to `admin/config.yml`, and reference it in the `.njk`
template. Do this without discussing it with the user first only for
straightforward wording/content-shape additions the user explicitly asked
for — anything that changes layout still falls under the design-system rule
below.

Images: CMS image fields upload into `src/uploads/`, served from `/uploads/`
(passthrough copy in `.eleventy.js`). Templates check `{% if
home.hero_image %}` and fall back to the on-brand placeholder graphic when
empty, so the site looks right before any real photos are uploaded.

Enquiry form: there is one form, the `enquiry_form` macro in
`src/_includes/macros.njk`, shown as the RSVP card on the home page and in a
plain style on the Contact page. Its questions live in
`src/_data/enquiry_form.json` and both post to the single Netlify form
`enquiry` (a hidden `source` field says which page). Change the questions in
the macro and the data file, never in one page only.

CMS and branches: `admin/index.html` starts the CMS by hand and picks the
branch it saves to from the address it is opened at. The live site saves to
`main`. A Netlify branch address listed in `BRANCH_SITES` there (e.g.
`"redesign-foundations": "redesign/foundations"` for
`redesign-foundations--<site>.netlify.app`; currently none) saves
to that branch, so work in progress can be edited through the CMS without
touching the live site. Any other preview address is read-only. When a
branch is merged and finished, remove it from `BRANCH_SITES`; `git pull`
before working on a branch someone is editing through the CMS, and before
any work on `main`, which the CMS commits to directly.

Unfinished copy: text in square brackets (`[Name]`, `within [timeframe]`) is
a placeholder. It stays in the data files so editors see it in the CMS, but
the templates never show it: short fields use the `hasPlaceholder` filter to
hide their whole block, longer text uses `unbracket` to drop the bracketed
part (and the field if nothing real is left). Use the same filters on any new
field that may hold a placeholder. Journal posts have a "Hide from the
website" tick (`draft: true`): hidden posts are left out of every collection
and get no page, and the Journal link disappears from the menus while no
post is visible.

## Local development

Node 20 is installed in the user's home folder (not system-wide) at
`~/.local/node`. Put it on the PATH for a command with
`export PATH="$HOME/.local/node/bin:$PATH"` (it is not on the default PATH,
so a bare `node`/`npm` will say "not found"). Do not install anything else
system-wide without asking.

```bash
npm install
npm run build      # outputs to _site/
npm start          # eleventy --serve, local preview with live reload
scripts/check-design-tokens.sh
```

Netlify runs `npm run build` on every push to `main`, so main must always
build. Do larger changes on a branch and check the Netlify deploy preview
before merging, because Decap CMS commits straight to `main`.

## Design system — read before touching any HTML or CSS

`DESIGN_SYSTEM.md` and `css/tokens.css` are the approved design system
(colors, type, spacing, shape, components), built from the client's business
card and signed off via the "Alterbloom Design System" artifact.

**Hard rule: do not change colors, fonts, spacing values, radii, shadows, or
component patterns from what's already in `css/tokens.css` /
`DESIGN_SYSTEM.md`, and do not introduce new ones inline, without first
discussing it explicitly with the user in conversation and getting their
go-ahead.** This applies even if a value would look better, is a "small"
tweak, or seems obviously implied by a request — if it's not already a
token, stop and ask before adding it as one.

What this means in practice:

- Never hardcode a hex color, `font-family`, `border-radius`, or `box-shadow`
  in a page or stylesheet — use the custom properties from `css/tokens.css`
  (`var(--text)`, `var(--accent)`, etc.).
- Any new component that has its own `background: var(--surface)` must
  locally redefine `--text`, `--text-muted`, `--border`, `--cta-bg`,
  `--cta-text` to their `-on-surface` equivalents — see "Surface panels" in
  `DESIGN_SYSTEM.md`. This is the one rule that's easy to silently violate.
- Reuse the existing botanical-motif SVG path data verbatim (in
  `DESIGN_SYSTEM.md`) rather than drawing a new illustration.
- The `--real-*` tokens ("Realism exceptions" in `DESIGN_SYSTEM.md`) are a
  closed one-off collection the user approved for five things only: the
  envelope and wax seal, the table setting, the poppy illustration, the
  About portrait, and the Journal's typewriter picture. Never use them for UI, and never add to them or use a
  value outside them without asking first — the hard rule above applies to
  this collection exactly as it does to the rest.
- Before committing a UI change, run `scripts/check-design-tokens.sh` — it
  flags raw hex colors and stray `font-family` declarations outside
  `css/tokens.css`.
- If the user's request genuinely needs something outside the current
  system (a new color, a new font, rounded corners, a shadow), say so and
  ask, rather than quietly adding it.

## Site structure

- `src/index.njk`, `about.njk`, `contact.njk`, `blog.njk` + `src/privacy.md`,
  `terms.md` — page templates/content. `src/_includes/base.njk` (shared
  header/nav/footer), `post.njk` and `legal.njk` (layouts). Top-nav is Our
  story / Journal plus the Enquire button (no separate Contact link; the
  Contact page *is* the Enquire page, at `/contact/`). The blog is called
  the Journal everywhere a visitor sees it; its URL stays `/blog/`.
  Privacy/Terms live in the footer only.
- `src/posts/*.md` — journal posts (tag `posts`; collections `journal`,
  `longReads`, `shortNotes`, `instagramPosts` in `.eleventy.js`).
- `src/_data/` — editable page content (see CMS architecture above) plus
  `site.json` (global contact/social info).
- `img/` — rendered artwork (the table setting, etc.), passthrough-copied.
  It is drawn by `scripts/art/*.py`, which take every colour from
  `css/tokens.css`; re-render with `scripts/art/render.sh <piece>` (needs
  Chrome and Pillow) and commit the images. Photos do not go here — they go
  through the CMS into `src/uploads/`.
- `css/tokens.css`, `css/style.css`, `js/main.js` — still root-level,
  passthrough-copied into the Eleventy build. Same design-token rules as
  above apply regardless of the templating layer.
