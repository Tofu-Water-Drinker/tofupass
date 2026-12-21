# AGENTS.md — TofuPass

Notes for AI agents working on this repo. Keep this file current: add rules you wish you'd known before starting, and trim anything that goes stale.

## Project shape

Static Eleventy site. Source lives in `src/`, Eleventy writes `_site/`, and vanilla HTML/CSS/JS is served as-is after build.
- **Styling**: Tailwind is compiled locally by `npm run build:css`. Use the shared palette and locally hosted Nunito in `assets/css/base.css`, followed by the page stylesheet.
- **JS**: vanilla scripts under `assets/js/`, one per page plus shared helpers (`nav.js`, `language.js`, `theme.js`, `konami.js`).
- **Templates**: pages are Nunjucks files under `src/`; shared head/nav/footer live in `src/_includes/base.njk`.
- **Build/dev**: `npm run build` runs Eleventy into `_site/`; `npm start` serves the site locally. Do not edit `_site/` directly.
- **Localized pages**: supported prefixes are `es`, `pt`, `fr`, `de`, `ja`, `zh-cn`, `ar`, `id`, `hi`, and `ru`. Localized pages live under `src/<locale>/`. The homepages share `src/_includes/generator.njk` and `src/_data/generator.json`.
- **Navigation/footer data**: English primary nav comes from `src/_data/nav.js`; most localized nav/footer labels are in `src/_includes/base.njk`. Spanish also has `src/es/es.11tydata.js`, including a `footerNavItems` override, so site-wide footer changes must be mirrored there.
- **Route exposure**: public routes can also appear in `assets/js/language.js` and `sitemap.xml`; update both when hiding, adding, or removing a visible route.
- **Printable API guide**: `assets/docs/tofupass-api-guide.html` is the source for `assets/docs/tofupass-api-guide.pdf`; update the HTML and run `npm run build:api-pdf` when API docs change.
- **PWA status**: the site does not currently ship a service worker or manifest. "Offline" means the web generator keeps working after the page is loaded.

## Conventions

### Colors & theming
- The mint and paper palette lives in CSS custom properties in `assets/css/base.css` (`:root` for light, `html.dark` for dark).
- **Never hardcode `#FFF8F0`, `#4A3728`, `#8B7355`, `#6B5744` in new CSS** — use `var(--bg)`, `var(--text-primary)`, `var(--text-secondary)`, `var(--text-tertiary)`.
- Accent colors (green `#6BBF59`, pink `#FF7A7A`, yellow `#FFD166`, purple `#9B6DD7`, blue `#5B9FD6`) stay hardcoded — they work in both themes.
- When adding inline Tailwind color classes, always pair them with a `dark:` variant, e.g. `text-[#4A3728] dark:text-[#F0E6D8]`.

### Scripts
- **Every page's `<head>`** should come through `base.njk`, which includes the FOUC-prevention theme script before the stylesheet loads.
- **Every page's bottom** should come through `base.njk`, which loads `nav.js`, `language.js`, `theme.js`, and `konami.js` in that order.
- Do not load Tailwind without the `tailwind.config = { darkMode: 'class' }` script immediately after the CDN tag.

### Nav structure
The nav bar uses `flex justify-between` with exactly two children:
1. Left: logo wrapper
2. Right: one flex container holding **nav-links → theme-toggle → language-switcher → nav-toggle (hamburger)** in that order

Putting the toggle as a standalone sibling breaks `justify-between` (it ends up centered). Always nest toggle buttons inside the right-side wrapper.

### Footer/external links
- The site-wide footer is generated in `src/_includes/base.njk`; update both `localizedFooter` and `defaultFooterLinks` when adding footer links.
- If a locale defines `footerNavItems` (currently Spanish in `src/es/es.11tydata.js`), mirror the same footer link changes there.
- Social/support links are separate from nav links. Add icon-only actions to `defaultFooterSocialLinks` in `src/_includes/base.njk` so future social accounts do not crowd the main footer nav.
- Footer social items without `href` render as non-clickable placeholder icons; use that for accounts that are planned but not live yet.
- External footer links should use `external: true` so `base.njk` emits `target="_blank" rel="noopener noreferrer"`.

### Clipboard
`navigator.clipboard.writeText()` silently fails on HTTP or restricted mobile contexts. Any new copy-to-clipboard code must include a `textarea + document.execCommand('copy')` fallback, as in the shared `assets/js/clipboard.js` helper.

The English generators use the public sample with a warning in Eleventy serve mode when the private file is missing. Never substitute the sample in production builds. Use `NODE_ENV=production npm run build` for deployment to enforce the private file check.

## Web generator

- **English production word-list counts** are mentioned on `/good/` and in `README.md`. If the private `assets/js/wordlists.js` list changes, recalculate the unique adjective/noun totals and Soft combination count, then update those references. Do not apply the English browser-generator count to the API or translated generators unless those separate lists are regenerated too.
- **No `Math.random`** — only `crypto.getRandomValues` (and `crypto.subtle.digest` for the breach check).

## Easter egg

Konami code (↑↑↓↓←→←→BA) navigates to `/cheater/`. Listener lives in `assets/js/konami.js` and is loaded globally. Inputs/textareas/contenteditable reset the sequence so it never fires while typing.

## Preview quirks

- `navigator.clipboard` is blocked inside the preview iframe ("Document is not focused") — not a real bug, test clipboard flows on a real browser.
- `preview_screenshot` sometimes times out on fresh navigations; `preview_eval` works fine and is a good fallback for verification.
