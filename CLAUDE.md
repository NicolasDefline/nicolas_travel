# CLAUDE.md

## What this is

Nicolas's travel website: a static site (plain HTML, one shared `style.css`, inline JavaScript, no build step) with itineraries, budgets and maps for past and upcoming trips, plus a few small planning tools. All visible content is in French.

- **`index.html`** is the home page: one card per destination, filterable by region, status and type.
- **`travel/<Region>/<page>.html`** holds one page per destination (`travel/Europe/`, `travel/Asie/`).
- **`carte/<page>_carte.html`** holds standalone interactive maps, embedded in destination pages through an `<iframe>`.
- **`budget/`** holds standalone budget pages; **`outil/`** holds the tools and lists linked from the footer.
- **`images/<page>/`** holds each page's photos.

The site owner is not an engineer. Handle the Git and tooling conventions below on his behalf, and explain what you did in plain language, in French.

## Building pages

- **Start from an existing page of the same kind.** A new hiking route copies the structure of `travel/Europe/france-grtmb.html`; a new tool copies `outil/calculateur-poids-sac.html`.
- **Keep shared blocks identical on every page.** The navbar region menus, the footer (`Outils` and `Listes de voyages` sections) and the hero tags (`trip-tags`: country, region, type, status) appear on every destination page. When one changes, update all pages, with the right relative paths (`./`, `../`, `../../`).
- **The home card and the page agree.** A card's `data-region`, `data-status` and `data-types` match the tags shown in that page's hero.
- **One font: Inter**, loaded from Google Fonts. Style with the CSS variables in `style.css` (`--primary`, `--bg-accent`, `--border-color`…) rather than new colours.
- **Only confirmed facts.** Prices, links, distances and trip details come from the owner or a source he gives; never invent them.

## Checking changes

- `npx htmlhint <files>` must pass: a husky pre-commit hook runs it through lint-staged on every staged HTML file.
- Pages with maps, iframes or `fetch` do not work from `file://`. Serve the repository folder on `127.0.0.1` and check the page in the browser before calling it done.
- Node is available; Python and the `gh` CLI are not installed.

## Conventions

- **One branch per batch of changes.** Start each new batch with the `nouvelle-serie` skill (`.claude/skills/nouvelle-serie/`): it checks out `main`, pulls `origin main` and creates a branch such as `add_…`, `improve_…` or `fix_…`. Never reuse the branch of a merged pull request.
- **Commit and push only when asked.** Commit messages are in English, with a short imperative subject (`Add GR58 page`, `Footer: rename GR link`).
- **Tool-generated files come from their tool.** Change `package.json` and `package-lock.json` with `npm install` / `npm uninstall`, never by hand.
- **Pull requests only**: changes reach `main` through a pull request on GitHub.

## Guardrails

- **No personal data or secrets in Git.** Booking confirmations, ticket PDFs, passport details, addresses and API keys stay out of the repository; the site is public.
- **Images are committed only when the owner provides them** or when their licence allows reuse; external images are linked, not copied.
- **Changes to `CLAUDE.md` and `.claude/`** affect every Claude session in this repository: make them only when asked.
