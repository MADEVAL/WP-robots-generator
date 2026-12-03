# robots.txt Generator for WordPress

[![License: GPL v3](https://img.shields.io/badge/license-GPLv3-blue.svg)](LICENSE)
[![Web App](https://img.shields.io/badge/app-robots%20generator-blue.svg)](https://robots.globus.studio)

> Smart, free, client-side robots.txt generator built specifically for WordPress sites. No backend, no tracking, no signup - just open and go.

**[Live Demo →](https://robots.globus.studio)**

---

## Why

Every WordPress site needs a `robots.txt`. Most online generators spit out a generic file that either blocks too much (breaking Google rendering) or too little (leaking admin pages to search index). This tool understands WordPress internals and generates rules that actually make sense.

## Features

**Core**
- Three security levels - Low / Recommended / High - with WordPress-aware defaults
- Per-engine targeting (Google, Bing, Yandex, DuckDuckGo, Baidu) or wildcard `*`
- AI crawler blocking (GPTBot, ClaudeBot, CCBot, Bytespider, Google-Extended, PerplexityBot, and more)
- Sitemap auto-detection and custom URL support
- Yandex-specific directives: `Host`, `Clean-param`, `Crawl-delay`

**Plugin-Aware Rules**
- WooCommerce - hides `/cart/`, `/checkout/`, `/my-account/`
- Easy Digital Downloads - hides `/purchase-confirmation/`, EDD actions
- WPML - blocks language parameter duplicates
- WPForms - blocks form handler URLs
- BuddyPress - hides `/members/`, `/activity/`, `/groups/`

**UX**
- Syntax-highlighted preview with directive coloring
- Copy to clipboard / download as file
- Live generation with debounced input
- Flash animation on output update
- Line counter
- Form state persisted in `localStorage`
- Custom GLOBUS design system with embedded Manrope / Montserrat
- Light / Dark theme toggle

**i18n & SEO**
- Full Russian and English UI with auto-detection via `navigator.language`
- `?lang=ru` / `?lang=en` URL parameter support
- Proper `hreflang`, `canonical`, Open Graph, Twitter Card meta
- Localized social preview images for Russian and English
- Static `robots.txt` and `sitemap.xml` with RU/EN alternates
- Static JSON-LD (WebSite, SoftwareApplication, BreadcrumbList) plus runtime FAQPage
- JSON-LD structured data: `SoftwareApplication`, `FAQPage`, `BreadcrumbList`
- Content Security Policy via meta tag

## Tech Stack

| Layer | Tech |
|-------|------|
| Design system | Custom GLOBUS.studio tokens: navy `#182735`, accent `#EA4335`, 20px cards |
| JS | Vanilla - zero runtime dependencies; pure `core.js` + DOM `app.js` |
| CSS | Hand-written responsive CSS, custom properties, light/dark themes |
| Fonts | Manrope + Montserrat, embedded as data URIs (SIL OFL), `file://`-compatible |
| Build | None at runtime; `npm run build` pre-renders `/ru/` and `/en/` |
| Tests | Node.js test runner + jsdom (dev-only), 100% JS coverage |
| Security | Strict CSP, no third-party runtime requests, HTML escaping in preview |

## Project Structure

```
├── index.html              # Root app (language auto-detect / redirect state)
├── ru/index.html           # Pre-rendered Russian page for SEO
├── en/index.html           # Pre-rendered English page for SEO
├── robots.txt              # Crawl rules + sitemap reference
├── sitemap.xml             # Sitemap with RU/EN hreflang
├── assets/
│   ├── css/
│   │   ├── fonts.css       # Generated @font-face data URIs (file:// safe)
│   │   └── styles.css      # Design tokens, layout, components, themes
│   ├── fonts/              # Manrope / Montserrat sources + OFL licenses
│   ├── img/
│   │   ├── og-ru.png       # 1200×630 Russian social preview
│   │   └── og-en.png       # 1200×630 English social preview
│   └── js/
│       ├── build.js        # Build timestamp
│       ├── core.js         # Pure generation/validation logic (no DOM)
│       └── app.js          # UI: i18n, state, events, clipboard, download
├── scripts/
│   ├── build-fonts.js      # Regenerates fonts.css from assets/fonts
│   └── build-pages.js      # Pre-renders /ru/ and /en/ + sitemap.xml
├── tests/
│   ├── core.test.js        # Unit tests for pure logic
│   ├── app.test.js         # DOM integration tests (jsdom)
│   ├── pages.test.js       # Checks pre-rendered SEO pages
│   └── helpers.js          # Test environment + fake timers
├── package.json            # Dev dependencies and test scripts
└── README.md
```

## How It Works

1. Enter your site URL (HTTPS required)
2. Pick target search engines or leave "All"
3. Choose a security level
4. Toggle plugins your site uses
5. Optionally configure Sitemap, Crawl-delay, Yandex Host, AI blocking
6. Copy or download the generated `robots.txt`

The generator runs **entirely in the browser**. No data is sent anywhere. Form state is saved to `localStorage` for convenience.

The root page auto-detects the browser language. For search engines and social crawlers, `/ru/` and `/en/` are pre-rendered with translated content, localized title/description/OG/JSON-LD and static canonical/hreflang. Regenerate them after editing the template or translations:

```bash
npm run build        # fonts + static pages + sitemap
npm run build:pages  # only /ru/, /en/ and sitemap.xml
```

### Google re-crawl

Google no longer supports the old sitemap ping endpoint. To request a re-scan:

1. Deploy the current build.
2. Open **Google Search Console → Sitemaps**.
3. Submit `https://robots.globus.studio/sitemap.xml`.
4. Use **URL Inspection → Request indexing** for `https://robots.globus.studio/ru/` and `https://robots.globus.studio/en/`.

The sitemap uses full ISO `lastmod` timestamps, so Search Console sees fresh versions after every `npm run build:pages`.

## Security Levels Explained

| Level | What it blocks |
|-------|---------------|
| **Low** | `/wp-admin/`, `/wp-login.php`, `/readme.html` |
| **Recommended** | Low + `/?s=`, `/search/`, `/feed/`, `/trackback/` |
| **High** | Recommended + `/wp-includes/`, `/wp-content/cache/`, `/wp-json/`, `/xmlrpc.php`, `/comments/`, `/author/`, `/*?replytocom=*` |

All levels always allow `/wp-admin/admin-ajax.php` (required for many themes/plugins).

## Testing

The generator itself has no runtime dependencies. Tests use Node.js and jsdom only as development dependencies.

```bash
npm install
npm test              # run all tests
npm run test:coverage # enforce 100% line/branch/function coverage
```

Coverage is measured for `assets/js/core.js` and `assets/js/app.js`; the test suite covers generation rules, validation, i18n, theme handling, clipboard/download fallbacks, storage failures and browser bootstrap.

## Fonts

Chrome blocks font files loaded from `file://` because their origin is `null`. To keep the app fully functional when opened directly, Manrope and Montserrat are embedded in `assets/css/fonts.css` as data URIs. The source subsets and OFL licenses live in `assets/fonts/`. Regenerate the embedded CSS after changing a font file:

```bash
npm run build:fonts
```

## Contributing

Issues and pull requests are welcome. If you want to add a plugin preset, add the rule to `PLUGIN_RULES` in `core.js`, add the plugin value to the `PLUGINS` list, and add a checkbox to `index.html`.

## License

GNU General Public License v3.0 - see [LICENSE](LICENSE).

---

Built by [GLOBUS.studio](https://globus.studio) . [Yevhen Leonidov](https://leonidov.dev)
