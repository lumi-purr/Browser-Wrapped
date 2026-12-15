# Publish Browser Wrapped

The project website is in the docs folder and needs no build process or server.

## Upload these files

Extract the GitHub Starter ZIP. Upload its contents (including BrowserWrapped and docs, rather than the ZIP itself) to the root of the Browser-Wrapped repository. If the repository already contains files, review them first and keep anything that belongs to the project.

You can use GitHub's Add file → Upload files page, drag the extracted files and folders into the page, and commit. If your repository is empty, GitHub offers an upload link instead. After upload, verify the root shows BrowserWrapped, docs, README.md and PUBLISHING.md.

The repository contains the reviewed extension files and a fictional demo. It does not contain the developer's actual browsing history.

## Enable the website

1. Open the repository's Settings → Pages.
2. Under Build and deployment, choose Deploy from a branch.
3. Choose the branch on which you uploaded the files (usually main), then select /docs.
4. Click Save. Wait for the Pages deployment to complete.
5. GitHub will display the published address, normally https://lumi-purr.github.io/Browser-Wrapped/.

The repository must be eligible for GitHub Pages, for example public on a free account. If a setting is unavailable, follow the platform's eligibility requirements.

After going live, check the homepage, interactive demo, beta ZIP download, privacy policy and release notes.

## Optional GitHub release

Once the site works, use Releases → Draft a new release. Give the release a tag of v0.5.0 and title Browser Wrapped v0.5.0 beta. Attach the ZIP already in docs/downloads/ and mark the release as a pre-release. Include a summary from BrowserWrapped/CHANGELOG.txt.

The official website download already works without a GitHub release.

## Future versions

Update BrowserWrapped and the ZIP under docs/downloads together. Update the demo, screenshots, version labels, download URLs, privacy policy and release notes to match. Build the ZIP with its BrowserWrapped folder at the root. Keep the old download available if desired. The unpacked extension will not automatically update.
