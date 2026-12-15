# Browser Wrapped

Your internet, in review.

Browser Wrapped is a private desktop browser extension that turns your recorded browsing history into a personalized recap. It is currently in beta (v0.5.0).

**[Project website](https://lumi-purr.github.io/Browser-Wrapped/)** · **[Interactive sample](https://lumi-purr.github.io/Browser-Wrapped/demo.html)** · **[Download v0.5.0](https://lumi-purr.github.io/Browser-Wrapped/downloads/Browser-Wrapped-v0.5.0.zip)**

The website links become available once GitHub Pages is deployed.

![Browser Wrapped overview with fictional sample visits](docs/assets/01-overview.webp)

## Features

- Monthly recaps, all-time favorites, custom date ranges and animated slideshows.
- Site rankings, named page sections, streaks, heatmaps, races and records.
- Guess games, rival comparisons, badges and share cards.
- Monthly forecasts and personal exact or rounded predictions with future reveals.
- Themes, site icons, exclusions, streamer mode and saved monthly snapshots.

## Install the beta

1. Download and extract the extension ZIP from the website, or download this repository.
2. Open `opera://extensions` in Opera / Opera GX or `chrome://extensions` in desktop Chrome.
3. Enable Developer mode and select **Load unpacked**.
4. Select the **BrowserWrapped** folder that contains `manifest.json`.
5. Open the extension from the browser's extensions menu. Start with the sample or give it optional history access to view your own recap.

This is a manual-install beta, not a browser store release. If your browser is managed or blocks manual installations, respect its administrator restrictions.

To update, keep the existing unpacked folder in place, close recap tabs, replace its files with the new version and click Reload on the extensions page. See [the extension guide](BrowserWrapped/README.txt).

## Privacy

Everything the extension calculates stays in your browser profile. It has no history uploads, account, analytics or ads. History access is optional. Saved personal predictions perform periodic local history checks while eligible; removing a prediction or disconnecting access stops those checks. Saved local records may remain after you clear browsing history.

Read the [privacy policy](docs/privacy.html) ([plain text](BrowserWrapped/PRIVACY.txt)). The website's demo contains fictional data.

## Feedback

Report reproducible bugs through [GitHub issues](https://github.com/lumi-purr/Browser-Wrapped/issues). Please avoid including personal history, full URLs, account information or other sensitive data. The extension can prepare a local bug report draft in its help menu.

## Repository layout

- `BrowserWrapped/` — installable Manifest V3 extension.
- `docs/` — static GitHub Pages website, demo and beta download.
- `BrowserWrapped/CHANGELOG.txt` — version history.
- `PUBLISHING.md` — instructions for deploying the project website.

Third-party notices are provided alongside the bundled fonts and public-suffix data. Browser Wrapped is an independent project by lumi.
